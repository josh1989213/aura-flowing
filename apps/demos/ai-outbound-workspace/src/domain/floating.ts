import { MAX_ZOOM, MIN_ZOOM } from './camera'

export type Size = { w: number; h: number }

/** Clamp a floating surface's top-left corner inside the canvas with margin. */
export function clampFloatingPosition(pos: { x: number; y: number }, size: Size, canvas: Size, margin = 8): { x: number; y: number } {
  const minX = margin
  const minY = margin
  const maxX = Math.max(minX, canvas.w - size.w - margin)
  const maxY = Math.max(minY, canvas.h - size.h - margin)
  return {
    x: Math.max(minX, Math.min(maxX, pos.x)),
    y: Math.max(minY, Math.min(maxY, pos.y)),
  }
}

/** Map zoom slider position (0..100) to camera zoom (MIN_ZOOM..MAX_ZOOM). */
export function zoomFromSlider(value: number): number {
  const t = Math.max(0, Math.min(100, value)) / 100
  return MIN_ZOOM * (MAX_ZOOM / MIN_ZOOM) ** t
}

/** Inverse of zoomFromSlider, rounded to an integer slider step. */
export function sliderFromZoom(zoom: number): number {
  const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom))
  return Math.round((Math.log(z / MIN_ZOOM) / Math.log(MAX_ZOOM / MIN_ZOOM)) * 100)
}
