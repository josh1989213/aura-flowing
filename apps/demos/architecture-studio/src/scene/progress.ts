// src/scene/progress.ts
// 單一來源：以可見主要段落的錨點等權重映射捲動進度 p ∈ [0,1]。
// 手機 Works 拉長不會把後段擠進 p → 1 的飽和尾巴。

import { sectionProgress } from './sun'

export type ProgressSource = {
  /** 由目前捲動位置計算 p ∈ [0,1] */
  get: () => number
  /** 依 p ∈ [0,1] 回推捲動位置（供日照刻度跳轉） */
  scrollToProgress: (p: number) => number
}

const DATA_ANCHORS = 'data-daylight-anchor'

/**
 * 從 DOM 讀取標記了 data-daylight-anchor 的主要 <section> 頂部偏移。
 * 當錨點不足或版面尚未完成時，退回等分端點以確保單調。
 */
export function readSectionAnchors(): number[] {
  if (typeof document === 'undefined') return []
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(`[${DATA_ANCHORS}]`))
  const anchors = nodes
    .map((el) => el.getBoundingClientRect().top + window.scrollY)
    .sort((a, b) => a - b)
  if (anchors.length >= 2) return anchors
  return [0, Math.max(document.documentElement.scrollHeight - window.innerHeight, 1) * 0.5]
}

export function createProgressSource(): ProgressSource {
  const compute = () => {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
    const anchors = readSectionAnchors()
    return { maxScroll, anchors }
  }
  return {
    get: () => {
      const { maxScroll, anchors } = compute()
      return sectionProgress(window.scrollY, maxScroll, anchors)
    },
    scrollToProgress: (p: number) => {
      const { maxScroll, anchors } = compute()
      const points = [...anchors, maxScroll]
      const segments = points.length - 1
      const clamped = Math.min(Math.max(p, 0), 1)
      const seg = Math.min(Math.floor(clamped * segments), segments - 1)
      const local = clamped * segments - seg
      return points[seg] + local * Math.max(points[seg + 1] - points[seg], 1)
    },
  }
}
