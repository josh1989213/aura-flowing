// src/scene/progress.ts
// 單一進度來源：總滾動距離線性映射 p ∈ [0,1]，配合長軌道與低阻尼製造慢節奏。

export type ProgressSource = {
  get: (scrollY?: number) => number
  scrollToProgress: (p: number) => number
}

export function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

export function linearProgress(scrollY: number, maxScroll: number): number {
  return clamp01(scrollY / Math.max(maxScroll, 1))
}

// 段落停格：以每段中點為核心，切換僅落在邊界 ±10% 的窄帶且單調前進。
export function segmentIndex(p: number, count: number): number {
  if (count <= 1) return 0
  const clamped = clamp01(p)
  const scaled = clamped * count
  const idx = Math.floor(scaled)
  const local = scaled - idx
  const edge = 0.1
  if (local < edge) return Math.min(idx, count - 1)
  if (local > 1 - edge) return Math.min(idx + 1, count - 1)
  return Math.min(idx, count - 1)
}

/**
 * 舞台背景（深咖啡方案 A）：p≤0.55 為 #4A3423，之後隨黃昏節奏加深至 #241407。
 * 純函式：端點與單調加深可單元測試；熱氣近白色在此底色上對比約 9–15:1。
 */
export function stageBgAt(p: number): string {
  const dusk = clamp01((p - 0.55) / 0.45)
  const r = Math.round(74 - dusk * 38)
  const g = Math.round(52 - dusk * 32)
  const b = Math.round(35 - dusk * 28)
  return `rgb(${r}, ${g}, ${b})`
}

/**
 * 河岸圖層雙遲滯視差：far 吃慢速阻尼、mid 吃現行阻尼（由 App 餵入兩組已阻尼值），
 * 量級 far −18px／mid −42px，特寫時各乘 (1−closeup×0.5) 退讓。純函式可測。
 */
export function parallaxOffsets(farP: number, midP: number, closeup: number): { farY: number; midY: number } {
  const shrink = 1 - clamp01(closeup) * 0.5
  return {
    farY: 0 - 18 * clamp01(farP) * shrink,
    midY: 0 - 42 * clamp01(midP) * shrink,
  }
}

/** 結尾紙卡段（p≥0.92）圖層緩降至 0.35，讓紙卡突出；p≤0.86 維持全亮。 */
export function backdropDimAt(p: number): number {
  const t = clamp01((clamp01(p) - 0.86) / 0.14)
  return 1 - 0.65 * (t * t * (3 - 2 * t))
}

export function createProgressSource(): ProgressSource {
  const maxScroll = () =>
    Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
  return {
    get: (scrollY?: number) => linearProgress(scrollY ?? window.scrollY, maxScroll()),
    scrollToProgress: (p: number) => clamp01(p) * maxScroll(),
  }
}
