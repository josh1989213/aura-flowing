'use client'

import { useEffect, useRef, useState } from 'react'

import { previewProgress, progressFromVertical } from '@/lib/motion/card-stack'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

const FOLLOW = 0.16

/**
 * Shared vertical browser-style scrollbar for the three daylight demos
 * (specs/018-architecture-daylight-cluster). Reuses CardStack3D's slider
 * contract: drag down to advance, drag up to rewind, no spring-back on
 * pointerleave, keyboard stepping when focused.
 *
 * Three modes:
 * - preview: steady 3s timeline from 0 to PREVIEW_MAX_PROGRESS, no pointer input
 * - interactive: article stage, damped vertical drag + keyboard
 * - reduced: static first frame, no timers or listeners
 */
export function DaylightBar({
  preview = false,
  budgetMs = 3000,
  runKey = 0,
  valueText,
  step = 0.2,
  onProgress,
  children,
}: {
  preview?: boolean
  budgetMs?: number
  runKey?: number
  valueText: (p: number) => string
  step?: number
  onProgress: (p: number) => void
  children: React.ReactNode
}) {
  const host = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    const hostEl = host.current
    const rail = track.current
    if (!hostEl || !rail) return
    if (reduced) {
      setProgress(0)
      onProgress(0)
      return
    }

    let target = 0
    let current = 0
    let frame = 0
    const started = performance.now()
    const end = previewProgress(budgetMs, budgetMs)

    const tick = () => {
      if (preview) {
        current = previewProgress(performance.now() - started, budgetMs)
        target = current
        if (current >= end) {
          onProgress(current)
          return
        }
      } else {
        current += (target - current) * FOLLOW
      }
      setProgress(current)
      onProgress(current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    const setFromY = (clientY: number) => {
      const rect = rail.getBoundingClientRect()
      target = progressFromVertical(clientY - rect.top, rect.height)
    }
    const onPointerDown = (event: PointerEvent) => {
      const el = event.currentTarget as HTMLElement
      el.setPointerCapture(event.pointerId)
      setFromY(event.clientY)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (event.buttons === 0) return
      if (event.currentTarget !== rail || !rail.hasPointerCapture(event.pointerId)) return
      setFromY(event.clientY)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        target = Math.min(target + step, 1)
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        target = Math.max(target - step, 0)
      } else if (event.key === 'PageDown') {
        target = Math.min(target + 0.5, 1)
      } else if (event.key === 'PageUp') {
        target = Math.max(target - 0.5, 0)
      } else if (event.key === 'Home') {
        target = 0
      } else if (event.key === 'End') {
        target = 1
      } else return
      event.preventDefault()
    }

    hostEl.addEventListener('keydown', onKey)
    rail.addEventListener('pointerdown', onPointerDown)
    rail.addEventListener('pointermove', onPointerMove)

    return () => {
      cancelAnimationFrame(frame)
      hostEl.removeEventListener('keydown', onKey)
      rail.removeEventListener('pointerdown', onPointerDown)
      rail.removeEventListener('pointermove', onPointerMove)
    }
  }, [preview, budgetMs, runKey, reduced, step, onProgress])

  const interactive = !preview && !reduced

  return (
    <div ref={host} data-motion="current" className="relative h-full w-full bg-sumi-900">
      <div
        tabIndex={interactive ? 0 : undefined}
        role={interactive ? 'group' : undefined}
        aria-label={interactive ? 'Daylight timeline: drag the vertical scrollbar to change the time of day' : undefined}
        className={`flex h-full items-stretch ${preview ? 'px-3 py-2' : 'px-4 py-6'}`}
      >
        {interactive ? (
          <span className="sr-only">
            Vertical daylight scrollbar. Drag down to advance the day, up to rewind, or use the arrow
            keys, PageUp, PageDown, Home and End.
          </span>
        ) : null}

        <div className="relative flex-1 overflow-hidden">{children}</div>

        {!reduced ? (
          <div className="ml-3 flex w-5 shrink-0 flex-col items-center gap-2">
            <span className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-indigo-300">
              Day
            </span>
            <div
              ref={track}
              role="slider"
              tabIndex={-1}
              aria-label="Daylight progress"
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              aria-valuetext={valueText(progress)}
              className="relative min-h-[120px] w-5 flex-1 cursor-ns-resize touch-none border-l border-indigo-300"
            >
              <span
                aria-hidden="true"
                className="absolute left-0 w-1 bg-indigo-300"
                style={{ height: '25%', transform: `translateY(${progress * 300}%)` }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
