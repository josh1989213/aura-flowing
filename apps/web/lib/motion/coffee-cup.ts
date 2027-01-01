/**
 * Pure joystick-to-cup physics for the inspiration stage (design-system/pages/inspiration.md).
 *
 * A 2D Canvas reduction of the coffee-roastery demo: the same ±2.5 degree
 * tilt clamp, second-order damped slosh, spring return and push-and-hold yaw
 * gate, kept free of React, GSAP and DOM so the interaction is unit tested.
 */

export const CUP_TILT_LIMIT_DEG = 2.5
export const SLOSH_OMEGA = 3.15
export const SLOSH_DAMPING = 1.05
export const SLOSH_COUPLING = 0.62

export const YAW_EDGE_THRESHOLD = 0.65
export const YAW_DOMINANCE = 1.5
export const YAW_HOLD_MS = 350
export const YAW_TURN_RATE = 120
export const YAW_RETURN_RATE = 90
export const YAW_LIMIT_DEG = 180

export type Vec2 = { x: number; y: number }
export type SloshState = { s: number; v: number }
export type CupState = {
  tilt: Vec2
  slosh: SloshState
  yawDeg: number
  yawInput: -1 | 0 | 1
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/** Clamp a stick vector to the unit circle so diagonal drags feel round, not square. */
export function clampVec2(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y)
  if (len <= 1) return { x: v.x, y: v.y }
  return { x: v.x / len, y: v.y / len }
}

/** Map a unit stick vector onto the ±2.5° cup tilt budget. */
export function vec2ToDeg(v: Vec2): Vec2 {
  return { x: v.x * CUP_TILT_LIMIT_DEG, y: v.y * CUP_TILT_LIMIT_DEG }
}

/** Convert a pointer delta (px) into a unit stick vector (JOYSTICK_RADIUS_PX = 44). */
export function stickFromPointer(dx: number, dy: number, radiusPx = 44): Vec2 {
  if (radiusPx <= 0) return { x: 0, y: 0 }
  return clampVec2({ x: dx / radiusPx, y: dy / radiusPx })
}

/**
 * Breathing hand-sway: three incommensurate sines plus an optional damped
 * impulse from a tap, clamped by the vector length so the cup never tips more
 * than CUP_TILT_LIMIT_DEG.
 */
export function cupTiltVec2(t: number, drag: Vec2, tapTime: number | null = null): Vec2 {
  const breath = 0.32 * Math.sin(t * 0.43 + 0.2) + 0.16 * Math.sin(t * 1.07 + 1.1)
  let impulse = 0
  if (tapTime !== null) {
    const dt = t - tapTime
    if (dt >= 0 && dt <= 4) {
      impulse = 1.6 * 0.95 * Math.exp(-dt * 1.25) * Math.sin(dt * 5.8)
    }
  }
  const x = breath + impulse + drag.x
  const y = drag.y
  const len = Math.hypot(x, y)
  if (len > CUP_TILT_LIMIT_DEG) {
    const s = CUP_TILT_LIMIT_DEG / len
    return { x: x * s, y: y * s }
  }
  return { x, y }
}

/**
 * Second-order damped harmonic oscillator: spring + nonlinear restoring term
 * + damping, coupled to the angular acceleration of the cup.
 */
export function sloshStep(state: SloshState, dt: number, angularAccel: number): SloshState {
  const h = clamp(dt, 0, 1 / 30)
  const spring =
    -SLOSH_OMEGA * SLOSH_OMEGA * state.s - 0.55 * state.s * state.s * Math.abs(state.s)
  const damping = -2 * SLOSH_DAMPING * state.v
  const a = spring + damping + SLOSH_COUPLING * angularAccel
  const v = state.v + a * h
  return { s: clamp(state.s + v * h, -0.3, 0.3), v }
}

/** Lagged liquid height so the slosh trails the tilt instead of snapping with it. */
export function liquidSurfaceAt(r: number, phi: number, slosh: SloshState, t: number): number {
  const rr = clamp(r, 0, 1)
  // Dominant directional pile-up: cos(phi) = +1 on the right wall, -1 on the left.
  const tilt = slosh.s * rr * Math.cos(phi) * 1.4
  const travelling = 0.018 * Math.sin(rr * 9.5 - t * 2.4 + phi * 0.5) * rr
  const standing = 0.012 * Math.sin(rr * 5.2) * Math.cos(phi * 2 - t * 1.35)
  const meniscus = 0.006 * Math.pow(rr, 6)
  return clamp(tilt + travelling + standing + meniscus, -0.3, 0.3)
}

/** Only a deliberate horizontal edge hold (≥350ms) turns the cup; short drags just tilt. */
export function yawInputForStick(stick: Vec2, heldMs: number): -1 | 0 | 1 {
  if (heldMs < YAW_HOLD_MS) return 0
  const ax = Math.abs(stick.x)
  if (ax < YAW_EDGE_THRESHOLD) return 0
  if (ax < Math.abs(stick.y) * YAW_DOMINANCE) return 0
  return stick.x > 0 ? 1 : -1
}

/** Integrate yaw at 120 deg/s while held, return to 0 at 90 deg/s on release. */
export function stepYaw(currentDeg: number, dir: -1 | 0 | 1, dt: number): number {
  const h = clamp(dt, 0, 1 / 30)
  if (dir !== 0) return clamp(currentDeg + dir * YAW_TURN_RATE * h, -YAW_LIMIT_DEG, YAW_LIMIT_DEG)
  if (currentDeg > 0) return Math.max(0, currentDeg - YAW_RETURN_RATE * h)
  if (currentDeg < 0) return Math.min(0, currentDeg + YAW_RETURN_RATE * h)
  return 0
}

/** Spring-back multiplier per frame; exponent ensures frame-rate independence. */
export function springFactor(dt: number): number {
  return Math.pow(0.82, clamp(dt, 0, 1 / 30) * 60)
}

/** Initial resting state for the stage and the replay button. */
export function initialCupState(): CupState {
  return {
    tilt: { x: 0, y: 0 },
    slosh: { s: 0, v: 0 },
    yawDeg: 0,
    yawInput: 0,
  }
}

/**
 * Advance one frame. `drag` is the held stick vector (unit circle), or null
 * when the pointer is released, in which case the stick springs back to rest.
 */
export function stepCup(
  state: CupState,
  dt: number,
  t: number,
  drag: Vec2 | null,
  heldMs: number,
  tapTime: number | null,
): CupState {
  const stick = drag
    ? drag
    : { x: state.tilt.x * springFactor(dt) / CUP_TILT_LIMIT_DEG, y: state.tilt.y * springFactor(dt) / CUP_TILT_LIMIT_DEG }
  const deg = vec2ToDeg(clampVec2(stick))
  const tilt = cupTiltVec2(t, deg, tapTime)
  const stepDt = Math.max(clamp(dt, 0, 1 / 30), 1e-4)
  const accel = {
    x: (tilt.x - state.tilt.x) / stepDt,
    y: (tilt.y - state.tilt.y) / stepDt,
  }
  const slosh = sloshStep(state.slosh, stepDt, accel.x)
  const yawInput = drag ? yawInputForStick(drag, heldMs) : 0
  return {
    tilt,
    slosh,
    yawDeg: stepYaw(state.yawDeg, yawInput, stepDt),
    yawInput,
  }
}

/** Deterministic preview timeline: tilt, slosh and a right-then-left sweep over 3s. */
export function previewCupState(elapsedMs: number, budgetMs: number): CupState {
  const p = budgetMs > 0 ? clamp(elapsedMs / budgetMs, 0, 1) : 0
  const t = p * 3
  const stick: Vec2 = { x: Math.sin(Math.PI * p) * 0.85, y: Math.cos(Math.PI * 2 * p) * 0.25 }
  const tilt = cupTiltVec2(t, vec2ToDeg(stick))
  const slosh: SloshState = { s: 0.26 * Math.sin(Math.PI * 2 * p), v: 0 }
  // Cosine-integrated sweep: starts at 0, turns right to +90° around p=0.25,
  // crosses 0 at p=0.5, turns left to -90° around p=0.75, settles at 0.
  const yawDeg = 90 * Math.sin(Math.PI * 2 * p)
  return {
    tilt,
    slosh,
    yawDeg,
    yawInput: 0,
  }
}
