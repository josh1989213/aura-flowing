import { describe, expect, it } from 'vitest'
import {
  activeCardIllumination,
  cameraAt,
  credentialIllumination,
  exposureAt,
  exposureAzimuth,
  skyAt,
  sunAt,
} from './sun'

describe('sunAt', () => {
  it('p=0: 日出', () => {
    const s = sunAt(0)
    expect(s.elevation).toBeCloseTo(8, 5)
    expect(s.azimuth).toBeCloseTo(-60, 5)
    expect(s.warmth).toBeGreaterThan(0.5)
  })
  it('p=0.5: 正午', () => {
    const s = sunAt(0.5)
    expect(s.elevation).toBeCloseTo(65, 5)
    expect(s.azimuth).toBeCloseTo(0, 5)
    expect(s.warmth).toBeLessThan(0.3)
  })
  it('p=1: 日落', () => {
    const s = sunAt(1)
    expect(s.elevation).toBeCloseTo(8, 5)
    expect(s.azimuth).toBeCloseTo(60, 5)
    expect(s.warmth).toBeGreaterThan(0.5)
  })
  it('對稱：p 與 1-p 的 elevation 相等', () => {
    expect(sunAt(0.2).elevation).toBeCloseTo(sunAt(0.8).elevation, 5)
  })
  it('越界 clamp', () => {
    expect(sunAt(-1).elevation).toBeCloseTo(sunAt(0).elevation, 5)
    expect(sunAt(2).elevation).toBeCloseTo(sunAt(1).elevation, 5)
  })
  it('sway 加到 azimuth', () => {
    expect(sunAt(0.5, 3).azimuth).toBeCloseTo(3, 5)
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
  it('p=1 dusk 主導', () => {
    const w = skyAt(1)
    expect(w.dusk).toBeGreaterThan(w.dawn)
    expect(w.dusk).toBeGreaterThan(w.noon)
  })
  it('權重和為 1', () => {
    const w = skyAt(0.37)
    expect(w.dawn + w.noon + w.dusk).toBeCloseTo(1, 5)
  })
})

describe('cameraAt', () => {
  it('p=0 → -1.5', () => {
    expect(cameraAt(0).x).toBeCloseTo(-1.5, 5)
  })
  it('p=1 → 1.5', () => {
    expect(cameraAt(1).x).toBeCloseTo(1.5, 5)
  })
  it('p=0.5 → 0', () => {
    expect(cameraAt(0.5).x).toBeCloseTo(0, 5)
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
