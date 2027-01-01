import type { WorkflowNode } from './types'

export const MIN_ZOOM = 0.55
export const MAX_ZOOM = 2

export type AvailableRect = {
  left: number
  right: number
  top: number
  bottom: number
}

export type Camera = {
  panX: number
  panY: number
  zoom: number
}

export type Point = { x: number; y: number }
export type WorldBounds = { left: number; right: number; top: number; bottom: number }
const DRAG_MARGIN = 80

export function clampCamera(cam: Camera): Camera {
  return {
    ...cam,
    zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.zoom)),
  }
}

export function centerOfAvailableRect(rect: AvailableRect): { x: number; y: number } {
  return {
    x: (rect.left + rect.right) / 2,
    y: (rect.top + rect.bottom) / 2,
  }
}

/**
 * Pure camera math: align the node center with the center of the visible canvas
 * rectangle (after excluding toolbar, Inspector and terminal overlays).
 *
 * Canvas transform is:
 *   translate(viewportCenterX, viewportCenterY) scale(zoom)
 *   translate(panX, panY)
 * so a node center (nx, ny) lands at:
 *   viewportCenter + (nx + panX, ny + panY) * zoom
 *
 * To center it in the available rect (whose center is `target` relative to
 * viewport center), we need:
 *   (nx + panX) * zoom = target.x - viewportCenter.x
 * i.e. panX = (target.x - viewportCenter.x) / zoom - nx
 */
export function cameraForNode(
  node: Pick<WorkflowNode, 'x' | 'y' | 'w' | 'h'>,
  rect: AvailableRect,
  zoom: number,
  viewport: { width: number; height: number },
): Camera {
  const viewportCenter = { x: viewport.width / 2, y: viewport.height / 2 }
  const target = centerOfAvailableRect(rect)
  const nodeCenter = { x: node.x + node.w / 2, y: node.y + node.h / 2 }
  return clampCamera({
    panX: (target.x - viewportCenter.x) / zoom - nodeCenter.x,
    panY: (target.y - viewportCenter.y) / zoom - nodeCenter.y,
    zoom,
  })
}

export function worldToScreen(
  world: Point,
  cam: Camera,
  viewW: number,
  viewH: number,
): Point {
  return {
    x: (world.x + cam.panX) * cam.zoom + viewW / 2,
    y: (world.y + cam.panY) * cam.zoom + viewH / 2,
  }
}

export function screenToWorld(
  screen: Point,
  cam: Camera,
  viewW: number,
  viewH: number,
): Point {
  return {
    x: (screen.x - viewW / 2) / cam.zoom - cam.panX,
    y: (screen.y - viewH / 2) / cam.zoom - cam.panY,
  }
}

export function toViewportPoint(client: Point, rect: { left: number; top: number }): Point {
  return { x: client.x - rect.left, y: client.y - rect.top }
}

export function panCamera(cam: Camera, dx: number, dy: number): Camera {
  return clampCamera({ ...cam, panX: cam.panX + dx / cam.zoom, panY: cam.panY + dy / cam.zoom })
}

export function zoomCamera(
  cam: Camera,
  factor: number,
  anchorX: number,
  anchorY: number,
  viewW: number,
  viewH: number,
): Camera {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.zoom * factor))
  const world = screenToWorld({ x: anchorX, y: anchorY }, cam, viewW, viewH)
  return clampCamera({
    panX: (anchorX - viewW / 2) / zoom - world.x,
    panY: (anchorY - viewH / 2) / zoom - world.y,
    zoom,
  })
}

export function visibleWorldBounds(cam: Camera, viewW: number, viewH: number): WorldBounds {
  const topLeft = screenToWorld({ x: 0, y: 0 }, cam, viewW, viewH)
  const bottomRight = screenToWorld({ x: viewW, y: viewH }, cam, viewW, viewH)
  return { left: topLeft.x, right: bottomRight.x, top: topLeft.y, bottom: bottomRight.y }
}

/** Keep a dragged node's center near the visible world area with an 80px margin. */
export function constrainDrag(
  center: Point,
  halfW: number,
  halfH: number,
  cam: Camera,
  viewW: number,
  viewH: number,
): Point {
  const b = visibleWorldBounds(cam, viewW, viewH)
  return {
    x: Math.min(b.right + DRAG_MARGIN - halfW, Math.max(b.left - DRAG_MARGIN + halfW, center.x)),
    y: Math.min(b.bottom + DRAG_MARGIN - halfH, Math.max(b.top - DRAG_MARGIN + halfH, center.y)),
  }
}
