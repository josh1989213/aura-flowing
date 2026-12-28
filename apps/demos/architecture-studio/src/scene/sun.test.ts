import { describe, expect, it } from 'vitest'
import {
  activeCardIllumination,
  cameraAt,
  credentialIllumination,
  exposureAt,
  exposureAzimuth,
  sectionProgress,
  shadowGroundPoint,
  skyAt,
  sunAt,
  sunVector,
  TOWER_HEIGHT,
  towerYaw,
} from './sun'

describe('sectionProgress', () => {
  const desktopAnchors = [0, 1000, 2000, 3000, 4000]
  it('五個段落起點等權重 0.2 / 0.4 / 0.6 / 0.8，末段 1', () => {
    const maxScroll = 5000
    expect(sectionProgress(0, maxScroll, desktopAnchors)).toBeCloseTo(0, 5)
    expect(sectionProgress(1000, maxScroll, desktopAnchors)).toBeCloseTo(0.2, 5)
    expect(sectionProgress(2000, maxScroll, desktopAnchors)).toBeCloseTo(0.4, 5)
    expect(sectionProgress(3000, maxScroll, desktopAnchors)).toBeCloseTo(0.6, 5)
    expect(sectionProgress(4000, maxScroll, desktopAnchors)).toBeCloseTo(0.8, 5)
    expect(sectionProgress(5000, maxScroll, desktopAnchors)).toBeCloseTo(1, 5)
  })
  it('手機 Works 拉長不擠壓後段進度', () => {
    const mobileAnchors = [0, 5000, 6000, 7000, 8000]
    const maxScroll = 9000
    const atSectionStarts = [0, 5000, 6000, 7000, 8000, 9000].map((y) =>
      sectionProgress(y, maxScroll, mobileAnchors),
    )
    for (let i = 1; i < atSectionStarts.length; i++) {
      expect(atSectionStarts[i] - atSectionStarts[i - 1], `segment ${i}`).toBeCloseTo(0.2, 5)
    }
    expect(sectionProgress(7000, maxScroll, mobileAnchors)).toBeCloseTo(0.6, 5)
  })
  it('單調不減且 clamp 在 0..1', () => {
    for (let y = -500; y <= 10000; y += 250) {
      const p = sectionProgress(y, 5000, desktopAnchors)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(1)
    }
    expect(sectionProgress(-500, 5000, desktopAnchors)).toBe(0)
    expect(sectionProgress(9999, 5000, desktopAnchors)).toBe(1)
  })
})

describe('sunAt', () => {
  it('p=0: 日出（仰角不低於可見性下限）', () => {
    const s = sunAt(0)
    expect(s.elevation).toBeCloseTo(18, 5)
    expect(s.elevation).toBeGreaterThanOrEqual(14)
    expect(s.azimuth).toBeCloseTo(-75, 5)
    expect(s.warmth).toBeGreaterThan(0.35)
    expect(s.warmth).toBeLessThanOrEqual(0.4)
    expect(s.intensity).toBeGreaterThanOrEqual(0.7)
  })
  it('p=0.5: 正午', () => {
    const s = sunAt(0.5)
    expect(s.elevation).toBeCloseTo(60, 5)
    expect(s.azimuth).toBeCloseTo(0, 5)
    expect(s.warmth).toBeLessThan(0.3)
  })
  it('p=1: 日落仍保有大樓可見性下限，暖光收斂不吞沒大樓', () => {
    const s = sunAt(1)
    expect(s.elevation).toBeCloseTo(18, 5)
    expect(s.elevation).toBeGreaterThanOrEqual(14)
    expect(s.azimuth).toBeCloseTo(75, 5)
    expect(s.warmth).toBeLessThanOrEqual(0.4)
    expect(s.intensity).toBeGreaterThanOrEqual(0.7)
  })
  it('尾段 p=0.8/0.9/1 暖光皆收斂，不把深色鋼材染成橘光', () => {
    for (const p of [0.8, 0.9, 1]) {
      expect(sunAt(p).warmth, `p=${p}`).toBeLessThanOrEqual(0.4)
      expect(sunAt(p).intensity, `p=${p}`).toBeGreaterThanOrEqual(0.7)
    }
  })
  it('對稱：p 與 1-p 的 elevation 相等', () => {
    expect(sunAt(0.2).elevation).toBeCloseTo(sunAt(0.8).elevation, 5)
  })
  it('越界 clamp', () => {
    expect(sunAt(-1).elevation).toBeCloseTo(sunAt(0).elevation, 5)
    expect(sunAt(2).elevation).toBeCloseTo(sunAt(1).elevation, 5)
  })
  it('sway 不改方位、只微調 warmth／intensity', () => {
    expect(sunAt(0.5, 3).azimuth).toBeCloseTo(sunAt(0.5).azimuth, 5)
    expect(sunAt(0.5, 3).warmth).not.toBeCloseTo(sunAt(0.5).warmth, 5)
  })
})

describe('skyAt', () => {
  it('p=0 dawn 主導', () => {
    const w = skyAt(0)
    expect(w.dawn).toBeGreaterThan(w.noon)
    expect(w.dawn).toBeGreaterThan(w.dusk)
  })
  it('p=0.5 noon 主導', () => {
    const w = skyAt(0.5)
    expect(w.noon).toBeGreaterThan(w.dawn)
    expect(w.noon).toBeGreaterThan(w.dusk)
  })
  it('p=1 dusk 主導但受控於暮灰上限，不為全橘', () => {
    const w = skyAt(1)
    expect(w.dusk).toBeGreaterThan(w.dawn)
    expect(w.dusk).toBeGreaterThan(w.noon)
    expect(w.dusk).toBeLessThanOrEqual(0.55)
    expect(w.noon).toBeGreaterThanOrEqual(0.4)
  })
  it('尾段 p=0.8/0.9/1 的 dusk 權重受控，天空不整片橘', () => {
    for (const p of [0.8, 0.9, 1]) {
      expect(skyAt(p).dusk, `p=${p}`).toBeLessThanOrEqual(0.55)
    }
  })
  it('權重和為 1', () => {
    const w = skyAt(0.37)
    expect(w.dawn + w.noon + w.dusk).toBeCloseTo(1, 5)
  })
})

describe('cameraAt 與 towerYaw', () => {
  it('cameraAt p=0/0.5/1 → -1.5/0/1.5', () => {
    expect(cameraAt(0).x).toBeCloseTo(-1.5, 5)
    expect(cameraAt(0.5).x).toBeCloseTo(0, 5)
    expect(cameraAt(1).x).toBeCloseTo(1.5, 5)
  })
  it('鏡頭有限角度繞行與大樓單向有限旋轉全程單調', () => {
    let prevCam = -Infinity
    let prevYaw = -Infinity
    for (let i = 0; i <= 100; i++) {
      const p = i / 100
      const cam = cameraAt(p)
      const yaw = towerYaw(p)
      expect(cam.yaw).toBeGreaterThan(prevCam)
      expect(yaw).toBeGreaterThan(prevYaw)
      prevCam = cam.yaw
      prevYaw = yaw
    }
    expect(cameraAt(0).yaw).toBeCloseTo(-12, 5)
    expect(cameraAt(1).yaw).toBeCloseTo(12, 5)
    expect(towerYaw(0)).toBeCloseTo(0, 5)
    expect(towerYaw(1)).toBeCloseTo(12, 5)
  })
})

describe('sunVector 與 shadowGroundPoint（大樓旋轉 × 影子位移）', () => {
  it('TOWER_HEIGHT 與 TOWER_PARAMS 一致', () => {
    expect(TOWER_HEIGHT).toBeCloseTo(9.86, 5)
  })
  it('S_y 全程大於 0，無除零奇點', () => {
    for (let i = 0; i <= 100; i++) {
      expect(sunVector(i / 100).y).toBeGreaterThan(0)
    }
  })
  it('影子方位 a_shadow = a(p)+180° 由 105° 單調掃至 255°，且 G(p) 與之一致', () => {
    const DEG = Math.PI / 180
    let prev = -Infinity
    for (let i = 0; i <= 100; i++) {
      const p = i / 100
      const aShadow = sunAt(p).azimuth + 180
      expect(aShadow, `p=${p}`).toBeGreaterThan(prev)
      prev = aShadow

      const g = shadowGroundPoint(p)
      const gAz = ((Math.atan2(g.x, g.z) / DEG) + 360) % 360
      const expectedAz = ((aShadow % 360) + 360) % 360
      const diff = Math.abs(((gAz - expectedAz + 540) % 360) - 180)
      expect(diff, `p=${p}`).toBeLessThan(0.001)
    }
  })
  it('G_x 由日出右側掃向日落左側，全程連續無跳變', () => {
    const samples = Array.from({ length: 101 }, (_, i) => shadowGroundPoint(i / 100).x)
    expect(samples[0]).toBeGreaterThan(0)
    expect(samples[100]).toBeLessThan(0)
    expect(samples[100]).toBeCloseTo(-samples[0], 4)
    for (let i = 1; i < samples.length; i++) {
      // 低仰角端點 e'(0) 不為 0 造成 <0.3 世界單位的極微局部回折，不允许跳變
      expect(Math.abs(samples[i] - samples[i - 1]), `step ${i}`).toBeLessThan(3)
    }
    expect(samples[25]).toBeLessThan(samples[0])
    expect(samples[50]).toBeCloseTo(0, 4)
    expect(samples[75]).toBeLessThan(samples[50])
  })
  it('影子方位與大樓轉角之差單調不反轉', () => {
    let prev = -Infinity
    for (let i = 0; i <= 100; i++) {
      const p = i / 100
      const aShadow = sunAt(p).azimuth + 180
      const relative = aShadow - towerYaw(p)
      expect(relative, `p=${p}`).toBeGreaterThan(prev)
      prev = relative
    }
  })
  it('大樓底座位移只平移影子、不改變相對方位', () => {
    const a = shadowGroundPoint(0.25, 0)
    const b = shadowGroundPoint(0.25, 2.5)
    expect(b.x - a.x).toBeCloseTo(2.5, 5)
    expect(b.z).toBeCloseTo(a.z, 5)
  })
})

describe('credentialIllumination', () => {
  it('q=0: dawn 主導', () => {
    const w = credentialIllumination(0)
    expect(w.dawn).toBeCloseTo(1, 5)
    expect(w.noon).toBeCloseTo(0, 5)
    expect(w.dusk).toBeCloseTo(0, 5)
  })
  it('q=0.5: noon 主導', () => {
    const w = credentialIllumination(0.5)
    expect(w.noon).toBeCloseTo(1, 5)
    expect(w.dawn).toBeCloseTo(0, 5)
    expect(w.dusk).toBeCloseTo(0, 5)
  })
  it('q=1: dusk 主導', () => {
    const w = credentialIllumination(1)
    expect(w.dusk).toBeCloseTo(1, 5)
    expect(w.dawn).toBeCloseTo(0, 5)
    expect(w.noon).toBeCloseTo(0, 5)
  })
  it('對稱：q 與 1-q 的 dawn/dusk 互換、noon 相等', () => {
    const a = credentialIllumination(0.2)
    const b = credentialIllumination(0.8)
    expect(a.dawn).toBeCloseTo(b.dusk, 5)
    expect(a.noon).toBeCloseTo(b.noon, 5)
  })
  it('權重皆在 0..1', () => {
    for (const q of [0, 0.1, 0.25, 0.4, 0.5, 0.75, 1]) {
      const w = credentialIllumination(q)
      for (const v of [w.dawn, w.noon, w.dusk]) {
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      }
    }
  })
  it('越界 clamp', () => {
    expect(credentialIllumination(-1)).toEqual(credentialIllumination(0))
    expect(credentialIllumination(2)).toEqual(credentialIllumination(1))
  })
  it('互斥：任一 q 至多一張權重 > 0.5', () => {
    for (let i = 0; i <= 100; i++) {
      const q = i / 100
      const w = credentialIllumination(q)
      const count = [w.dawn, w.noon, w.dusk].filter((v) => v > 0.5).length
      expect(count, `q=${q}`).toBeLessThanOrEqual(1)
    }
  })
  it('中點過渡不讓相鄰兩張同時半亮', () => {
    const w = credentialIllumination(0.25)
    expect(w.dawn).toBeLessThan(0.5)
    expect(w.noon).toBeLessThan(0.5)
    expect(w.dawn).toBeCloseTo(w.noon, 5)
  })
})

describe('activeCardIllumination', () => {
  it('index=0/1/2 恰一張為 1、其餘為 0', () => {
    const expected = [
      { dawn: 1, noon: 0, dusk: 0 },
      { dawn: 0, noon: 1, dusk: 0 },
      { dawn: 0, noon: 0, dusk: 1 },
    ]
    for (let idx = 0; idx < 3; idx++) {
      const w = activeCardIllumination(idx)
      expect(w).toEqual(expected[idx])
      expect([w.dawn, w.noon, w.dusk].filter((v) => v === 1)).toHaveLength(1)
    }
  })
  it('越界 index clamp 至 0..2', () => {
    expect(activeCardIllumination(-1)).toEqual(activeCardIllumination(0))
    expect(activeCardIllumination(99)).toEqual(activeCardIllumination(2))
  })
})

describe('exposureAt', () => {
  it('游標由左至右／下至上曝光單調遞增', () => {
    const xs = [0, 0.25, 0.5, 0.75, 1]
    for (let i = 1; i < xs.length; i++) {
      expect(exposureAt(xs[i], 0.5)).toBeGreaterThan(exposureAt(xs[i - 1], 0.5))
      expect(exposureAt(0.5, xs[i])).toBeGreaterThan(exposureAt(0.5, xs[i - 1]))
    }
  })
  it('角落值 clamp 在 0..1', () => {
    expect(exposureAt(-1, -1)).toBe(0)
    expect(exposureAt(2, 2)).toBe(1)
    expect(exposureAt(0.5, 0.5)).toBeCloseTo(0.5, 5)
  })
})

describe('exposureAzimuth', () => {
  it('三卡時段方位對應日出／正午／日落', () => {
    expect(exposureAzimuth(0, 0.5)).toBeCloseTo(sunAt(0).azimuth, 5)
    expect(exposureAzimuth(1, 0.5)).toBeCloseTo(sunAt(0.5).azimuth, 5)
    expect(exposureAzimuth(2, 0.5)).toBeCloseTo(sunAt(1).azimuth, 5)
  })
  it('曝光升高讓方位朝正午收斂', () => {
    expect(Math.abs(exposureAzimuth(0, 1))).toBeLessThan(Math.abs(exposureAzimuth(0, 0)))
    expect(Math.abs(exposureAzimuth(2, 1))).toBeLessThan(Math.abs(exposureAzimuth(2, 0)))
  })
})
