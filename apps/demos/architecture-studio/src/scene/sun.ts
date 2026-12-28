// src/scene/sun.ts
// 純函式：分段捲動進度、太陽／天空／相機／大樓旋轉／影子運動學。
// 本檔不得 import three，可被 vitest 直接測試。
// 角度單位一律為「度」，位置單位為 three.js 世界單位。

import { TOWER_PARAMS } from './tower'

export type SunState = {
  elevation: number // 仰角（度），18..60
  azimuth: number // 方位（度，-75..75），不受 sway 影響
  warmth: number // 0..1，低=正午白，高=日出/日落暖
  intensity: number // 0.7..1
}

export type SkyWeights = {
  dawn: number
  noon: number
  dusk: number
}

export type CameraState = {
  x: number
  yaw: number // 鏡頭有限角度繞行（度，-12..12）
}

export type Vector3Like = { x: number; y: number; z: number }

export type GroundPoint = { x: number; z: number }

/** 塔頂高度 = floors * floorHeight + slabThickness（與 towerBounds 同源）。 */
export const TOWER_HEIGHT = TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight + TOWER_PARAMS.slabThickness

/** 三位設計師對應晨／午／昏的照明權重（各 0..1）。 */
export type CredentialIllumination = {
  dawn: number
  noon: number
  dusk: number
}

const DEG = Math.PI / 180

function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi)
}

/**
 * 可見段落等權重分段進度。
 *
 * anchors 為各主要 <section> 的頂部偏移（遞增，至少 2 個），
 * maxScroll = document.documentElement.scrollHeight - window.innerHeight。
 * 每相鄰兩錨點（含最後一錨點到 maxScroll）各佔 0.2（5 段共 1），
 * 段內依該段自身可捲距離線性插值。手機 Works 單欄拉長時，
 * 後續段落不會被擠進 p → 1 的饱和尾巴。
 */
export function sectionProgress(scrollY: number, maxScroll: number, anchors: number[]): number {
  const end = Math.max(maxScroll, 1)
  if (anchors.length < 2) return clamp01(scrollY / end)
  const points = [...anchors, end]
  const segments = points.length - 1
  const weight = 1 / segments
  const y = clamp(scrollY, points[0], end)

  for (let i = 0; i < segments; i++) {
    const start = points[i]
    const stop = points[i + 1]
    if (y <= stop || i === segments - 1) {
      const span = Math.max(stop - start, 1)
      return clamp(i * weight + ((y - start) / span) * weight, 0, 1)
    }
  }
  return 1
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

/**
 * 滾動進度 p 0..1（越界 clamp）。
 *
 * 方位 a(p) = -75 + 150p、仰角 e(p) = 18 + 42 sin(πp)：
 * 最低仰角 18° 避免日落把深色大樓吞進橘光裡。
 * sway 只微調光色／強度，不改方位，以維持影子方位 = a(p) + 180° 的數學關係。
 */
export function sunAt(p: number, sway = 0): SunState {
  const c = clamp01(p)
  const elevation = 18 + 42 * Math.sin(Math.PI * c)
  const azimuth = -75 + 150 * c
  const warmth = clamp(0.12 + 0.28 * Math.pow(Math.cos(Math.PI * c), 2) + 0.03 * Math.sin(Math.PI * c) + sway * 0.015, 0, 0.4)
  const intensity = clamp(0.72 + 0.28 * Math.sin(Math.PI * c) + sway * 0.01, 0.7, 1)
  return { elevation, azimuth, warmth, intensity }
}

/**
 * 太陽在三維空間中的位置向量 S(p)。
 * 與 TowerScene 的 DirectionalLight.position 共用單一來源，影子由它決定。
 * r(p) = 30 + 10p 讓日照距離隨時間微微拉遠，壓住低仰角時影子暴衝。
 */
export function sunVector(p: number): Vector3Like {
  const s = sunAt(p)
  const e = s.elevation * DEG
  const a = s.azimuth * DEG
  const r = 30 + 10 * clamp01(p)
  return {
    x: Math.cos(e) * Math.sin(a) * r,
    y: Math.sin(e) * r,
    z: Math.cos(e) * Math.cos(a) * r,
  }
}

/**
 * 塔頂 V=(baseX, TOWER_HEIGHT, 0) 沿光線 -S(p) 投影到地面 y=0 的落點。
 * G = B - (H / S_y) (S_x, S_z)，故水平長度 |G-B| = H / tan(e(p))。
 * 影子方位 a_shadow = a(p) + 180°，與大樓自轉角 θ_T 無關；
 * 底座 baseX 只平移影子，不改變方位。
 */
export function shadowGroundPoint(p: number, baseX = 0): GroundPoint {
  const s = sunVector(p)
  const t = TOWER_HEIGHT / s.y
  return { x: baseX - t * s.x, z: -t * s.z }
}

export function skyAt(p: number): SkyWeights {
  const c = clamp01(p)
  // dawn / noon / dusk 三個停點的高斯混合（σ=0.35 讓日落仍與正午混合，不全橘）
  const sigma = 0.5
  const wDawn = Math.exp(-Math.pow((c - 0) / sigma, 2))
  const wNoon = 2.3 * Math.exp(-Math.pow((c - 0.5) / sigma, 2))
  const wDusk = Math.exp(-Math.pow((c - 1) / sigma, 2))
  const sum = wDawn + wNoon + wDusk || 1
  return { dawn: wDawn / sum, noon: wNoon / sum, dusk: wDusk / sum }
}

/** 鏡頭隨 p 做有限角度繞行（-12° → +12°）與水平視差（-1.5 → +1.5）。 */
export function cameraAt(p: number): CameraState {
  const c = clamp01(p)
  return { x: -1.5 + 3 * c, yaw: -12 + 24 * c }
}

/** 大樓本體有限角度單向旋轉（度）：0° → 12°，由阻尼後的 p 驅動，不循環。 */
export function towerYaw(p: number): number {
  return 12 * clamp01(p)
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
  const base = sunAt(idx / 2).azimuth
  return base * (2 - 2 * clamp01(exposure))
}
