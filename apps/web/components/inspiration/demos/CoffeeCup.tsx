'use client'

/**
 * Joystick Cup Slosh — a 2D Canvas reduction of the coffee-roastery cup.
 *
 * The stage shows the cup silhouette, a tilted elliptical crema surface, the
 * sloshing latte ring and a 360-degree joystick. Dragging the stick tilts the
 * cup; holding it at the left/right edge for 350ms turns the cup quickly and
 * releasing returns it to front. The wall preview runs a deterministic 3s
 * sweep with no pointer input. Under reduced motion it draws one static
 * resting frame and never starts a timer.
 */

import { useCallback, useEffect, useRef } from 'react'

import {
  CUP_TILT_LIMIT_DEG,
  YAW_HOLD_MS,
  clampVec2,
  initialCupState,
  liquidSurfaceAt,
  previewCupState,
  stickFromPointer,
  stepCup,
  type CupState,
  type Vec2,
} from '@/lib/motion/coffee-cup'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import type { DemoProps } from '../demo-types'

const PREVIEW_BUDGET_MS = 3000
const TAP_THRESHOLD_PX = 6
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/** Read a CSS custom property from :root once per frame (canvas cannot use var()). */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

function drawCup(
  canvas: HTMLCanvasElement,
  state: CupState,
  stick: Vec2,
  t: number,
  preview: boolean,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, preview ? 1.5 : 2)
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (width === 0 || height === 0) return
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const sumi800 = token('--sumi-800')
  const sumi900 = token('--sumi-900')
  const indigo300 = token('--indigo-300')
  const indigo800 = token('--indigo-800')
  const paper = token('--paper')
  const ink300 = token('--ink-300')

  ctx.fillStyle = sumi900
  ctx.fillRect(0, 0, width, height)

  // One cup-local coordinate system shared by the handle, body, rim, liquid
  // and markings, so no element can drift off its anchor when tilted or turned.
  const cx = width * 0.5
  const cy = height * 0.5
  const topRx = Math.min(width * 0.24, height * 0.21)
  const botRx = topRx * 0.72
  const cupH = Math.min(height * 0.46, topRx * 2.2)
  const topY = cy - cupH * 0.5
  const botY = cy + cupH * 0.5
  const rimRy = topRx * 0.24
  const tiltRad = (state.tilt.x * Math.PI) / 180
  const yawRad = (state.yawDeg * Math.PI) / 180
  const sinYaw = Math.sin(yawRad)
  const cosYaw = Math.cos(yawRad)
  const handleSide = cosYaw >= 0 ? 1 : -1
  const handleReach = 0.35 + 0.55 * Math.abs(cosYaw)
  const handleAlpha = 0.45 + 0.55 * Math.abs(cosYaw)
  const slosh = clamp(state.slosh.s, -0.3, 0.3)

  // Cup wall radius at a given local y, matching the outer silhouette below.
  const wallRx = (y: number) => {
    const p = clamp((y - topY) / cupH, 0, 1)
    return topRx + (botRx - topRx) * (p * p * (3 - 2 * p))
  }

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(tiltRad)
  ctx.translate(0, -cy)

  // Handle: both endpoints are anchored directly on the cup wall at their
  // heights; yaw scales its projection without ever detaching it.
  ctx.save()
  ctx.globalAlpha = handleAlpha
  ctx.strokeStyle = paper
  ctx.lineWidth = Math.max(3, topRx * (0.055 + 0.03 * Math.abs(cosYaw)))
  const hTopY = topY + cupH * 0.2
  const hBotY = topY + cupH * 0.66
  const hTopX = handleSide * wallRx(hTopY) * 0.96
  const hBotX = handleSide * wallRx(hBotY) * 0.96
  const bulge = handleSide * (topRx * (0.28 + handleReach))
  ctx.beginPath()
  ctx.moveTo(hTopX, hTopY)
  ctx.bezierCurveTo(bulge, hTopY - cupH * 0.02, bulge * 0.96, hBotY + cupH * 0.04, hBotX, hBotY)
  ctx.stroke()
  ctx.restore()

  // Outer cup silhouette, filled to the rim; the liquid is clipped inside.
  ctx.beginPath()
  ctx.moveTo(-topRx, topY)
  ctx.bezierCurveTo(-topRx * 0.96, topY + cupH * 0.42, -botRx * 1.02, botY - cupH * 0.2, -botRx, botY)
  ctx.quadraticCurveTo(0, botY + rimRy * 0.5, botRx, botY)
  ctx.bezierCurveTo(botRx * 1.02, botY - cupH * 0.2, topRx * 0.96, topY + cupH * 0.42, topRx, topY)
  ctx.closePath()
  ctx.fillStyle = sumi800
  ctx.fill()

  // Clipped interior surface markings (cafe stamp + vertical flutes) that
  // sweep across the belly with yaw.
  ctx.save()
  ctx.clip()
  const frontVisibility = Math.max(0, cosYaw)
  for (const flute of [-0.55, -0.3, 0.3, 0.55]) {
    const fx = flute * topRx * cosYaw + sinYaw * topRx * 0.3
    ctx.globalAlpha = 0.22 * frontVisibility
    ctx.strokeStyle = ink300
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(fx, topY + rimRy)
    ctx.lineTo(fx * 0.85, botY)
    ctx.stroke()
  }
  if (frontVisibility > 0.02) {
    const labelX = sinYaw * topRx * 0.75
    ctx.globalAlpha = frontVisibility * 0.85
    ctx.fillStyle = ink300
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('ESQUERRA DEL RIU', labelX, cy + cupH * 0.16)
    ctx.strokeStyle = paper
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(labelX + topRx * 0.12, topY + rimRy)
    ctx.lineTo(labelX + topRx * 0.09, botY - cupH * 0.04)
    ctx.stroke()
  }
  ctx.restore()

  // Outer cup contour drawn last so the rim and body always read as one piece.
  ctx.strokeStyle = paper
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-topRx, topY)
  ctx.bezierCurveTo(-topRx * 0.96, topY + cupH * 0.42, -botRx * 1.02, botY - cupH * 0.2, -botRx, botY)
  ctx.quadraticCurveTo(0, botY + rimRy * 0.5, botRx, botY)
  ctx.bezierCurveTo(botRx * 1.02, botY - cupH * 0.2, topRx * 0.96, topY + cupH * 0.42, topRx, topY)
  ctx.stroke()

  // Rim ellipse: the single anchor for the liquid surface.
  const surfaceRx = topRx * 0.94
  const surfaceRy = rimRy * 0.86
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, topY, surfaceRx, surfaceRy, 0, 0, Math.PI * 2)
  ctx.clip()

  // Liquid body tilts and piles up against the wall in the slosh direction.
  ctx.save()
  ctx.translate(0, topY)
  ctx.rotate(slosh * 0.9)
  ctx.fillStyle = indigo800
  ctx.beginPath()
  ctx.ellipse(slosh * surfaceRx * 0.35, 0, surfaceRx * 1.15, surfaceRy * 1.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Crema ripples displaced by liquidSurfaceAt(r, phi, slosh, t): the wave
  // shifts toward the wall and stretches asymmetrically instead of staying concentric.
  ctx.save()
  ctx.translate(0, topY)
  // Tilt the whole surface plane so the liquid visibly climbs one wall and
  // drops on the other; the tilt direction follows the slosh sign.
  ctx.rotate(slosh * 3.2)
  for (let ring = 1; ring <= 4; ring++) {
    const r = ring / 4.4
    const waveEast = liquidSurfaceAt(r, 0, state.slosh, t)
    const waveWest = liquidSurfaceAt(r, Math.PI, state.slosh, t)
    const dx = (waveEast - waveWest) * surfaceRx * 0.9
    const dy = (waveEast + waveWest) * surfaceRy * 0.5
    ctx.globalAlpha = 0.9 - ring * 0.16
    ctx.strokeStyle = indigo300
    ctx.lineWidth = ring === 1 ? 1.4 : 1
    ctx.beginPath()
    ctx.ellipse(dx, dy, surfaceRx * r, surfaceRy * r, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  ctx.restore()

  // Rim stroke sits exactly on the liquid boundary, unifying cup and coffee.
  ctx.strokeStyle = paper
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(0, topY, topRx, rimRy, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // 360-degree joystick suspended outside the enlarged cup at lower left.
  const jx = width * (preview ? 0.11 : 0.1)
  const jy = height * 0.9
  const jr = Math.min(width, height) * 0.055
  ctx.strokeStyle = indigo800
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(jx, jy, jr, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(jx - jr, jy)
  ctx.lineTo(jx + jr, jy)
  ctx.moveTo(jx, jy - jr)
  ctx.lineTo(jx, jy + jr)
  ctx.stroke()
  const knobX = jx + stick.x * jr
  const knobY = jy + stick.y * jr
  ctx.strokeStyle = indigo300
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(jx, jy)
  ctx.lineTo(knobX, knobY)
  ctx.stroke()
  ctx.fillStyle = indigo300
  ctx.beginPath()
  ctx.arc(knobX, knobY, 4, 0, Math.PI * 2)
  ctx.fill()

  // Single readout line in the top band, clear of the centered cup.
  ctx.fillStyle = ink300
  ctx.font = '10px monospace'
  ctx.textAlign = 'right'
  ctx.fillText(
    `TILT ${state.tilt.x.toFixed(2)}°  YAW ${state.yawDeg.toFixed(0)}°  SLOSH ${state.slosh.s.toFixed(3)}`,
    width * 0.94,
    height * 0.08,
  )
  ctx.textAlign = 'left'
  if (state.yawInput !== 0) {
    ctx.fillStyle = indigo300
    ctx.fillText(
      `TURN ${state.yawInput > 0 ? 'R' : 'L'} · ${state.yawDeg.toFixed(0)}°`,
      width * 0.04,
      height * 0.08,
    )
  } else {
    ctx.fillText(
      `EDGE HOLD ${YAW_HOLD_MS / 1000}s TO TURN`,
      width * 0.04,
      height * 0.08,
    )
  }
  if (preview) {
    ctx.fillStyle = indigo300
    ctx.textAlign = 'right'
    ctx.fillText(`±${CUP_TILT_LIMIT_DEG}°`, width * 0.94, height * 0.96)
  }
}

export function CoffeeCup({ preview = false, budgetMs = PREVIEW_BUDGET_MS, runKey = 0 }: DemoProps) {
  const reduced = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef<CupState>(initialCupState())
  const drag = useRef<{ active: boolean; startX: number; startY: number; stick: Vec2; since: number }>({
    active: false,
    startX: 0,
    startY: 0,
    stick: { x: 0, y: 0 },
    since: 0,
  })
  const tapTime = useRef<number | null>(null)

  const paint = useCallback(
    (st: CupState, stick: Vec2, t: number) => {
      const el = canvas.current
      if (!el) return
      drawCup(el, st, stick, t, preview)
    },
    [preview],
  )

  useEffect(() => {
    state.current = initialCupState()
    drag.current.active = false
    tapTime.current = null
    if (reduced) {
      paint(state.current, { x: 0, y: 0 }, 0)
      return
    }

    let raf = 0
    const started = performance.now()
    const tick = () => {
      const now = performance.now()
      const elapsed = now - started
      if (preview && elapsed >= budgetMs) {
        paint(previewCupState(budgetMs, budgetMs), { x: 0, y: 0 }, 3)
        return
      }
      const dt = 1 / 60
      const t = elapsed / 1000
      const d = drag.current
      const stick = d.active ? d.stick : null
      if (!d.active) tapTime.current = null
      state.current = stepCup(state.current, dt, t, stick, d.active ? now - d.since : 0, tapTime.current)
      const displayStick = d.active ? d.stick : clampVec2({
        x: state.current.tilt.x / CUP_TILT_LIMIT_DEG,
        y: state.current.tilt.y / CUP_TILT_LIMIT_DEG,
      })
      paint(state.current, displayStick, t)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced, preview, budgetMs, runKey, paint])

  const interactive = !preview && !reduced

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return
    const d = drag.current
    d.active = true
    d.startX = e.clientX
    d.startY = e.clientY
    d.stick = { x: 0, y: 0 }
    d.since = performance.now()
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!interactive || !d.active) return
    d.stick = stickFromPointer(e.clientX - d.startX, e.clientY - d.startY)
  }

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!interactive || !d.active) return
    d.active = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY)
    if (dist <= TAP_THRESHOLD_PX) {
      tapTime.current = performance.now() / 1000 - 0
    }
  }

  return (
    <div
      data-motion={reduced ? undefined : 'current'}
      className="relative h-full w-full bg-sumi-900"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ touchAction: interactive ? 'none' : undefined }}
    >
      <canvas ref={canvas} aria-hidden="true" className="h-full w-full" />
      {interactive ? (
        <p className="sr-only">
          Drag the joystick to sway the coffee cup and slosh the liquid, hold it at the left or right
          edge for 0.35 seconds to turn the cup, or tap to stir the surface. Release to return to
          front.
        </p>
      ) : null}
    </div>
  )
}
