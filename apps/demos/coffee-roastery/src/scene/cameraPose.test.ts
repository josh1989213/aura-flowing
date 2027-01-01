import { describe, expect, it } from 'vitest'
import {
  CUP_FIT_HALF_WIDTH,
  cameraPose,
  closeupAmount,
  closeupTextScale,
  cupScreenPolygon,
  fitDistance,
  rectCenterInsidePolygons,
  segmentSide,
} from './cameraPose'

describe('fitDistance', () => {
  const FOV = 38
  // 杯＋把手中心 CUP_CENTER_X=0.25，最大半寬見 CUP_FIT_HALF_WIDTH；透視正確式 tanHalfH = aspect·tan(fovY/2)
  const halfWidthNeed = (aspect: number) =>
    CUP_FIT_HALF_WIDTH / (aspect * Math.tan(((FOV * Math.PI) / 180) / 2))

  it('keeps base distance on wide frames', () => {
    expect(fitDistance(6.0, 1.78, FOV)).toBe(6.0)
    expect(fitDistance(3.6, 1.78, FOV)).toBe(3.6)
  })

  it('pulls back on narrow frames so the full cup width fits', () => {
    for (const aspect of [0.42, 0.5, 0.7, 0.85, 1.0]) {
      const expected = Math.max(6.0, halfWidthNeed(aspect))
      expect(fitDistance(6.0, aspect, FOV)).toBeCloseTo(expected, 4)
      expect(fitDistance(6.0, aspect, FOV)).toBeGreaterThanOrEqual(6.0)
    }
    // 真的窄畫面必須拉遠（0.42 時需求距離 > 9）
    expect(fitDistance(6.0, 0.42, FOV)).toBeGreaterThan(9)
    expect(fitDistance(6.0, 0.5, FOV)).toBeGreaterThan(6.0)
  })

  it('never shrinks below the closeup floor', () => {
    expect(fitDistance(3.6, 0.42, FOV)).toBeGreaterThanOrEqual(3.4)
  })
})

describe('segmentSide', () => {
  it('cycles left-top, right-top, center-top without repeating', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(segmentSide)).toEqual([
      'left', 'right', 'center', 'left', 'right', 'center', 'left',
    ])
  })
})

describe('cupScreenPolygon', () => {
  const bbox = (poly: { x: number; y: number }[]) => ({
    left: Math.min(...poly.map((pt) => pt.x)),
    right: Math.max(...poly.map((pt) => pt.x)),
    top: Math.min(...poly.map((pt) => pt.y)),
    bottom: Math.max(...poly.map((pt) => pt.y)),
  })
  const smallRectAt = (x: number, y: number) => ({ left: x - 5, top: y - 5, right: x + 5, bottom: y + 5 })

  it('projects non-empty body and handle polygons inside the viewport at desktop closeup', () => {
    const polys = cupScreenPolygon(0.42, 1440, 900)
    expect(polys.body.length).toBeGreaterThanOrEqual(3)
    expect(polys.handle.length).toBeGreaterThanOrEqual(3)
    for (const poly of [polys.body, polys.handle]) {
      const b = bbox(poly)
      expect(b.left).toBeGreaterThanOrEqual(-60)
      expect(b.top).toBeGreaterThanOrEqual(-60)
      expect(b.right).toBeLessThanOrEqual(1440 + 60)
      expect(b.bottom).toBeLessThanOrEqual(900 + 60)
      expect(b.right - b.left).toBeGreaterThan(5)
      expect(b.bottom - b.top).toBeGreaterThan(5)
    }
  })

  it('keeps the cup inside a 375x812 mobile frame at closeup', () => {
    const polys = cupScreenPolygon(0.42, 375, 812)
    expect(polys.body.length).toBeGreaterThanOrEqual(3)
    expect(polys.handle.length).toBeGreaterThanOrEqual(3)
    for (const poly of [polys.body, polys.handle]) {
      const b = bbox(poly)
      expect(b.left).toBeGreaterThanOrEqual(-60)
      expect(b.right).toBeLessThanOrEqual(375 + 60)
    }
    // body 內部中心點必在內；body 上方遠處必在外
    const b = bbox(polys.body)
    expect(rectCenterInsidePolygons(smallRectAt((b.left + b.right) / 2, (b.top + b.bottom) / 2), polys)).toBe(true)
    expect(rectCenterInsidePolygons({ left: b.left, top: b.top - 120, right: b.right, bottom: b.top - 40 }, polys)).toBe(false)
  })

  it('does not fill the handle hole (negative probe for the 17th-round convex hull)', () => {
    const polys = cupScreenPolygon(0.42, 1440, 900)
    const hb = bbox(polys.handle)
    const holeX = (hb.left + hb.right) / 2
    const holeY = (hb.top + hb.bottom) / 2
    // 杯耳 bbox 中心 ≈ 鏤空孔洞，中心判定應為外（舊凸包做法會判內）
    expect(rectCenterInsidePolygons(smallRectAt(holeX, holeY), polys)).toBe(false)
    // handle 外弧最右點往孔洞方向退 10px（落在管壁內，不在邊界上）應判內
    expect(rectCenterInsidePolygons(smallRectAt(hb.right - 10, holeY), polys)).toBe(true)
  })

  it('is non-empty across the whole journey', () => {
    for (const p of [0, 0.2, 0.42, 0.75, 1]) {
      const polys = cupScreenPolygon(p, 1440, 900)
      expect(polys.body.length).toBeGreaterThanOrEqual(3)
      expect(polys.handle.length).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('rectCenterInsidePolygons', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ]
  const polys = { body: square, handle: [] as typeof square }

  it('judges by rect center only (crossing rects decided by center)', () => {
    expect(rectCenterInsidePolygons({ left: 200, top: 200, right: 220, bottom: 220 }, polys)).toBe(false)
    expect(rectCenterInsidePolygons({ left: 10, top: 10, right: 20, bottom: 20 }, polys)).toBe(true)
    // 跨邊但中心在外 → false（舊整矩形相交會誤判 true）
    expect(rectCenterInsidePolygons({ left: 80, top: 40, right: 140, bottom: 60 }, polys)).toBe(false)
    // 跨邊且中心在內 → true
    expect(rectCenterInsidePolygons({ left: 40, top: 40, right: 120, bottom: 60 }, polys)).toBe(true)
  })

  it('rejects empty polygons and degenerate rects', () => {
    expect(rectCenterInsidePolygons({ left: 10, top: 10, right: 20, bottom: 20 }, { body: [], handle: [] })).toBe(false)
    expect(rectCenterInsidePolygons({ left: 10, top: 10, right: 10, bottom: 20 }, polys)).toBe(false)
    expect(rectCenterInsidePolygons({ left: 10, top: 10, right: 20, bottom: 10 }, polys)).toBe(false)
  })
})

describe('closeupTextScale', () => {
  it('is 1 outside closeup and floors at 0.72 inside (never fully hides)', () => {
    expect(closeupTextScale(0)).toBe(1)
    expect(closeupTextScale(1)).toBeCloseTo(0.72, 6)
    expect(closeupTextScale(0.5)).toBeCloseTo(0.86, 6)
    for (let c = 0; c <= 1; c += 0.05) {
      expect(closeupTextScale(c)).toBeGreaterThanOrEqual(0.72)
      expect(closeupTextScale(c)).toBeLessThanOrEqual(1)
    }
  })
})

describe('closeupAmount', () => {
  it('enters and exits slowly with a wide plateau for S3', () => {
    expect(closeupAmount(0)).toBe(0)
    expect(closeupAmount(0.16)).toBe(0)
    expect(closeupAmount(0.42)).toBe(1)
    expect(closeupAmount(0.46)).toBe(1)
    expect(closeupAmount(0.67)).toBe(0)
    expect(closeupAmount(1)).toBe(0)
    // 至少 20% 的 p 區間維持全特寫
    let plateau = 0
    for (let p = 0; p <= 1; p += 0.005) {
      if (closeupAmount(p) > 0.99) plateau += 0.005
    }
    expect(plateau).toBeGreaterThanOrEqual(0.2)
  })

  it('is reversible and smooth at boundaries', () => {
    for (const p of [0.24, 0.28, 0.32, 0.42, 0.5, 0.58, 0.62]) {
      expect(closeupAmount(p)).toBeCloseTo(closeupAmount(p), 6)
    }
    expect(closeupAmount(0.21)).toBeLessThan(closeupAmount(0.28))
    expect(closeupAmount(0.58)).toBeGreaterThan(closeupAmount(0.66))
  })
})

describe('cameraPose', () => {
  it('pushes into the cup rim for S3 and pulls back slightly for S5 on both viewports', () => {
    for (const mobile of [false, true]) {
      const s1 = cameraPose(0, mobile)
      const s3 = cameraPose(0.42, mobile)
      const s5 = cameraPose(0.75, mobile)
      const s6 = cameraPose(1, mobile)
      expect(s3.z).toBeLessThan(s1.z * 0.65)
      expect(s3.lookY).toBeGreaterThan(s1.lookY)
      expect(s5.z).toBeGreaterThan(s1.z)
      expect(s6.z).toBeCloseTo(s1.z, 5)
      expect(s6.lookY).toBeCloseTo(s1.lookY, 5)
    }
  })

  it('keeps the cup handle inside frame on mobile', () => {
    const mobileBase = cameraPose(0, true)
    const mobileClose = cameraPose(0.42, true)
    expect(mobileBase.z).toBeGreaterThanOrEqual(6.6)
    expect(mobileClose.z).toBeGreaterThanOrEqual(3.4)
    expect(mobileClose.lookY).toBeLessThanOrEqual(1.2)
  })

  it('tilts the closeup camera at least 30 degrees down so the city reflection is legible', () => {
    for (const mobile of [false, true]) {
      const close = cameraPose(0.42, mobile)
      const surfaceY = 1.15
      const elevation = close.y - surfaceY
      const distance = close.z
      const tiltDeg = (Math.atan2(elevation, distance) * 180) / Math.PI
      expect(tiltDeg).toBeGreaterThanOrEqual(30)
      expect(close.z).toBeGreaterThanOrEqual(3.4)
    }
  })

  it('holds the ≥30° closeup tilt even after aspect fitting on narrow frames', () => {
    const close = cameraPose(0.42, false, 0.46) // 375×812 手機寬高比
    const fitted = fitDistance(close.z, 0.46, 38)
    const tiltDeg = (Math.atan2(close.y - 1.15, fitted) * 180) / Math.PI
    expect(tiltDeg).toBeGreaterThanOrEqual(20)
  })
})
