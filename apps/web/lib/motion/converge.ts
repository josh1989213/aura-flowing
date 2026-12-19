/**
 * CTA seal convergence (design-system/pages/home.md section 06).
 *
 * The ink shader lives in a fixed viewport canvas, so it cannot read the DOM.
 * These pure functions translate a DOM rect into the shader's coordinate
 * space and map the CTA's scroll position onto a 0..1 convergence amount.
 * Kept free of three.js / DOM so they are unit-testable.
 */

export type Rect = { left: number; top: number; width: number; height: number }

export type SealShaderAnchor = {
  /** Centre in the shader's q space (x is already shifted by the right bias). */
  x: number
  y: number
  /** Half-size of the seal in q units. */
  size: number
}

/** The shader's normalized field: q = (uv - 0.5) * (Q_X, Q_Y), then x -= Q_BIAS. */
export const Q_X = 2.2
export const Q_Y = 1.4
export const Q_BIAS = 0.45

/**
 * The gathered ink is wider than the stamp: the blot should read as the
 * vermilion that squeezed out from under the seal, so its radius overshoots
 * the stamp's half-size.
 */
export const SEAL_SPILL = 1.7

/**
 * 0 while the seal sits at the bottom edge of the viewport, 1 once its centre
 * has risen past 60% of the viewport height. It stays 1 above that, so the
 * gathered ink holds on the stamp instead of drifting away with the scroll.
 * Smoothstep in between so the ink accelerates away from the edges.
 */
export function convergeProgress(rectTop: number, viewport: number): number {
  if (viewport <= 0) return 0
  const start = viewport * 1.0
  const end = viewport * 0.6
  const x = Math.min(Math.max((start - rectTop) / (start - end), 0), 1)
  return x * x * (3 - 2 * x)
}

/**
 * Maps the seal's viewport rect into the shader's q space. `rect` is a DOMRect
 * (or anything with the same four fields), `vw` / `vh` the viewport size.
 */
export function sealAnchorToShader(rect: Rect, vw: number, vh: number): SealShaderAnchor {
  if (vw <= 0 || vh <= 0) return { x: 0, y: 0, size: 0 }
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  return {
    x: (cx / vw - 0.5) * Q_X - Q_BIAS,
    // Canvas y grows downward, uv.y grows upward, so flip before centring.
    y: (1 - cy / vh - 0.5) * Q_Y,
    size: (rect.height / vh) * Q_Y * 0.5 * SEAL_SPILL,
  }
}
