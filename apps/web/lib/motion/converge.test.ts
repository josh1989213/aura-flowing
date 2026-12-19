import { describe, expect, it } from 'vitest'

import { SEAL_SPILL, convergeProgress, sealAnchorToShader } from './converge'

describe('convergeProgress', () => {
  it('is 0 at the bottom edge and 1 once the seal centre is at 60% height', () => {
    expect(convergeProgress(1000, 1000)).toBe(0)
    expect(convergeProgress(600, 1000)).toBe(1)
  })

  it('stays 1 above the end, so the gathered ink holds on the stamp', () => {
    expect(convergeProgress(300, 1000)).toBe(1)
    expect(convergeProgress(-5000, 1000)).toBe(1)
  })

  it('rises monotonically between the two edges', () => {
    const viewport = 1000
    const values = [1000, 900, 800, 700, 600].map((top) => convergeProgress(top, viewport))
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1])
    }
  })

  it('is clamped to 0 below the viewport', () => {
    expect(convergeProgress(5000, 1000)).toBe(0)
  })

  it('returns 0 for a degenerate viewport', () => {
    expect(convergeProgress(0, 0)).toBe(0)
  })
})

describe('sealAnchorToShader', () => {
  it('maps the viewport centre to the biased origin', () => {
    const anchor = sealAnchorToShader({ left: 450, top: 450, width: 100, height: 100 }, 1000, 1000)
    expect(anchor.x).toBeCloseTo(-0.45)
    expect(anchor.y).toBeCloseTo(0)
    expect(anchor.size).toBeCloseTo((100 / 1000) * 1.4 * 0.5 * SEAL_SPILL)
  })

  it('spills past the stamp: the ink diameter is wider than the stamp', () => {
    expect(SEAL_SPILL).toBeGreaterThan(1)
    // A 52px stamp in a 1000px tall viewport: ink radius in q units vs the
    // stamp's own half-width (52 / 1000) * Q_Y.
    const anchor = sealAnchorToShader({ left: 0, top: 0, width: 52, height: 52 }, 1000, 1000)
    const stampHalf = (52 / 1000) * 1.4 * 0.5
    expect(anchor.size).toBeGreaterThan(stampHalf)
    expect(anchor.size * 2).toBeGreaterThan((52 / 1000) * 1.4)
  })

  it('puts a top-right rect right and above centre', () => {
    const anchor = sealAnchorToShader({ left: 900, top: 0, width: 100, height: 100 }, 1000, 1000)
    expect(anchor.x).toBeCloseTo((0.95 - 0.5) * 2.2 - 0.45)
    expect(anchor.y).toBeCloseTo((1 - 0.05 - 0.5) * 1.4)
  })

  it('flips the y axis: lower on screen means smaller y', () => {
    const high = sealAnchorToShader({ left: 0, top: 100, width: 10, height: 10 }, 1000, 1000)
    const low = sealAnchorToShader({ left: 0, top: 800, width: 10, height: 10 }, 1000, 1000)
    expect(low.y).toBeLessThan(high.y)
  })

  it('returns zeros for a degenerate viewport', () => {
    expect(sealAnchorToShader({ left: 0, top: 0, width: 10, height: 10 }, 0, 0)).toEqual({
      x: 0,
      y: 0,
      size: 0,
    })
  })
})
