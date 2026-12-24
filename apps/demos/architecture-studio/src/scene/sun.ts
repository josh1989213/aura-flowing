// src/scene/sun.ts
// 純函式：太陽位置、天空色權重、相機位置。
// 本檔不得 import three，可被 vitest 直接測試。

export type SunState = {
  elevation: number // 仰角（度）
  azimuth: number // 方位（度，-60..60）
  warmth: number // 0..1，0=正午白，1=日出/日落橙
  intensity: number // 0..1
}

export type SkyWeights = {
  dawn: number
  noon: number
  dusk: number
}

export type CameraState = { x: number }

// clamp 到 [0,1]
function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

// 滾動進度 p 0..1（越界 clamp）
export function sunAt(p: number, sway = 0): SunState {
  const c = clamp01(p)
  // 仰角：8° → 65° → 8°，以半波正弦（p=0.5 高峰）
  const elevation = 8 + 57 * Math.sin(Math.PI * c)
  // 方位：-60 → 0 → +60（線性）
  const baseAzimuth = -60 + 120 * c
  const azimuth = baseAzimuth + sway
  // warmth：低仰角時高，正午時低（cos^2 半波）
  const warmth = Math.pow(Math.cos(Math.PI * c), 2) * 0.85 + 0.15 * Math.sin(Math.PI * c)
  // intensity：日出日落稍暗，正午最亮
  const intensity = 0.55 + 0.45 * Math.sin(Math.PI * c)
  return { elevation, azimuth, warmth, intensity }
}

export function skyAt(p: number): SkyWeights {
  const c = clamp01(p)
  // dawn / noon / dusk 三個停點的高斯混合
  const wDawn = Math.exp(-Math.pow((c - 0) / 0.25, 2))
  const wNoon = Math.exp(-Math.pow((c - 0.5) / 0.25, 2))
  const wDusk = Math.exp(-Math.pow((c - 1) / 0.25, 2))
  const sum = wDawn + wNoon + wDusk || 1
  return { dawn: wDawn / sum, noon: wNoon / sum, dusk: wDusk / sum }
}

export function cameraAt(p: number): CameraState {
  const c = clamp01(p)
  return { x: -1.5 + 3 * c }
}
