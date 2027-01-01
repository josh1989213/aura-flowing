// src/components/CupAffordance.tsx
// 360° 搖桿：底盤＋搖桿頭（≥44px 熱區），拖曳向量夾制 [-1,1]、放開彈簧回中、tap 喚香。
// 僅搖桿 120px 區 touch-action:none（區內拖曳不捲頁、區外仍可捲動）。
// 首次 pointerdown 才請求 DeviceOrientation 權限（iOS），授權後傾斜向量疊加搖桿向量。

import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import type { CupSceneHandle } from '../scene/CoffeeCupScene'
import { CUP_TILT_LIMIT_DEG, orientationToVec2, yawInputForStick, type OrientationBaseline, type Vec2 } from '../scene/cupPhysics'

export type CupAffordanceProps = {
  hint: string
  handleRef: React.MutableRefObject<CupSceneHandle | null>
  onDragVec2?: (vec: Vec2) => void
  onDragEnd?: () => void
  onTap?: () => void
}

const JOYSTICK_RADIUS_PX = 44
const DRAG_SCALE = 0.04 // px → deg（與舊版水平手感一致）
const TAP_THRESHOLD_PX = 6

function clampVec2(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y)
  if (len <= 1) return v
  return { x: v.x / len, y: v.y / len }
}

function vec2ToDeg(v: Vec2): Vec2 {
  return { x: v.x * CUP_TILT_LIMIT_DEG, y: v.y * CUP_TILT_LIMIT_DEG }
}

export function CupAffordance({
  hint,
  handleRef,
  onDragVec2,
  onDragEnd,
  onTap,
}: CupAffordanceProps) {
  const [hasInteracted, setHasInteracted] = useState(false)
  const [hasPlayedInvite, setHasPlayedInvite] = useState(false)
  const [stick, setStick] = useState<Vec2>({ x: 0, y: 0 })
  const pulseRefs = useRef<(HTMLSpanElement | null)[]>([null, null])
  const dragState = useRef<{ active: boolean; startX: number; startY: number; stick: Vec2 }>({
    active: false,
    startX: 0,
    startY: 0,
    stick: { x: 0, y: 0 },
  })
  const orientationRef = useRef<Vec2>({ x: 0, y: 0 })
  const orientationRequestedRef = useRef(false)
  const orientationListenerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(null)
  const baselineRef = useRef<OrientationBaseline | null>(null)
  const springRef = useRef(0)
  // 第十三輪：搖桿左右推邊停留判定（以原始 stick，不含 orientation 疊加）
  const yawEdgeRef = useRef<{ dir: -1 | 1; since: number } | null>(null)
  const yawSentRef = useRef<-1 | 0 | 1>(0)
  const yawTimerRef = useRef(0)

  const stopYaw = useCallback(() => {
    if (yawTimerRef.current) window.clearInterval(yawTimerRef.current)
    yawTimerRef.current = 0
    yawEdgeRef.current = null
    if (yawSentRef.current !== 0) {
      yawSentRef.current = 0
      handleRef.current?.setYawInput?.(0)
    }
  }, [handleRef])

  const trackYawEdge = useCallback(
    (stickVec: Vec2) => {
      if (reducedMotionRef.current) {
        stopYaw()
        return
      }
      // 以極大 heldMs 取「邊緣＋主導」候選方向（時間門檻在 watcher 再判）
      const cand = yawInputForStick(stickVec, Number.MAX_SAFE_INTEGER)
      if (cand === 0) {
        stopYaw()
        return
      }
      const edge = yawEdgeRef.current
      if (!edge || edge.dir !== cand) {
        yawEdgeRef.current = { dir: cand, since: performance.now() }
        if (yawSentRef.current !== 0 && yawSentRef.current !== cand) {
          yawSentRef.current = 0
          handleRef.current?.setYawInput?.(0)
        }
        if (yawTimerRef.current) window.clearInterval(yawTimerRef.current)
        yawTimerRef.current = window.setInterval(() => {
          const e = yawEdgeRef.current
          if (!e || !dragState.current.active) return
          const dir = yawInputForStick(dragState.current.stick, performance.now() - e.since)
          if (dir !== 0 && yawSentRef.current !== dir) {
            yawSentRef.current = dir
            handleRef.current?.setYawInput?.(dir)
          }
        }, 80)
      }
    },
    [handleRef, stopYaw],
  )
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const emit = useCallback(
    (stickVec: Vec2, orientationVec: Vec2) => {
      const combined = clampVec2({ x: stickVec.x + orientationVec.x, y: stickVec.y + orientationVec.y })
      const deg = vec2ToDeg(combined)
      handleRef.current?.setDragVec2?.(deg)
      onDragVec2?.(deg)
      setStick(combined)
    },
    [handleRef, onDragVec2],
  )

  const cancelSpring = useCallback(() => {
    if (springRef.current) cancelAnimationFrame(springRef.current)
    springRef.current = 0
  }, [])

  const startOrientation = useCallback(() => {
    if (orientationRequestedRef.current || reducedMotionRef.current) return
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return
    orientationRequestedRef.current = true
    const attach = () => {
      if (orientationListenerRef.current) return
      const listener = (e: DeviceOrientationEvent) => {
        if (e.beta === null || e.gamma === null) return
        if (!baselineRef.current) baselineRef.current = { beta: e.beta, gamma: e.gamma }
        const vec = orientationToVec2(e.beta, e.gamma, baselineRef.current)
        orientationRef.current = vec
        emit(dragState.current.stick, vec)
      }
      orientationListenerRef.current = listener
      window.addEventListener('deviceorientation', listener, { passive: true })
    }
    const doe = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>
    }
    if (typeof doe.requestPermission === 'function') {
      doe.requestPermission()
        .then((res) => { if (res === 'granted') attach() })
        .catch(() => { /* silent fallback */ })
    } else {
      attach()
    }
  }, [emit])

  useEffect(() => () => {
    cancelSpring()
    stopYaw()
    if (orientationListenerRef.current) {
      window.removeEventListener('deviceorientation', orientationListenerRef.current)
      orientationListenerRef.current = null
    }
  }, [cancelSpring, stopYaw])

  // 首次進場：2×600ms 向外擴散，間隔 200ms，播完停、點過永不復播
  useEffect(() => {
    if (hasInteracted || hasPlayedInvite) return
    setHasPlayedInvite(true)
    const nodes = pulseRefs.current.filter((n): n is HTMLSpanElement => n !== null)
    const tl = gsap.timeline()
    nodes.forEach((node, i) => {
      tl.fromTo(
        node,
        { scale: 0.85, opacity: 0.6 },
        { scale: 1.35, opacity: 0, duration: 0.6, ease: 'power2.out' },
        i * 0.8,
      )
    })
    return () => {
      tl.kill()
    }
  }, [hasInteracted, hasPlayedInvite])

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    cancelSpring()
    dragState.current = { active: true, startX: e.clientX, startY: e.clientY, stick: { x: 0, y: 0 } }
    e.currentTarget.setPointerCapture(e.pointerId)
    startOrientation()
  }, [cancelSpring, startOrientation])

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = dragState.current
      if (!d.active) return
      const dx = e.clientX - d.startX
      const dy = e.clientY - d.startY
      const vec = clampVec2({ x: (dx * DRAG_SCALE) / CUP_TILT_LIMIT_DEG, y: (dy * DRAG_SCALE) / CUP_TILT_LIMIT_DEG })
      d.stick = vec
      emit(vec, orientationRef.current)
      trackYawEdge(vec)
    },
    [emit, trackYawEdge],
  )

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = dragState.current
      if (!d.active) return
      d.active = false
      stopYaw()
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
      const dx = e.clientX - d.startX
      const dy = e.clientY - d.startY
      const dist = Math.hypot(dx, dy)
      if (dist > TAP_THRESHOLD_PX) {
        let current = d.stick
        const step = () => {
          current = { x: current.x * 0.82, y: current.y * 0.82 }
          d.stick = current
          emit(current, orientationRef.current)
          if (Math.hypot(current.x, current.y) > 0.02) {
            springRef.current = requestAnimationFrame(step)
          } else {
            d.stick = { x: 0, y: 0 }
            emit({ x: 0, y: 0 }, orientationRef.current)
            onDragEnd?.()
          }
        }
        springRef.current = requestAnimationFrame(step)
      } else {
        handleRef.current?.tap()
        onTap?.()
      }
      setHasInteracted(true)
    },
    [emit, handleRef, onDragEnd, onTap, stopYaw],
  )

  return (
    <button
      type="button"
      className="cup-affordance"
      aria-label={hint}
      data-cup-affordance="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <span className="cup-affordance__ring" aria-hidden="true" />
      <span
        className="cup-affordance__stick"
        aria-hidden="true"
        style={{
          transform: `translate(calc(-50% + ${stick.x * JOYSTICK_RADIUS_PX}px), calc(-50% + ${stick.y * JOYSTICK_RADIUS_PX}px))`,
        }}
      />
      <span className="cup-affordance__pulse" ref={(el) => { pulseRefs.current[0] = el }} aria-hidden="true" />
      <span className="cup-affordance__pulse" ref={(el) => { pulseRefs.current[1] = el }} aria-hidden="true" />
      <span className="cup-affordance__label">{hint}</span>
    </button>
  )
}
