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

/** 三位設計師對應晨／午／昏的照明權重（各 0..1）。 */
export type CredentialIllumination = {
  dawn: number
  noon: number
  dusk: number
}

// clamp 到 [0,1]
function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

/**
 * 局部日照進度 q（0..1）對應三位設計師的照明權重。
 * 三角核（半寬 0.35）令 q=0 / 0.5 / 1 各自為 1、其餘精準為 0；
 * 過渡中點兩相鄰權重皆為 0.286 < 0.5，任一 q 至多一張 > 0.5，
 * 且無「三張全暗」的空檔，形成互斥的聚光燈效果。
 */
export function credentialIllumination(q: number): CredentialIllumination {
  const c = clamp01(q)
  const tri = (center: number) => Math.max(0, 1 - Math.abs(c - center) / 0.35)
  return {
    dawn: tri(0),
    noon: tri(0.5),
    dusk: tri(1),
  }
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

/** 互動選中的卡片（0=日出／1=正午／2=日落）恰一張全亮，其餘為 0。 */
export function activeCardIllumination(index: number): CredentialIllumination {
  const idx = Math.min(2, Math.max(0, Math.round(index)))
  return {
    dawn: idx === 0 ? 1 : 0,
    noon: idx === 1 ? 1 : 0,
    dusk: idx === 2 ? 1 : 0,
  }
}

/**
 * 游標／觸控在卡片內的歸一化位置（x 左→右、y 下→上）對應曝光度 0..1。
 * 水平位移權重較高，模擬光由左向右移入；兩方向皆單調遞增。
 */
export function exposureAt(pointerX: number, pointerY: number): number {
  return clamp01(clamp01(pointerX) * 0.65 + clamp01(pointerY) * 0.35)
}

/** 曝光 0.5 為該卡基準時段方位；升高朝正午（0°）收斂，降低往日出／日落外側偏移。 */
export function exposureAzimuth(cardIndex: number, exposure: number): number {
  const idx = Math.min(2, Math.max(0, Math.round(cardIndex)))
  const sign = idx === 0 ? -1 : idx === 2 ? 1 : 0
  return sunAt(idx / 2).azimuth + sign * (0.5 - clamp01(exposure)) * 60
}
