'use client'

/**
 * Dual-Damping Scroll Progress — a 2D Canvas reduction of the coffee-roastery
 * scroll choreography.
 *
 * One raw progress target feeds a fast mid layer (0.07) and a slow far layer
 * (0.035). The stage shows the target line, both damped responses, and two
 * parallax layers that arrive at different times. On the article stage drag
 * the right indigo rail (or use arrow / PageUp / PageDown / Home / End keys)
 * to scrub the target; the wall preview runs a deterministic 3s sweep.
 * Reduced motion draws one resting frame and never starts a timer.
 */

import { useEffect, useRef, useState } from 'react'

import {
  COMMIT_THRESHOLD,
  dualDampingStep,
  previewProgressAt,
  type DualDampingState,
} from '@/lib/motion/dual-damping-progress'
import { progressFromVertical } from '@/lib/motion/card-stack'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import type { DemoProps } from '../demo-types'

const PREVIEW_BUDGET_MS = 3000

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

function drawStage(
  canvas: HTMLCanvasElement,
  state: DualDampingState,
  preview: boolean,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, preview ? 1.5 : 2)
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (width === 0 || height === 0) return
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(width * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const sumi900 = token('--sumi-900')
  const sumi700 = token('--sumi-700')
  const sumi600 = token('--sumi-600')
  const indigo300 = token('--indigo-300')
  const indigo800 = token('--indigo-800')
  const ink300 = token('--ink-300')
  const paper = token('--paper')

  ctx.fillStyle = sumi900
  ctx.fillRect(0, 0, width, height)

  const padX = width * 0.08
  const graphW = width - padX * 2
  const graphTop = height * 0.16
  const graphH = height * 0.48
  const baseY = graphTop + graphH

  // Stage ticks and 0..1 guide lines.
  ctx.strokeStyle = sumi600
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const x = padX + (graphW * i) / 4
    ctx.beginPath()
    ctx.moveTo(x, graphTop)
    ctx.lineTo(x, baseY)
    ctx.stroke()
    ctx.fillStyle = ink300
    ctx.font = '10px monospace'
    ctx.fillText(String(i * 25).padStart(2, '0'), x - 6, baseY + 16)
  }

  // Target step (raw p): where the reader's scroll wants everything to be.
  const rawX = padX + graphW * state.raw
  ctx.strokeStyle = paper
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(rawX, graphTop)
  ctx.lineTo(rawX, baseY)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = paper
  ctx.font = '10px monospace'
  ctx.fillText('RAW', Math.min(rawX + 4, width - 34), graphTop - 6)

  // Damped response curves over the same elapsed frames from 0 -> raw.
  const samples = 70
  const drawCurve = (color: string, pick: (s: DualDampingState) => number, label: string) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i <= samples; i++) {
      const s = dualDampingStep({ raw: 0, mid: 0, far: 0 }, state.raw * (i / samples))
      const x = padX + (graphW * i) / samples
      const y = baseY - graphH * pick(s)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.fillStyle = color
    ctx.font = '10px monospace'
    ctx.fillText(label, padX + 2, graphTop - 6)
  }
  drawCurve(indigo300, (s) => s.mid, 'MID 0.07')
  drawCurve(indigo800, (s) => s.far, 'FAR 0.035')

  // Current markers on the raw vertical line.
  const markY = (v: number) => baseY - graphH * v
  ctx.fillStyle = indigo300
  ctx.fillRect(rawX - 3, markY(state.mid) - 3, 6, 6)
  ctx.fillStyle = indigo800
  ctx.fillRect(rawX - 3, markY(state.far) - 3, 6, 6)

  // Two parallax bands below the curves: far moves slower than mid.
  const bandY = height * 0.78
  const bandH = height * 0.07
  ctx.fillStyle = sumi700
  ctx.fillRect(padX, bandY, graphW, 1)
  ctx.fillStyle = indigo800
  ctx.fillRect(padX + graphW * state.far * 0.72, bandY - bandH - 6, graphW * 0.18, bandH)
  ctx.fillStyle = indigo300
  ctx.fillRect(padX + graphW * state.mid * 0.72, bandY + 8, graphW * 0.12, bandH)

  // Readout.
  ctx.fillStyle = ink300
  ctx.font = '11px monospace'
  ctx.fillText(
    `raw ${state.raw.toFixed(2)}  mid ${state.mid.toFixed(2)}  far ${state.far.toFixed(2)}  Δ ${COMMIT_THRESHOLD.toFixed(3)}`,
    padX,
    height - 12,
  )
}

export function DualDampingProgress({
  preview = false,
  budgetMs = PREVIEW_BUDGET_MS,
  runKey = 0,
}: DemoProps) {
  const reduced = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const state = useRef<DualDampingState>({ raw: 0, mid: 0, far: 0 })
  const target = useRef(0)
  const lastCommitted = useRef<DualDampingState>({ raw: 0, mid: 0, far: 0 })
  const [railProgress, setRailProgress] = useState(0)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    state.current = { raw: 0, mid: 0, far: 0 }
    target.current = 0
    lastCommitted.current = { raw: 0, mid: 0, far: 0 }
    setRailProgress(0)

    if (reduced) {
      drawStage(el, state.current, preview)
      return
    }

    const started = performance.now()
    let frame = 0
    let lastRail = -1
    const tick = () => {
      const next = preview
        ? dualDampingStep(
            state.current,
            previewProgressAt(performance.now() - started, budgetMs),
          )
        : dualDampingStep(state.current, target.current)
      state.current = next
      drawStage(el, next, preview)
      const committed =
        Math.abs(next.mid - lastCommitted.current.mid) >= COMMIT_THRESHOLD ||
        Math.abs(next.far - lastCommitted.current.far) >= COMMIT_THRESHOLD ||
        next.raw === 0 ||
        next.raw === 1
      if (committed) {
        lastCommitted.current = next
        const railValue = preview ? next.raw : target.current
        if (Math.abs(railValue - lastRail) >= 0.004 || railValue === 0 || railValue === 1) {
          lastRail = railValue
          setRailProgress(railValue)
        }
      }
      if (preview && next.raw >= 1) return
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [preview, budgetMs, runKey, reduced])

  useEffect(() => {
    if (preview || reduced) return
    const hostEl = host.current
    const railEl = rail.current
    if (!hostEl || !railEl) return

    const setFromY = (clientY: number) => {
      const rect = railEl.getBoundingClientRect()
      target.current = progressFromVertical(clientY - rect.top, rect.height)
      setRailProgress(target.current)
    }
    const onPointerDown = (event: PointerEvent) => {
      ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
      setFromY(event.clientY)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (event.buttons === 0) return
      if (event.currentTarget !== railEl || !railEl.hasPointerCapture(event.pointerId)) return
      setFromY(event.clientY)
    }
    const onKey = (event: KeyboardEvent) => {
      let next = target.current
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(next + 0.1, 1)
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(next - 0.1, 0)
      else if (event.key === 'PageDown') next = Math.min(next + 0.5, 1)
      else if (event.key === 'PageUp') next = Math.max(next - 0.5, 0)
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = 1
      else return
      event.preventDefault()
      target.current = next
      setRailProgress(next)
    }

    hostEl.addEventListener('keydown', onKey)
    railEl.addEventListener('pointerdown', onPointerDown)
    railEl.addEventListener('pointermove', onPointerMove)
    return () => {
      hostEl.removeEventListener('keydown', onKey)
      railEl.removeEventListener('pointerdown', onPointerDown)
      railEl.removeEventListener('pointermove', onPointerMove)
    }
  }, [preview, reduced])

  const interactive = !preview && !reduced

  return (
    <div ref={host} data-motion="current" className="relative h-full w-full bg-sumi-900">
      <div className={`flex h-full items-stretch ${preview ? 'px-2 py-2' : 'px-4 py-6'}`}>
        <div className="relative flex-1 overflow-hidden">
          <canvas ref={canvas} className="h-full w-full" aria-hidden="true" />
        </div>
        {!reduced ? (
          <div className="ml-3 flex w-5 shrink-0 flex-col items-center gap-2">
            <span className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-indigo-300">
              Raw
            </span>
            <div
              ref={rail}
              role="slider"
              tabIndex={interactive ? 0 : -1}
              aria-label="Target scroll progress"
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(railProgress * 100)}
              className="relative min-h-[120px] w-5 flex-1 cursor-ns-resize touch-none border-l border-indigo-300"
            >
              <span
                aria-hidden="true"
                className="absolute left-0 w-1 bg-indigo-300"
                style={{ height: '25%', transform: `translateY(${railProgress * 300}%)` }}
              />
            </div>
          </div>
        ) : null}
      </div>
      {interactive ? (
        <span className="sr-only">
          Vertical target scrollbar. Drag down to advance, up to rewind, or use arrow keys,
          PageUp, PageDown, Home and End. The mid and far layers follow with different damping.
        </span>
      ) : null}
    </div>
  )
}
