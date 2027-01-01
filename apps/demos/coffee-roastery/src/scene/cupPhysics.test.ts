import { describe, expect, it } from 'vitest'
import {
  cityReflectionAmount,
  cupTilt,
  cupTiltVec2,
  CUP_TILT_LIMIT_DEG,
  latteDispersion,
  latteWarp,
  liquidLevelAt,
  liquidSurfaceY,
  liquidSurfaceYVec2,
  orientationToVec2,
  sloshStep,
  stepYaw,
  yawInputForStick,
  sloshStepVec2,
  windShield,
  windShieldVec2,
} from './cupPhysics'

describe('cupTilt', () => {
  it('stays within ±2.5° and converges after an event impulse', () => {
    const events = [{ time: 1, amplitude: 1.8 }]
    for (let t = 0; t < 12; t += 0.05) {
      expect(Math.abs(cupTilt(t, events))).toBeLessThanOrEqual(CUP_TILT_LIMIT_DEG)
    }
    const tail = Math.abs(cupTilt(5, events))
    expect(tail).toBeLessThan(0.9)
  })

  it('adds drag tilt without exceeding the clamp', () => {
    expect(cupTilt(0, [], 2.5)).toBeLessThanOrEqual(CUP_TILT_LIMIT_DEG)
    expect(cupTilt(0, [], -2.5)).toBeGreaterThanOrEqual(-CUP_TILT_LIMIT_DEG)
  })
})

describe('sloshStep', () => {
  it('remains finite over 10,000 steps', () => {
    let state = { s: 0, v: 0 }
    for (let i = 0; i < 10000; i++) {
      state = sloshStep(state, 1 / 60, Math.sin(i * 0.05) * 4)
      expect(Number.isFinite(state.s)).toBe(true)
      expect(Number.isFinite(state.v)).toBe(true)
      expect(Math.abs(state.s)).toBeLessThanOrEqual(0.3)
    }
  })
})

describe('liquidLevelAt and liquidSurfaceY', () => {
  it('drains monotonically from 0.92 to 0.30', () => {
    expect(liquidLevelAt(0)).toBeCloseTo(0.92)
    expect(liquidLevelAt(0.333)).toBeCloseTo(0.8)
    expect(liquidLevelAt(1)).toBeCloseTo(0.3)
    let prev = 1
    for (let p = 0; p <= 1; p += 0.01) {
      const y = liquidLevelAt(p)
      expect(y).toBeLessThanOrEqual(prev + 1e-6)
      prev = y
    }
  })

  it('never pierces cup wall or bottom', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      const y0 = liquidLevelAt(p)
      for (let r = 0; r <= 1; r += 0.1) {
        for (let phi = 0; phi < Math.PI * 2; phi += 0.4) {
          const y = liquidSurfaceY(r, phi, y0, 0.3, 2.5)
          expect(y).toBeGreaterThanOrEqual(0.02)
          expect(y).toBeLessThanOrEqual(0.98)
        }
      }
    }
  })
})

describe('latteWarp', () => {
  it('increases dispersion with p and stays inside UV bounds', () => {
    expect(latteDispersion(0)).toBeLessThan(latteDispersion(1))
    for (let p = 0; p <= 1; p += 0.1) {
      const uv = latteWarp({ u: 0.1, v: 0.9 }, 0.2, p, 3)
      expect(uv.u).toBeGreaterThanOrEqual(0)
      expect(uv.u).toBeLessThanOrEqual(1)
      expect(uv.v).toBeGreaterThanOrEqual(0)
      expect(uv.v).toBeLessThanOrEqual(1)
    }
  })
})

describe('cityReflectionAmount', () => {
  it('is 0 at start, peaks near the S3 closeup, and fades back toward the end', () => {
    expect(cityReflectionAmount(0)).toBe(0)
    expect(cityReflectionAmount(1)).toBeLessThan(0.05)
    expect(cityReflectionAmount(0.42)).toBeGreaterThan(0.9)
    expect(cityReflectionAmount(0.42)).toBeGreaterThan(cityReflectionAmount(0.2))
    expect(cityReflectionAmount(0.42)).toBeGreaterThan(cityReflectionAmount(0.8))
  })

  it('is symmetric and deterministic (reversible)', () => {
    for (const p of [0, 0.1, 0.25, 0.42, 0.6, 0.85, 1]) {
      expect(cityReflectionAmount(p)).toBeCloseTo(cityReflectionAmount(p), 8)
      expect(cityReflectionAmount(p)).toBeGreaterThanOrEqual(0)
      expect(cityReflectionAmount(p)).toBeLessThanOrEqual(1)
    }
    expect(cityReflectionAmount(0.3)).toBeCloseTo(cityReflectionAmount(0.54), 3)
  })
})

describe('windShield', () => {
  it('reduces wind deflection and reflection slosh while holding the cup', () => {
    expect(windShield(0)).toBe(1)
    expect(windShield(2.5)).toBeLessThan(0.35)
    expect(windShield(2.5)).toBeGreaterThanOrEqual(0)
    expect(windShield(-2.5)).toBeCloseTo(windShield(2.5), 6)
  })

  it('is monotonic with drag magnitude', () => {
    expect(windShield(0.5)).toBeLessThan(windShield(0))
    expect(windShield(1.5)).toBeLessThan(windShield(0.5))
    expect(windShield(2.5)).toBeLessThan(windShield(1.5))
  })
})

describe('cupTiltVec2', () => {
  it('clamps the 2D vector radius to the tilt limit', () => {
    const v = cupTiltVec2(0, [], { x: 1, y: 1 })
    expect(Math.hypot(v.x, v.y)).toBeLessThanOrEqual(CUP_TILT_LIMIT_DEG + 1e-9)
    const z = cupTiltVec2(0, [], { x: 0, y: 0 })
    expect(Math.abs(z.x)).toBeLessThan(0.6)
    expect(Math.abs(z.y)).toBeLessThan(0.6)
  })

  it('drives both axes independently', () => {
    expect(cupTiltVec2(0, [], { x: 1, y: 0 }).x).toBeCloseTo(cupTiltVec2(0, [], { x: 1, y: 0 }).x, 6)
    expect(cupTiltVec2(0, [], { x: 1, y: 0 }).y).toBeLessThan(Math.abs(cupTiltVec2(0, [], { x: 0, y: 1 }).y))
  })
})

describe('sloshStepVec2', () => {
  it('keeps both axes finite and within bounds over 10,000 steps', () => {
    let state = { sx: 0, vx: 0, sz: 0, vz: 0 }
    for (let i = 0; i < 10000; i++) {
      state = sloshStepVec2(state, 1 / 60, { x: Math.sin(i * 0.05) * 4, y: Math.cos(i * 0.03) * 4 })
      expect(Number.isFinite(state.sx)).toBe(true)
      expect(Number.isFinite(state.sz)).toBe(true)
      expect(Math.abs(state.sx)).toBeLessThanOrEqual(0.3)
      expect(Math.abs(state.sz)).toBeLessThanOrEqual(0.3)
    }
  })
})

describe('liquidSurfaceYVec2', () => {
  it('tilts along both x and z directions', () => {
    const y0 = 0.8
    const flat = liquidSurfaceYVec2(0.5, 0, y0, { sx: 0, sz: 0 }, 0)
    expect(liquidSurfaceYVec2(0.5, 0, y0, { sx: 0.2, sz: 0 }, 0)).toBeGreaterThan(flat)
    expect(liquidSurfaceYVec2(0.5, Math.PI / 2, y0, { sx: 0, sz: 0.2 }, 0)).toBeGreaterThan(flat)
  })

  it('never pierces cup wall or bottom', () => {
    for (let p = 0; p <= 1; p += 0.1) {
      const y0 = liquidLevelAt(p)
      for (let r = 0; r <= 1; r += 0.2) {
        for (let phi = 0; phi < Math.PI * 2; phi += 0.8) {
          const y = liquidSurfaceYVec2(r, phi, y0, { sx: 0.3, sz: -0.3 }, 1)
          expect(y).toBeGreaterThanOrEqual(0.02)
          expect(y).toBeLessThanOrEqual(0.98)
        }
      }
    }
  })
})

describe('windShieldVec2', () => {
  it('matches scalar windShield for x-only drag and shields by magnitude', () => {
    expect(windShieldVec2({ x: 0, y: 0 })).toBe(1)
    expect(windShieldVec2({ x: 2.5, y: 0 })).toBeCloseTo(windShield(2.5), 6)
    expect(windShieldVec2({ x: 0, y: 2.5 })).toBeLessThan(0.35)
    expect(windShieldVec2({ x: 1.8, y: 1.8 })).toBeLessThan(windShieldVec2({ x: 1.8, y: 0 }))
  })
})

describe('orientationToVec2', () => {
  it('applies deadband and clamps to ±1', () => {
    expect(orientationToVec2(2, -2, { beta: 0, gamma: 0 })).toEqual({ x: 0, y: 0 })
    const v = orientationToVec2(40, -40, { beta: 0, gamma: 0 })
    expect(Math.abs(v.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(v.y)).toBeLessThanOrEqual(1)
    const mid = orientationToVec2(10, 0, { beta: 0, gamma: 0 })
    expect(mid.y).toBeGreaterThan(0)
    expect(Math.abs(mid.x)).toBeLessThan(0.01)
  })
})

describe('yaw long-push (round 13)', () => {
  it('requires edge + x-dominance + 1000ms hold', () => {
    expect(yawInputForStick({ x: 1, y: 0 }, 999)).toBe(0)
    expect(yawInputForStick({ x: 1, y: 0 }, 1000)).toBe(1)
    expect(yawInputForStick({ x: -1, y: 0 }, 1000)).toBe(-1)
    expect(yawInputForStick({ x: 0.8, y: 0.53 }, 1000)).toBe(1)
    // y too dominant → no yaw
    expect(yawInputForStick({ x: 0.8, y: 0.6 }, 1200)).toBe(0)
    // not at edge
    expect(yawInputForStick({ x: 0.79, y: 0 }, 1200)).toBe(0)
    expect(yawInputForStick({ x: 0, y: 1 }, 1200)).toBe(0)
  })

  it('stepYaw turns at 30deg/s, clamps ±80, returns at 20deg/s', () => {
    expect(stepYaw(0, 1, 1 / 30)).toBeCloseTo(1)
    expect(stepYaw(0, -1, 1 / 30)).toBeCloseTo(-1)
    expect(stepYaw(79, 1, 1)).toBe(80)
    expect(stepYaw(-79, -1, 1)).toBe(-80)
    expect(stepYaw(10, 0, 1 / 30)).toBeCloseTo(10 - 20 / 30)
    expect(stepYaw(0.1, 0, 1)).toBe(0)
    expect(stepYaw(-0.1, 0, 1)).toBe(0)
  })
})

