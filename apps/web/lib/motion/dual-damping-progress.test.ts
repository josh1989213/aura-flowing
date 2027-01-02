import { describe, expect, it } from 'vitest'

import {
  COMMIT_THRESHOLD,
  CONVERGE_EPSILON,
  FAR_DAMPING,
  MID_DAMPING,
  dualDampingStep,
  previewProgressAt,
  shouldCommitProgress,
  stageStyleVars,
  stepDamped,
} from './dual-damping-progress'

describe('stepDamped / dualDampingStep', () => {
  it('keeps the far layer behind the mid layer when the target jumps ahead', () => {
    let state = { raw: 0, mid: 0, far: 0 }
    for (let i = 0; i < 12; i++) state = dualDampingStep(state, 1)
    expect(state.mid).toBeGreaterThan(state.far)
    expect(state.far).toBeGreaterThan(0)
    expect(state.mid).toBeLessThan(1)
    expect(state.far).toBeLessThan(state.mid)
  })

  it('moves both layers monotonically toward the target without overshoot', () => {
    let state = { raw: 0, mid: 0, far: 0 }
    let prevMid = state.mid
    let prevFar = state.far
    for (let i = 0; i < 60; i++) {
      state = dualDampingStep(state, 0.8)
      expect(state.mid).toBeGreaterThanOrEqual(prevMid)
      expect(state.far).toBeGreaterThanOrEqual(prevFar)
      expect(state.mid).toBeLessThanOrEqual(0.8)
      expect(state.far).toBeLessThanOrEqual(state.mid)
      prevMid = state.mid
      prevFar = state.far
    }
  })

  it('is deterministic for the same inputs (reversible scroll state)', () => {
    const a = Array.from({ length: 8 }, (_, i) => dualDampingStep({ raw: 0, mid: 0, far: 0 }, i / 7))
    const b = Array.from({ length: 8 }, (_, i) => dualDampingStep({ raw: 0, mid: 0, far: 0 }, i / 7))
    expect(a).toEqual(b)
  })

  it('clamps raw target into [0,1] and snaps to the target within epsilon', () => {
    expect(stepDamped(-0.5, 0)).toBe(0)
    expect(dualDampingStep({ raw: 0, mid: 0, far: 0 }, 1.5).raw).toBe(1)
    expect(dualDampingStep({ raw: 0, mid: 0, far: 0 }, -0.5).raw).toBe(0)
    let state = { raw: 0, mid: 0, far: 0 }
    for (let i = 0; i < 400; i++) state = dualDampingStep(state, 1)
    expect(Math.abs(state.raw - state.mid)).toBeLessThan(CONVERGE_EPSILON)
    expect(Math.abs(state.raw - state.far)).toBeLessThan(CONVERGE_EPSILON)
    expect(state.mid).toBe(1)
    expect(state.far).toBe(1)
  })

  it('uses the declared damping constants', () => {
    expect(MID_DAMPING).toBe(0.07)
    expect(FAR_DAMPING).toBe(0.035)
    expect(stepDamped(1, 0)).toBeCloseTo(MID_DAMPING)
    expect(stepDamped(1, 0, FAR_DAMPING)).toBeCloseTo(FAR_DAMPING)
  })
})

describe('shouldCommitProgress (render quantization gate)', () => {
  it('does not commit below the threshold', () => {
    const below = COMMIT_THRESHOLD - 0.0001
    expect(shouldCommitProgress(
      { raw: 0, mid: 0.5, far: 0.3 },
      { raw: 0.5, mid: 0.5 + below, far: 0.3 },
    )).toBe(false)
  })

  it('commits at or above the threshold, or at either endpoint', () => {
    expect(shouldCommitProgress(
      { raw: 0, mid: 0, far: 0 },
      { raw: 0.5, mid: COMMIT_THRESHOLD, far: 0 },
    )).toBe(true)
    expect(shouldCommitProgress(
      { raw: 0.5, mid: 0, far: 0 },
      { raw: 0.5, mid: 0, far: COMMIT_THRESHOLD },
    )).toBe(true)
    expect(shouldCommitProgress(
      { raw: 1, mid: 0.9, far: 0.8 },
      { raw: 1, mid: 1, far: 1 },
    )).toBe(true)
  })

  it('does not commit for an interior unchanged frame', () => {
    expect(shouldCommitProgress(
      { raw: 0.5, mid: 0, far: 0 },
      { raw: 0.5, mid: 0, far: 0 },
    )).toBe(false)
    expect(shouldCommitProgress(
      { raw: 0, mid: 0, far: 0 },
      { raw: 0, mid: 0, far: 0 },
    )).toBe(true)
  })
})

describe('stageStyleVars', () => {
  it('derives closeup, parallax, glow and dim from the two damped values', () => {
    const vars = stageStyleVars({ raw: 0.95, mid: 0.95, far: 0.9 }, 0)
    expect(vars['--closeup']).toBe(0)
    expect(Number(vars['--city-glow'])).toBeGreaterThan(0)
    expect(Number(vars['--backdrop-dim'])).toBeLessThan(1)
    expect(Number(vars['--parallax-far'])).toBeGreaterThan(Number(vars['--parallax-mid']))
  })

  it('uses closeup to shrink parallax and story opacity', () => {
    const wide = stageStyleVars({ raw: 0.4, mid: 0.4, far: 0.4 }, 0)
    const close = stageStyleVars({ raw: 0.4, mid: 0.4, far: 0.4 }, 1)
    expect(Math.abs(Number(close['--parallax-far']))).toBeLessThan(Math.abs(Number(wide['--parallax-far'])))
    expect(Number(close['--story-opacity'])).toBeLessThan(Number(wide['--story-opacity']))
  })
})

describe('previewProgressAt', () => {
  it('returns a deterministic 0..1 sweep for wall previews', () => {
    expect(previewProgressAt(0, 3000)).toBe(0)
    expect(previewProgressAt(1500, 3000)).toBeCloseTo(0.5)
    expect(previewProgressAt(3000, 3000)).toBe(1)
    expect(previewProgressAt(9999, 3000)).toBe(1)
    expect(previewProgressAt(-100, 3000)).toBe(0)
  })
})
