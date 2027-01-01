import type { Camera, Point } from './camera'
import type { WorkflowEdge, WorkflowNode } from './types'

export type PortSide = 'left' | 'right' | 'top' | 'bottom'
export type PortPoint = { side: PortSide; pos: Point }
export type WirePath = { from: PortPoint; to: PortPoint; d: string; points: Point[] }

const PORT_MARGIN = 10
const ELBOW_GAP = 44

/** Project a world point to viewport pixel coordinates (shared by all layers). */
export function project(p: Point, cam: Camera, viewW: number, viewH: number): Point {
  return {
    x: (p.x + cam.panX) * cam.zoom + viewW / 2,
    y: (p.y + cam.panY) * cam.zoom + viewH / 2,
  }
}

/** Choose port sides from the dominant axis between two node centers. */
export function portSides(from: WorkflowNode, to: WorkflowNode, feedback = false): {
  out: PortSide
  in: PortSide
} {
  if (feedback) return { out: 'left', in: 'bottom' }
  const dx = to.x + to.w / 2 - (from.x + from.w / 2)
  const dy = to.y + to.h / 2 - (from.y + from.h / 2)
  if (Math.abs(dy) > Math.abs(dx) * 0.85) {
    return dy >= 0 ? { out: 'bottom', in: 'top' } : { out: 'top', in: 'bottom' }
  }
  return dx >= 0 ? { out: 'right', in: 'left' } : { out: 'left', in: 'right' }
}

export function portPoint(node: WorkflowNode, side: PortSide): PortPoint {
  switch (side) {
    case 'left':
      return { side, pos: { x: node.x - PORT_MARGIN, y: node.y + node.h / 2 } }
    case 'right':
      return { side, pos: { x: node.x + node.w + PORT_MARGIN, y: node.y + node.h / 2 } }
    case 'top':
      return { side, pos: { x: node.x + node.w / 2, y: node.y - PORT_MARGIN } }
    case 'bottom':
      return { side, pos: { x: node.x + node.w / 2, y: node.y + node.h + PORT_MARGIN } }
  }
}

function toSvgPath(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
}

/** Build a right-angle elbow wire connecting two node port points. */
export function buildWire(
  from: WorkflowNode,
  to: WorkflowNode,
  edge: WorkflowEdge,
  cam?: Camera,
  viewW = 0,
  viewH = 0
): WirePath {
  const { out, in: inSide } = portSides(from, to, edge.feedback)
  const a = portPoint(from, out)
  const b = portPoint(to, inSide)
  let points: Point[]

  if (out === 'right' || out === 'left') {
    const dir = out === 'right' ? 1 : -1
    const midX = (a.pos.x + b.pos.x) / 2
    const x1 = a.pos.x + dir * ELBOW_GAP
    const x2 = b.pos.x - (inSide === 'left' ? 1 : -1) * ELBOW_GAP
    if (Math.abs(a.pos.y - b.pos.y) < 4) {
      points = [a.pos, b.pos]
    } else if (x1 * dir <= x2 * dir) {
      points = [a.pos, { x: midX, y: a.pos.y }, { x: midX, y: b.pos.y }, b.pos]
    } else {
      points = [a.pos, { x: x1, y: a.pos.y }, { x: x1, y: b.pos.y }, b.pos]
    }
  } else {
    const dir = out === 'bottom' ? 1 : -1
    const y1 = a.pos.y + dir * ELBOW_GAP
    if (Math.abs(a.pos.x - b.pos.x) < 4) {
      points = [a.pos, b.pos]
    } else {
      points = [a.pos, { x: a.pos.x, y: y1 }, { x: b.pos.x, y: y1 }, { x: b.pos.x, y: b.pos.y }, b.pos]
    }
  }

  // Remove duplicate consecutive points for clean elbow rendering.
  const clean = points.filter((p, i) => i === 0 || Math.abs(p.x - points[i - 1].x) > 0.5 || Math.abs(p.y - points[i - 1].y) > 0.5)
  const projected = cam ? clean.map((p) => project(p, cam, viewW, viewH)) : clean
  return { from: a, to: b, d: toSvgPath(projected), points: projected }
}
