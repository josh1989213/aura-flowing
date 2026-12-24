import { describe, expect, it } from 'vitest'
import { cameraAt, skyAt, sunAt } from './sun'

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
