import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { toViewportPoint, type Point } from '../domain/camera'
import { clampFloatingPosition, type Size } from '../domain/floating'

type Props = {
  canvasRef: RefObject<HTMLElement | null>
  initial: Point
  size: Size
  className?: string
  handleSelector?: string
  ariaLabel: string
  children: ReactNode
}

/** Floating surface draggable inside its canvas viewport, clamped with margin. */
export function DraggableSurface({
  canvasRef,
  initial,
  size,
  className = '',
  handleSelector = '.zoom-drag-handle',
  ariaLabel,
  children,
}: Props) {
  const [pos, setPos] = useState<Point>(initial)
  const [dragging, setDragging] = useState(false)
  const elRef = useRef<HTMLDivElement | null>(null)
  const posRef = useRef(pos)
  posRef.current = pos

  const clampToCanvas = useCallback(
    (p: Point): Point => {
      const canvas = canvasRef.current
      const cSize = canvas ? { w: canvas.clientWidth, h: canvas.clientHeight } : { w: 1024, h: 700 }
      return clampFloatingPosition(p, size, cSize, 8)
    },
    [canvasRef, size.w, size.h]
  )

  // Re-clamp on canvas resize so the surface never drifts outside.
  useEffect(() => {
    setPos((p) => clampToCanvas(p))
  }, [clampToCanvas])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    if (handleSelector && !target.closest(handleSelector)) return
    const canvas = canvasRef.current
    if (!canvas) return
    e.stopPropagation()
    e.preventDefault()
    const canvasRect = canvas.getBoundingClientRect()
    const elRect = elRef.current?.getBoundingClientRect()
    const startPointer = toViewportPoint({ x: e.clientX, y: e.clientY }, canvasRect)
    const startPos = elRect
      ? toViewportPoint({ x: elRect.left, y: elRect.top }, canvasRect)
      : posRef.current
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)

    const onMoveEvt = (ev: PointerEvent) => {
      const pt = toViewportPoint({ x: ev.clientX, y: ev.clientY }, canvasRect)
      const next = clampToCanvas({ x: startPos.x + pt.x - startPointer.x, y: startPos.y + pt.y - startPointer.y })
      posRef.current = next
      setPos(next)
    }
    const onUp = () => {
      setDragging(false)
      window.removeEventListener('pointermove', onMoveEvt)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    window.addEventListener('pointermove', onMoveEvt)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 12
    const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
    const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0
    if (!dx && !dy) return
    e.stopPropagation()
    e.preventDefault()
    setPos((p) => clampToCanvas({ x: p.x + dx, y: p.y + dy }))
  }

  return (
    <div
      ref={elRef}
      className={`${className}${dragging ? ' dragging' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      tabIndex={0}
      role="group"
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  )
}
