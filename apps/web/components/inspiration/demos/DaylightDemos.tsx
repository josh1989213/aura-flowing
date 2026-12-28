'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import {
  DUSK_FLOOR,
  LEGACY_DUSK_ENDPOINT,
  sectionBand,
  sectionReadout,
  shadowGroundPoint,
  skyWeights,
  sunAt,
  sunVector,
  towerYaw,
  visibilityFloor,
} from '@/lib/motion/daylight-cluster'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import type { DemoProps } from '../demo-types'
import { DaylightBar } from './DaylightBar'

type Variant = 'daylight-sections' | 'tower-shadow' | 'dusk-visibility'

/** Read a CSS custom property from :root once (canvas cannot use CSS variables). */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

/**
 * Three thin daylight demos sharing one vertical scrollbar (specs/018).
 *
 * A daylight-sections: five equal-weight section bands, sun arc and shadow.
 * B tower-shadow: tower yaw and ground shadow driven by one p, via sunVector.
 * C dusk-visibility: noon-to-dusk sky with a tower that stays visible.
 *
 * The wall preview runs at a steady 3s pace from p=0 to 0.45 without loading
 * three.js; reduced motion renders the static first frame.
 */
function DaylightDemo({
  variant,
  preview = false,
  budgetMs = 3000,
  runKey = 0,
}: DemoProps & { variant: Variant }) {
  const reduced = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const raf = useRef(0)
  const [progress, setProgress] = useState(0)
  const [compareLegacy, setCompareLegacy] = useState(false)

  const draw = useCallback(
    (p: number) => {
      const el = canvas.current
      if (!el) return
      const ctx = el.getContext('2d')
      if (!ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, preview ? 1.5 : 2)
      const width = el.clientWidth
      const height = el.clientHeight
      if (width === 0 || height === 0) return
      if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) {
        el.width = Math.round(width * dpr)
        el.height = Math.round(height * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const ink300 = token('--ink-300')
      const indigo800 = token('--indigo-800')
      const indigo300 = token('--indigo-300')
      const sumi600 = token('--sumi-600')
      const sumi700 = token('--sumi-700')
      const sumi900 = token('--sumi-900')
      const paper = token('--paper')

      const sun = sunAt(p)
      const sunX = width * (0.12 + 0.76 * p)
      const sunY = height * (0.76 - 0.56 * Math.sin(Math.PI * p))

      if (variant === 'daylight-sections') {
        const anchors = [0, 0.2, 0.4, 0.6, 0.8]
        const band = sectionBand(p, 1, anchors)
        // Five equal-weight section ticks.
        for (let i = 0; i < 5; i++) {
          const y = height * (0.14 + i * 0.18)
          const active = i === band.band
          ctx.strokeStyle = active ? indigo300 : sumi600
          ctx.lineWidth = active ? 2 : 1
          ctx.beginPath()
          ctx.moveTo(width * 0.08, y)
          ctx.lineTo(width * 0.92, y)
          ctx.stroke()
          ctx.fillStyle = active ? indigo300 : ink300
          ctx.font = '10px monospace'
          ctx.fillText(String(i + 1).padStart(2, '0'), width * 0.02, y + 3)
        }
        // Sun arc and marker, plus a ground shadow whose length follows elevation.
        ctx.strokeStyle = indigo800
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let i = 0; i <= 40; i++) {
          const q = i / 40
          const x = width * (0.12 + 0.76 * q)
          const y = height * (0.76 - 0.56 * Math.sin(Math.PI * q))
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
        ctx.fillStyle = indigo300
        ctx.fillRect(sunX - 5, sunY - 5, 10, 10)
        const shadowLen = width * (0.12 + 0.28 * Math.abs(1 - Math.sin(Math.PI * p)))
        const cx = width * 0.5
        const groundY = height * 0.9
        ctx.fillStyle = indigo800
        ctx.fillRect(cx - shadowLen / 2, groundY, shadowLen, 3)
        ctx.fillStyle = paper
        ctx.fillRect(cx - 6, groundY - height * 0.5, 12, height * 0.5)
        return
      }

      if (variant === 'tower-shadow') {
        const groundY = height * 0.84
        const baseX = width * 0.5
        const S = sunVector(p)
        const G = shadowGroundPoint(p, 0)
        // Map the world-space ground point G_x to the stage width.
        const scale = width / 80
        const shadowEnd = baseX + G.x * scale
        const yaw = towerYaw(p)
        const floor = skyWeights(p)
        ctx.fillStyle = indigo800
        ctx.globalAlpha = 0.25 + floor.noon * 0.35
        ctx.beginPath()
        ctx.moveTo(baseX - 10, groundY)
        ctx.lineTo(baseX + 10, groundY)
        ctx.lineTo(shadowEnd + 10, groundY + 10)
        ctx.lineTo(shadowEnd - 10, groundY + 10)
        ctx.closePath()
        ctx.fill()
        ctx.globalAlpha = 1
        // Rotating tower: finite one-way yaw changes the apparent slab overhang.
        ctx.save()
        ctx.translate(baseX, groundY)
        ctx.transform(1, 0, Math.sin((yaw * Math.PI) / 180) * 0.3, 1, 0, 0)
        ctx.fillStyle = paper
        for (let f = 0; f < 8; f++) {
          const y = -height * 0.07 * (f + 1)
          ctx.fillRect(-18, y, 36, 4)
        }
        ctx.fillRect(-10, -height * 0.6, 20, height * 0.6)
        ctx.restore()
        ctx.fillStyle = indigo300
        ctx.beginPath()
        ctx.arc(sunX, sunY, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.font = '10px monospace'
        ctx.fillStyle = ink300
        ctx.fillText(`S_y ${S.y.toFixed(1)}  theta ${yaw.toFixed(1)}deg`, width * 0.04, height * 0.12)
        return
      }

      // dusk-visibility: p spans [0.5, 1] visually; sky settles into muted dusk.
      const q = 0.5 + 0.5 * p
      const sky = skyWeights(q)
      const endpoint = compareLegacy ? LEGACY_DUSK_ENDPOINT : null
      const floor = visibilityFloor(q, endpoint)
      const warm = endpoint ? endpoint.warmth : sun.warmth
      // Dusk contrast is drawn with token-derived luminance bands, not an
      // extra vermilion surface (the accent whitelist is already full, UX-029).
      ctx.fillStyle = sumi700
      ctx.globalAlpha = warm > 0.6 ? 0.7 : 0.35
      ctx.fillRect(0, 0, width, height * 0.7)
      ctx.globalAlpha = Math.min(0.55, sky.noon * 0.45)
      ctx.fillStyle = indigo300
      ctx.fillRect(0, 0, width, height * 0.7)
      ctx.globalAlpha = 1
      const duskShare = endpoint ? endpoint.skyDusk : sky.dusk
      ctx.fillStyle = sumi600
      ctx.globalAlpha = Math.min(0.85, duskShare)
      ctx.fillRect(0, height * 0.35, width, height * 0.65)
      ctx.globalAlpha = 1
      // Tower silhouette stays readable on both floors.
      const cx = width * 0.44
      ctx.fillStyle = sumi900
      ctx.fillRect(cx - 20, height * 0.18, 40, height * 0.72)
      ctx.strokeStyle = floor.visible ? indigo300 : paper
      ctx.lineWidth = 1
      ctx.strokeRect(cx - 20, height * 0.18, 40, height * 0.72)
      // Five luminance bands.
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = ink300
        ctx.globalAlpha = 0.12 + i * 0.06
        ctx.fillRect(width * 0.68, height * (0.24 + i * 0.13), width * 0.24, 2)
      }
      ctx.globalAlpha = 1
      ctx.font = '10px monospace'
      ctx.fillStyle = ink300
      ctx.fillText(
        `dusk ${duskShare.toFixed(2)} / floor ${DUSK_FLOOR.skyDusk} / ${floor.visible ? 'VISIBLE' : 'SWALLOWED'}`,
        width * 0.04,
        height * 0.94,
      )
    },
    [variant, preview, compareLegacy],
  )

  useEffect(() => {
    if (reduced) draw(0)
    return () => cancelAnimationFrame(raf.current)
  }, [reduced, draw, runKey])

  const onProgress = useCallback(
    (p: number) => {
      raf.current = requestAnimationFrame(() => {
        setProgress(p)
        draw(p)
      })
    },
    [draw],
  )

  const valueText = (p: number) => {
    if (variant === 'daylight-sections') {
      const r = sectionReadout(p)
      return `Section ${r.band + 1} of 5, sun elevation ${r.elevation.toFixed(0)} degrees`
    }
    if (variant === 'tower-shadow') {
      return `Daylight ${Math.round(p * 100)} percent, tower yaw ${towerYaw(p).toFixed(1)} degrees`
    }
    return `Daylight ${Math.round(p * 100)} percent, dusk sky ${(skyWeights(0.5 + 0.5 * p).dusk * 100).toFixed(0)} percent`
  }

  return (
    <DaylightBar
      preview={preview}
      budgetMs={budgetMs}
      runKey={runKey}
      step={variant === 'daylight-sections' ? 0.2 : 0.05}
      valueText={valueText}
      onProgress={onProgress}
    >
      <canvas ref={canvas} aria-hidden="true" className="h-full w-full" />
      {variant === 'dusk-visibility' && !preview && !reduced ? (
        <button
          type="button"
          onClick={() => setCompareLegacy((v) => !v)}
          className="absolute bottom-2 right-2 border border-indigo-300 px-2 py-1 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-indigo-300"
        >
          {compareLegacy ? 'New floor' : 'Old endpoint'}
        </button>
      ) : null}
      {!preview ? (
        <p className="pointer-events-none absolute bottom-2 left-3 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-ink-300">
          P {progress.toFixed(2)}
        </p>
      ) : null}
    </DaylightBar>
  )
}

export function DaylightSections(props: DemoProps) {
  return <DaylightDemo {...props} variant="daylight-sections" />
}

export function TowerShadow(props: DemoProps) {
  return <DaylightDemo {...props} variant="tower-shadow" />
}

export function DuskVisibility(props: DemoProps) {
  return <DaylightDemo {...props} variant="dusk-visibility" />
}
