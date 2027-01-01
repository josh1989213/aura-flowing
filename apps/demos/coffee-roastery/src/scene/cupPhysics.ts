// src/scene/cupPhysics.ts
// 由時間、S1–S6 進度 p 與事件脈衝推導手搖、黏稠液面與非剛體拉花。
// 純函式：給定同一組inputs永遠得到同一結果（可逆、可單元測試）。

export const CUP_TILT_LIMIT_DEG = 2.5

export type CupEvent = { time: number; amplitude: number }
export type SloshState = { s: number; v: number }
export type LatteUV = { u: number; v: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** 不重複的正弦疊加呼吸，加上事件脈衝的阻尼tails，總幅度夾在 ±2.5°。 */
export function cupTilt(t: number, events: CupEvent[], dragDeg = 0): number {
  const breath =
    0.32 * Math.sin(t * 0.43 + 0.2) +
    0.16 * Math.sin(t * 1.07 + 1.1) +
    0.09 * Math.sin(t * 1.71 + 2.4)
  let impulse = 0
  for (const e of events) {
    const dt = t - e.time
    if (dt < 0 || dt > 4) continue
    impulse += e.amplitude * 0.95 * Math.exp(-dt * 1.25) * Math.sin(dt * 5.8)
  }
  return clamp(breath + impulse + dragDeg, -CUP_TILT_LIMIT_DEG, CUP_TILT_LIMIT_DEG)
}

const SLOSH_OMEGA = 3.15
const SLOSH_DAMPING = 1.35
const SLOSH_COUPLING = 0.105

/** 二階黏滯阻尼諧振子：降低剛性耦合，加入微小非線性還原力。 */
export function sloshStep(state: SloshState, dt: number, angularAccel: number): SloshState {
  const h = clamp(dt, 0, 1 / 30)
  const spring = -SLOSH_OMEGA * SLOSH_OMEGA * state.s - 0.55 * state.s * state.s * Math.abs(state.s)
  const damping = -2 * SLOSH_DAMPING * state.v
  const a = spring + damping + SLOSH_COUPLING * angularAccel
  const v = state.v + a * h
  const s = clamp(state.s + v * h, -0.3, 0.3)
  return { s, v }
}

/** S1 0.92 → S3 0.80 → S5 0.65 → S6 0.30 的飲用曲線。 */
export function liquidLevelAt(p: number): number {
  const t = clamp(p, 0, 1)
  if (t <= 0.333) return 0.92 - 0.12 * smoothstep(0.05, 0.333, t)
  if (t <= 0.667) return 0.8 - 0.15 * smoothstep(0.333, 0.667, t)
  return 0.65 - 0.35 * smoothstep(0.75, 0.98, t)
}

/**
 * 黏稠液面：主 slosh 傾斜＋徑向行進波＋雙頻駐波＋壁面彎月面（meniscus）。
 * 振幅隨飲用變浅而收小，r/phi 為極座標（r∈[0,1]）。
 */
export function liquidSurfaceY(
  r: number,
  phi: number,
  y0: number,
  slosh: number,
  t: number,
): number {
  const rr = clamp(r, 0, 1)
  const depthScale = 0.6 + 0.4 * clamp(y0 / 0.92, 0, 1)
  const tilt = slosh * rr * Math.cos(phi) * 0.85
  const travelling = 0.009 * Math.sin(rr * 9.5 - t * 2.4 + phi * 0.5) * rr * depthScale
  const standing1 = 0.007 * Math.sin(rr * 5.2) * Math.cos(phi * 2 - t * 1.35) * depthScale
  const standing2 = 0.004 * Math.sin(rr * 8.8) * Math.cos(phi * 3 + t * 0.92) * depthScale
  // 壁面彎月面：貼近杯壁輕微爬升
  const meniscus = 0.0055 * Math.pow(rr, 6)
  return clamp(y0 + tilt + travelling + standing1 + standing2 + meniscus, 0.02, 0.98)
}

/** 黏滯擴散 β(p)：S1 0.02 → S3 0.04 → S6 0.14，會隨飲用與杯晃累積。 */
export function latteDispersion(p: number): number {
  const t = clamp(p, 0, 1)
  return 0.02 + 0.045 * t + 0.075 * t * t
}

/** B 高潮：城市倒影量為以 p=0.42 為中心的鐘形曲線，S1 為 0、S6 回落，可逆。 */
export function cityReflectionAmount(p: number): number {
  const t = clamp(p, 0, 1)
  const center = 0.42
  const halfWidth = 0.42
  const d = Math.abs(t - center) / halfWidth
  if (d >= 1) return 0
  const bell = 0.5 * (1 + Math.cos(Math.PI * d))
  return bell * bell
}

/** C-lite：拖曳傾杯＝手掌擋風，回傳殘留風勢因子（0 完全遮擋，1 無遮擋）。 */
export function windShield(dragDeg: number): number {
  const ratio = Math.min(Math.abs(dragDeg) / CUP_TILT_LIMIT_DEG, 1)
  return 1 - 0.8 * smoothstep(0, 1, ratio)
}

export type Vec2 = { x: number; y: number }
export type SloshVec2State = { sx: number; vx: number; sz: number; vz: number }
export type SloshVec2 = { sx: number; sz: number }

/** 二維傾杯：呼吸標量沿 x ＋拖曳向量，總長夾制於 CUP_TILT_LIMIT_DEG。 */
export function cupTiltVec2(t: number, events: CupEvent[], drag: Vec2 = { x: 0, y: 0 }): Vec2 {
  const base = cupTilt(t, events, 0)
  let x = base + drag.x
  let y = drag.y
  const len = Math.hypot(x, y)
  if (len > CUP_TILT_LIMIT_DEG) {
    const s = CUP_TILT_LIMIT_DEG / len
    x *= s
    y *= s
  }
  return { x, y }
}

/** 雙軸諧振子（X、Z 共用 SLOSH_OMEGA/DAMPING），取代單一標量 slosh。 */
export function sloshStepVec2(
  state: SloshVec2State,
  dt: number,
  angularAccel: Vec2,
): SloshVec2State {
  const ax = sloshStep({ s: state.sx, v: state.vx }, dt, angularAccel.x)
  const az = sloshStep({ s: state.sz, v: state.vz }, dt, angularAccel.y)
  return { sx: ax.s, vx: ax.v, sz: az.s, vz: az.v }
}

/** 黏稠液面：傾斜項 sx*cos(phi)+sz*sin(phi)，與向量搖晃方向一致。 */
export function liquidSurfaceYVec2(
  r: number,
  phi: number,
  y0: number,
  slosh: SloshVec2,
  t: number,
): number {
  const scalar = liquidSurfaceY(r, phi, y0, 0, t)
  const rr = clamp(r, 0, 1)
  const tilt = (slosh.sx * Math.cos(phi) + slosh.sz * Math.sin(phi)) * rr * 0.85
  return clamp(scalar + tilt, 0.02, 0.98)
}

/** C-lite 向量版：以向量長度計算遮風量，避免只認水平拖曳。 */
export function windShieldVec2(drag: Vec2): number {
  return windShield(Math.hypot(drag.x, drag.y))
}

export type OrientationBaseline = { beta: number; gamma: number }

const ORIENTATION_DEADBAND_DEG = 3
const ORIENTATION_LIMIT_DEG = 15

/**
 * 裝置傾斜 → 二維向量：gamma（左右傾）→ x、beta 基線差（前後傾向 y），
 * 死區 ±3° 去除靜止漂移，夾制後正規化至 [-1,1]（純函式，可單元測試）。
 */
export function orientationToVec2(beta: number, gamma: number, baseline: OrientationBaseline): Vec2 {
  const dead = (v: number) => {
    const a = Math.abs(v)
    if (a <= ORIENTATION_DEADBAND_DEG) return 0
    return Math.sign(v) * Math.min(a - ORIENTATION_DEADBAND_DEG, ORIENTATION_LIMIT_DEG)
  }
  const x = clamp(dead(gamma - baseline.gamma) / ORIENTATION_LIMIT_DEG, -1, 1)
  const y = clamp(dead(beta - baseline.beta) / ORIENTATION_LIMIT_DEG, -1, 1)
  return { x, y }
}

// 第十三輪：原搖桿長推轉杯。stick 向左/右推到邊並穩定停留滿 1 秒才給旋轉方向，
// 短推不轉；stepYaw 以定速積分 yaw 並夾制，放開後慢速回正到 0。
export const YAW_EDGE_THRESHOLD = 0.8
export const YAW_DOMINANCE = 1.5
export const YAW_HOLD_MS = 1000
export const YAW_TURN_RATE = 30 // deg/s
export const YAW_RETURN_RATE = 20 // deg/s
export const YAW_LIMIT_DEG = 80

export function yawInputForStick(stick: Vec2, heldMs: number): -1 | 0 | 1 {
  if (heldMs < YAW_HOLD_MS) return 0
  const ax = Math.abs(stick.x)
  if (ax < YAW_EDGE_THRESHOLD) return 0
  if (ax < Math.abs(stick.y) * YAW_DOMINANCE) return 0
  return stick.x > 0 ? 1 : -1
}

export function stepYaw(currentDeg: number, dir: -1 | 0 | 1, dt: number): number {
  const h = clamp(dt, 0, 1 / 30)
  let next = currentDeg
  if (dir !== 0) {
    next = currentDeg + dir * YAW_TURN_RATE * h
  } else if (currentDeg > 0) {
    next = Math.max(0, currentDeg - YAW_RETURN_RATE * h)
  } else if (currentDeg < 0) {
    next = Math.min(0, currentDeg + YAW_RETURN_RATE * h)
  }
  return clamp(next, -YAW_LIMIT_DEG, YAW_LIMIT_DEG)
}

export type ScreenRect = { x: number; y: number; w: number; h: number }
/** 二維 curl-like 渦流＋時間累積的黏滯擴散，取代單一線性剪切。 */
export function latteWarp(uv: LatteUV, slosh: number, p: number, t: number): LatteUV {
  const beta = latteDispersion(p)
  const x = uv.u - 0.5
  const y = uv.v - 0.5
  const r = Math.hypot(x, y)
  // 位勢 ψ = sin(9x + 0.7t) cos(7.5y - 0.4t)，curl = (∂ψ/∂y, -∂ψ/∂x)
  const curlX = -0.65 * Math.sin(9 * x + 0.7 * t) * Math.sin(7.5 * y - 0.4 * t) - 0.3 * y
  const curlY = -0.65 * Math.cos(9 * x + 0.7 * t) * Math.cos(7.5 * y - 0.4 * t) + 0.3 * x
  const flow = beta * (0.55 + r * 0.9)
  const sloshX = -slosh * (0.55 * r + 0.25 * r * r) * Math.cos(y * 3.1 + t * 0.4)
  const sloshY = -slosh * (0.28 * r + 0.12 * r * r) * Math.sin(x * 3.4 - t * 0.3)
  return {
    u: clamp(0.5 + x + curlX * flow + sloshX, 0, 1),
    v: clamp(0.5 + y + curlY * flow + sloshY, 0, 1),
  }
}
