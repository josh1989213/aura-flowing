import { describe, expect, it } from 'vitest'

import {
  CUP_TILT_LIMIT_DEG,
  SLOSH_COUPLING,
  YAW_HOLD_MS,
  YAW_LIMIT_DEG,
  YAW_TURN_RATE,
  clampVec2,
  cupTiltVec2,
  initialCupState,
  liquidSurfaceAt,
  previewCupState,
  sloshStep,
  springFactor,
  stickFromPointer,
  stepCup,
  stepYaw,
  vec2ToDeg,
  yawInputForStick,
} from './coffee-cup'

describe('coffee-cup joystick math', () => {
  it('clamps a stick vector to the unit circle without changing its direction', () => {
    expect(clampVec2({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 })
    const v = clampVec2({ x: 3, y: 4 })
    expect(v.x).toBeCloseTo(0.6, 6)
    expect(v.y).toBeCloseTo(0.8, 6)
  })

  it('maps pointer pixels through the 44px joystick radius', () => {
    expect(stickFromPointer(44, 0)).toEqual({ x: 1, y: 0 })
    expect(stickFromPointer(22, 0).x).toBeCloseTo(0.5, 6)
    expect(stickFromPointer(44, 44).x).toBeCloseTo(Math.SQRT1_2, 6)
    expect(stickFromPointer(10, 0, 0)).toEqual({ x: 0, y: 0 })
  })

  it('converts a unit stick vector to the ±2.5 degree tilt budget', () => {
    expect(vec2ToDeg({ x: 1, y: 0 })).toEqual({ x: CUP_TILT_LIMIT_DEG, y: 0 })
    expect(vec2ToDeg({ x: -0.5, y: 0.5 })).toEqual({ x: -1.25, y: 1.25 })
  })

  it('never lets breathing, tap impulse and drag exceed the tilt limit', () => {
    for (const t of [0, 0.7, 1.4, 3.2, 8]) {
      const tilt = cupTiltVec2(t, { x: 2.5, y: 2.5 }, t - 0.4)
      expect(Math.hypot(tilt.x, tilt.y)).toBeLessThanOrEqual(CUP_TILT_LIMIT_DEG + 1e-9)
    }
  })

  it('damps the slosh oscillator back toward rest', () => {
    let s = { s: 0.2, v: 0 }
    for (let i = 0; i < 180; i++) s = sloshStep(s, 1 / 60, 0)
    expect(Math.abs(s.s)).toBeLessThan(0.01)
    expect(Math.abs(s.v)).toBeLessThan(0.05)
  })

  it('clamps the slosh displacement and the frame delta', () => {
    const blown = sloshStep({ s: 0, v: 1000 }, 10, 1000)
    expect(Math.abs(blown.s)).toBeLessThanOrEqual(0.3)
    expect(sloshStep({ s: 0.1, v: 0 }, 0, 0)).toEqual({ s: 0.1, v: 0 })
  })

  it('keeps the surface near rest at the cup centre and applies the slosh tilt outward', () => {
    expect(liquidSurfaceAt(0, 0, { s: 0, v: 0 }, 0)).toBe(0)
    expect(liquidSurfaceAt(1, 0, { s: 0.2, v: 0 }, 0)).toBeGreaterThan(
      liquidSurfaceAt(0, 0, { s: 0.2, v: 0 }, 0),
    )
  })

  it('requires a long horizontal edge hold before turning the cup', () => {
    expect(yawInputForStick({ x: 1, y: 0 }, YAW_HOLD_MS - 1)).toBe(0)
    expect(yawInputForStick({ x: 1, y: 0 }, YAW_HOLD_MS)).toBe(1)
    expect(yawInputForStick({ x: -1, y: 0 }, YAW_HOLD_MS)).toBe(-1)
    expect(yawInputForStick({ x: 0.5, y: 0 }, YAW_HOLD_MS)).toBe(0)
    expect(yawInputForStick({ x: 0.9, y: 0.8 }, YAW_HOLD_MS)).toBe(0)
  })

  it('integrates yaw within ±80 degrees and returns to zero on release', () => {
    let yaw = 0
    for (let i = 0; i < 600; i++) yaw = stepYaw(yaw, 1, 1 / 60)
    expect(yaw).toBe(YAW_LIMIT_DEG)
    for (let i = 0; i < 600; i++) yaw = stepYaw(yaw, 0, 1 / 60)
    expect(yaw).toBe(0)
  })

  it('springs the released stick back toward rest and settles the yaw', () => {
    let state = initialCupState()
    for (let i = 0; i < 60; i++) {
      state = stepCup(state, 1 / 60, i / 60, { x: 1, y: 0 }, 250, null)
    }
    const releasedTiltX = state.tilt.x
    for (let i = 0; i < 120; i++) {
      state = stepCup(state, 1 / 60, 1 + i / 60, null, 0, null)
    }
    expect(Math.abs(state.tilt.x)).toBeLessThan(Math.abs(releasedTiltX))
    expect(state.yawInput).toBe(0)
    expect(state.yawDeg).toBeLessThanOrEqual(0.01)
  })

  it('returns a bounded, repeatable preview state at the budget end', () => {
    const end = previewCupState(3000, 3000)
    expect(end).toEqual(previewCupState(9000, 3000))
    expect(Math.hypot(end.tilt.x, end.tilt.y)).toBeLessThanOrEqual(CUP_TILT_LIMIT_DEG + 1e-9)
    expect(Math.abs(end.yawDeg)).toBeLessThanOrEqual(YAW_LIMIT_DEG)
  })

  it('decays the spring factor monotonically', () => {
    expect(springFactor(0)).toBe(1)
    expect(springFactor(1 / 60)).toBeLessThan(1)
    expect(springFactor(1)).toBe(springFactor(1 / 30))
  })

  it('starts turning at a shorter edge dwell and reaches a visible yaw within half a second', () => {
    expect(YAW_HOLD_MS).toBeLessThanOrEqual(350)
    expect(yawInputForStick({ x: 1, y: 0 }, YAW_HOLD_MS - 1)).toBe(0)
    expect(yawInputForStick({ x: 0.7, y: 0 }, YAW_HOLD_MS)).toBe(1)
    expect(yawInputForStick({ x: -0.7, y: 0 }, YAW_HOLD_MS)).toBe(-1)

    let yaw = 0
    for (let i = 0; i < 30; i++) yaw = stepYaw(yaw, 1, 1 / 60)
    expect(yaw).toBeGreaterThanOrEqual(55)
    expect(YAW_TURN_RATE).toBeGreaterThanOrEqual(120)
  })

  it('turns left and right symmetrically once the edge dwell is satisfied', () => {
    const run = (dir: -1 | 1) => {
      let state = initialCupState()
      for (let i = 0; i < 90; i++) {
        state = stepCup(state, 1 / 60, i / 60, { x: dir, y: 0 }, YAW_HOLD_MS + i * 16, null)
      }
      return state.yawDeg
    }
    expect(run(1)).toBeGreaterThan(90)
    expect(run(-1)).toBeLessThan(-90)
    expect(run(1)).toBeCloseTo(-run(-1), 4)
  })

  it('sweeps both directions during the 3-second wall preview', () => {
    const samples = Array.from({ length: 31 }, (_, i) => previewCupState(i * 100, 3000).yawDeg)
    expect(Math.max(...samples)).toBeGreaterThan(30)
    expect(Math.min(...samples)).toBeLessThan(-30)
  })

  it('couples the small tilt into a dramatic, bounded slosh oscillation', () => {
    expect(SLOSH_COUPLING).toBeGreaterThan(0.5)
    let state = initialCupState()
    const samples: number[] = []
    for (let i = 0; i < 180; i++) {
      state = stepCup(state, 1 / 60, i / 60, { x: 1, y: 0 }, 0, null)
      samples.push(state.slosh.s)
    }
    const peak = Math.max(...samples.map(Math.abs))
    expect(peak).toBeGreaterThan(0.08)
    expect(peak).toBeLessThanOrEqual(0.3)

    // After release the surface must oscillate (cross zero more than once)
    // and then settle back toward rest.
    const released: number[] = []
    for (let i = 0; i < 240; i++) {
      state = stepCup(state, 1 / 60, 3 + i / 60, null, 0, null)
      released.push(state.slosh.s)
    }
    let crossings = 0
    for (let i = 1; i < released.length; i++) {
      if (Math.sign(released[i]) !== Math.sign(released[i - 1])) crossings++
    }
    expect(crossings).toBeGreaterThanOrEqual(2)
    expect(Math.abs(released[released.length - 1])).toBeLessThan(0.1)
    expect(Math.abs(released[released.length - 1])).toBeLessThan(
      Math.max(...released.map(Math.abs)),
    )
  })

  it('produces a visible left-right surface height difference under slosh', () => {
    const slosh = { s: 0.2, v: 0 }
    const right = liquidSurfaceAt(1, 0, slosh, 0)
    const left = liquidSurfaceAt(1, Math.PI, slosh, 0)
    expect(right - left).toBeGreaterThan(0.2)
    expect(liquidSurfaceAt(1, 0, slosh, 0)).toBeLessThanOrEqual(0.3)
  })

  it('shows clear slosh amplitude during the 3-second wall preview', () => {
    const samples = Array.from({ length: 31 }, (_, i) =>
      Math.abs(previewCupState(i * 100, 3000).slosh.s),
    )
    expect(Math.max(...samples)).toBeGreaterThan(0.15)
  })
})
