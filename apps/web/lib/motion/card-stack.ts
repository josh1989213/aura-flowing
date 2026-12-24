/**
 * 3D card stack scroll math (specs/015-inspiration-card-stack-3d).
 *
 * Kept free of GSAP and the DOM so the segment split and the stack positions
 * can be unit-tested: the animation itself is verified visually (AGENTS.md
 * 7.3), but the arithmetic that drives it is not.
 */

/** Resting-stack geometry, mirrored by the demo component. */
export const CARD_STACK = {
  /** Each deeper card sits this many px lower. */
  yOffset: 12,
  /** Each deeper card is this much smaller. */
  scaleDecay: 0.03,
} as const

export type Segment = {
  /** Index of the card currently flying out. */
  activeCardIndex: number
  /** 0..1 progress inside that card's segment. */
  segmentProgress: number
  /** Length of one segment (1 / (count - 1)). */
  segmentSize: number
}

/**
 * Maps the ScrollTrigger progress (0..1) onto a card index and a relative
 * progress. With five cards there are four segments of 0.25 each.
 *
 * Progress 1 is clamped to the last segment at t=1 rather than the (index 4)
 * segment that `floor(1 / 0.25)` would produce, because there is no fifth
 * card to fly out.
 */
export function getSegment(progress: number, count: number): Segment {
  const totalSegments = Math.max(count - 1, 1)
  const segmentSize = 1 / totalSegments
  const p = Math.min(Math.max(progress, 0), 1)
  const activeCardIndex = Math.min(Math.floor(p / segmentSize), totalSegments - 1)
  const segmentProgress = Math.min(
    Math.max((p - activeCardIndex * segmentSize) / segmentSize, 0),
    1,
  )
  return { activeCardIndex, segmentProgress, segmentSize }
}

/** Position of a card resting at `depth` (0 = top of the stack). */
export function stackTransform(depth: number): { y: number; scale: number } {
  return {
    y: depth * CARD_STACK.yOffset,
    scale: 1 - depth * CARD_STACK.scaleDecay,
  }
}

/**
 * Position of a waiting card as it moves up one slot.
 *
 * `depth` is its distance from the active card before the move (1, 2, 3...),
 * `t` the eased progress. At t=1 the card at depth 1 lands exactly on the
 * resting slot 0, so the segment boundary has no jump.
 */
export function waitingTransform(depth: number, t: number): { y: number; scale: number } {
  const d = depth - backOut(t)
  return {
    y: d * CARD_STACK.yOffset,
    scale: 1 - d * CARD_STACK.scaleDecay,
  }
}

/** Standard back-out ease (overshoots past 1, then settles). */
export function backOut(t: number, overshoot = 1.70158): number {
  const c3 = overshoot + 1
  const u = t - 1
  return 1 + c3 * u * u * u + overshoot * u * u
}

/** Linear interpolation; callers pass an already-eased t. */
export function interpolate(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

/** Maximum progress reached by the wall preview (1.8 of 4 segments). */
export const PREVIEW_MAX_PROGRESS = 0.45

/**
 * Pointer y (px, relative to the vertical scroll track) as a 0..1 progress.
 *
 * The article stage uses a vertical browser-style scrollbar: the top is the
 * resting stack, the bottom is the last card gone. A zero height returns 0
 * instead of dividing by zero before layout.
 */
export function progressFromVertical(y: number, height: number): number {
  if (height <= 0) return 0
  return Math.min(Math.max(y / height, 0), 1)
}

/**
 * Steady preview progress over `budgetMs` (0 → PREVIEW_MAX_PROGRESS).
 *
 * The wall peels roughly the first two cards at a constant rate, then holds
 * the last frame until the reader hovers again. A zero budget returns 0.
 */
export function previewProgress(elapsed: number, budgetMs: number): number {
  if (budgetMs <= 0) return 0
  return Math.min(Math.max(elapsed / budgetMs, 0), 1) * PREVIEW_MAX_PROGRESS
}

/**
 * One card forward or back, clamped to 0..1.
 *
 * `count` is the number of cards, so the step is one segment (1 / (count - 1)).
 * Used by keyboard stepping on the stage.
 */
export function advanceProgress(progress: number, count: number, direction: 1 | -1): number {
  const step = 1 / Math.max(count - 1, 1)
  return Math.min(Math.max(progress + direction * step, 0), 1)
}
