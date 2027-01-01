import type { PointerEvent as ReactPointerEvent } from 'react'
import { constrainDrag, screenToWorld, toViewportPoint, type Camera, type Point } from '../domain/camera'
import { portPoint, portSides, project } from '../domain/ports'
import { INITIAL_EDGES, type WorkflowNode } from '../domain/types'

type Props = {
  node: WorkflowNode
  camera: Camera
  viewW: number
  viewH: number
  stepIndex: number
  active: boolean
  gateActive: boolean
  selected: boolean
  reducedMotion: boolean
  onSelect: (id: WorkflowNode['id']) => void
  onMove: (id: WorkflowNode['id'], center: Point) => void
  onDragState: (dragging: boolean) => void
}

export function NodeCard({
  node,
  camera,
  viewW,
  viewH,
  stepIndex,
  active,
  gateActive,
  selected,
  reducedMotion,
  onSelect,
  onMove,
  onDragState,
}: Props) {
  const p = project({ x: node.x, y: node.y }, camera, viewW, viewH)
  const x = p.x
  const y = p.y
  const w = node.w * camera.zoom
  const h = node.h * camera.zoom

  const inEdge = INITIAL_EDGES.find((e) => e.to === node.id)
  const outEdge = INITIAL_EDGES.find((e) => e.from === node.id)
  const inSide = inEdge ? portSides(node, node, inEdge.feedback).in : 'left'
  const outSide = outEdge ? portSides(node, node, outEdge.feedback).out : 'right'
  const inPos = project(portPoint(node, inSide).pos, camera, viewW, viewH)
  const outPos = project(portPoint(node, outSide).pos, camera, viewW, viewH)

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    onSelect(node.id)
    if (reducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const start = screenToWorld(toViewportPoint({ x: e.clientX, y: e.clientY }, rect), camera, viewW, viewH)
    const origin = { x: node.x + node.w / 2, y: node.y + node.h / 2 }
    const offset = { x: origin.x - start.x, y: origin.y - start.y }
    onDragState(true)
    e.currentTarget.setPointerCapture(e.pointerId)

    const onMoveEvt = (ev: PointerEvent) => {
      const pt = toViewportPoint({ x: ev.clientX, y: ev.clientY }, rect)
      const world = screenToWorld(pt, camera, viewW, viewH)
      const center = constrainDrag({ x: world.x + offset.x, y: world.y + offset.y }, node.w / 2, node.h / 2, camera, viewW, viewH)
      onMove(node.id, center)
    }
    const onUp = () => {
      onDragState(false)
      window.removeEventListener('pointermove', onMoveEvt)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    window.addEventListener('pointermove', onMoveEvt)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  return (
    <div
      className={`node-card${active ? ' active' : ''}${gateActive ? ' gate-active' : ''}${selected ? ' selected' : ''}`}
      style={{ left: x, top: y, width: w, height: h }}
      tabIndex={0}
      role="button"
      aria-label={`${node.code} ${node.title}`}
      onPointerDown={onPointerDown}
      onFocus={() => onSelect(node.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(node.id)
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          const step = 24
          const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
          const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0
          const center = constrainDrag(
            { x: node.x + node.w / 2 + dx, y: node.y + node.h / 2 + dy },
            node.w / 2,
            node.h / 2,
            camera,
            viewW,
            viewH
          )
          onMove(node.id, center)
        }
      }}
    >
      <div className="node-code">{node.code}</div>
      <div className="node-title">{node.title}</div>
      <div className="node-subtitle">{node.subtitle}</div>
      <div className="node-step-index">{stepIndex > 0 ? String(stepIndex).padStart(2, '0') : '—'}</div>
      <span className="node-port node-port-in" style={{ left: inPos.x - x - 3.5, top: inPos.y - y - 3.5 }} />
      <span className="node-port node-port-out" style={{ left: outPos.x - x - 3.5, top: outPos.y - y - 3.5 }} />
    </div>
  )
}
