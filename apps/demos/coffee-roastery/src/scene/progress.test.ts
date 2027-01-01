import { describe, expect, it } from 'vitest'
import { backdropDimAt, parallaxOffsets, segmentIndex, stageBgAt } from './progress'

describe('segmentIndex', () => {
  it('maps progress to 10 stable segment indices with plateau dwell', () => {
    expect(segmentIndex(0, 10)).toBe(0)
    expect(segmentIndex(0.05, 10)).toBe(0)
    expect(segmentIndex(0.5, 10)).toBe(5)
    expect(segmentIndex(0.999, 10)).toBe(9)
    expect(segmentIndex(1, 10)).toBe(9)
  })

  it('is monotonic and dwells longer at segment centres than at boundaries', () => {
    let prev = -1
    for (let i = 0; i <= 1000; i++) {
      const idx = segmentIndex(i / 1000, 10)
      expect(idx).toBeGreaterThanOrEqual(prev)
      prev = idx
    }
    // 末尾 10% 切換到下一句，其餘 90% 停格在同一句（plateau）
    expect(segmentIndex(0.08, 10)).toBe(0)
    expect(segmentIndex(0.095, 10)).toBe(1)
    expect(segmentIndex(0.10, 10)).toBe(1)
    expect(segmentIndex(0.15, 10)).toBe(1)
  })
})

describe('stageBgAt', () => {
  it('returns deep espresso endpoints and darkens monotonically with p', () => {
    expect(stageBgAt(0)).toBe('rgb(74, 52, 35)')
    expect(stageBgAt(1)).toBe('rgb(36, 20, 7)')
    // p<0.55 保持亮端（下午），之後才加深（黃昏），與既有節奏一致
    expect(stageBgAt(0.55)).toBe('rgb(74, 52, 35)')
    let prev = Number.POSITIVE_INFINITY
    for (let p = 0; p <= 1; p += 0.05) {
      const m = stageBgAt(p).match(/\d+/g)
      const lum = Number(m?.[0]) + Number(m?.[1]) + Number(m?.[2])
      expect(lum).toBeLessThanOrEqual(prev)
      prev = lum
    }
    expect(stageBgAt(-1)).toBe(stageBgAt(0))
    expect(stageBgAt(2)).toBe(stageBgAt(1))
  })
})

describe('parallaxOffsets', () => {
  it('maps far/mid progress to upward offsets, mid larger than far', () => {
    expect(parallaxOffsets(0, 0, 0)).toEqual({ farY: 0, midY: 0 })
    const end = parallaxOffsets(1, 1, 0)
    expect(end.farY).toBe(-18)
    expect(end.midY).toBe(-42)
    expect(Math.abs(end.midY)).toBeGreaterThan(Math.abs(end.farY))
  })

  it('shrinks offsets during closeup and clamps out-of-range inputs', () => {
    const full = parallaxOffsets(1, 1, 1)
    expect(full.farY).toBe(-9)
    expect(full.midY).toBe(-21)
    expect(parallaxOffsets(-1, 2, 0)).toEqual({ farY: 0, midY: -42 })
    expect(parallaxOffsets(2, -1, 5).midY).toBe(0)
  })
})

describe('backdropDimAt', () => {
  it('stays full until the visit-card beat, then eases down to 0.35', () => {
    expect(backdropDimAt(0)).toBe(1)
    expect(backdropDimAt(0.86)).toBe(1)
    expect(backdropDimAt(1)).toBeCloseTo(0.35, 6)
    const mid = backdropDimAt(0.92)
    expect(mid).toBeLessThan(1)
    expect(mid).toBeGreaterThan(0.35)
    let prev = Number.POSITIVE_INFINITY
    for (let p = 0.86; p <= 1.001; p += 0.02) {
      const v = backdropDimAt(p)
      expect(v).toBeLessThanOrEqual(prev)
      prev = v
    }
    expect(backdropDimAt(-1)).toBe(1)
    expect(backdropDimAt(2)).toBeCloseTo(0.35, 6)
  })
})
