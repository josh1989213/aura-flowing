/**
 * Single-preview arbiter for the inspiration wall
 * (design-system/pages/inspiration.md).
 *
 * Pure state machine, no React and no DOM: the wall's policy is that at most
 * ONE preview exists at a time, and that policy is easiest to trust when it
 * is a reducer with tests instead of scattered effects.
 *
 * The budget numbers are the page spec's, not tunables:
 * - 3s of preview, then it stops until the reader hovers again
 * - 30fps target and a 1.5 pixel-ratio cap for the preview canvas
 */

export const MAX_PREVIEW_MS = 3000
export const PREVIEW_FPS = 30
export const PREVIEW_MAX_DPR = 1.5

export type PreviewState = {
  /** The one card allowed to animate, or null. */
  activeId: string | null
  /** When the current preview started (performance.now), or null. */
  startedAt: number | null
  /** Cards whose budget ran out; they stay still until hovered again. */
  exhausted: ReadonlySet<string>
}

export type PreviewEvent =
  | { type: 'start'; id: string; at: number }
  | { type: 'stop'; id: string; at: number }
  | { type: 'hidden'; at: number }
  | { type: 'outOfView'; id: string; at: number }
  | { type: 'exhausted'; id: string; at: number }

export function createPreviewState(): PreviewState {
  return { activeId: null, startedAt: null, exhausted: new Set() }
}

/**
 * One reducer for every reason a preview can start or stop.
 *
 * Starting a card always evicts the previous one, which is what makes the
 * "hover another card and the first stops" rule hold even if two events land
 * in the same tick. Any stop event also re-arms the card that stopped, so a
 * later hover starts a fresh preview rather than resuming a stale one.
 */
export function reducePreview(state: PreviewState, event: PreviewEvent): PreviewState {
  switch (event.type) {
    case 'start': {
      if (state.activeId === event.id && state.startedAt !== null) return state
      const exhausted = new Set(state.exhausted)
      exhausted.delete(event.id)
      return { activeId: event.id, startedAt: event.at, exhausted }
    }
    case 'stop':
      return state.activeId === event.id
        ? { activeId: null, startedAt: null, exhausted: state.exhausted }
        : state
    case 'hidden':
    case 'outOfView':
      return state.activeId === null
        ? state
        : { activeId: null, startedAt: null, exhausted: state.exhausted }
    case 'exhausted': {
      if (state.activeId !== event.id) return state
      const exhausted = new Set(state.exhausted)
      exhausted.add(event.id)
      return { activeId: null, startedAt: null, exhausted }
    }
    default:
      return state
  }
}

/** Milliseconds left in the current preview's budget (0 when none runs). */
export function remainingBudget(state: PreviewState, now: number): number {
  if (state.startedAt === null) return 0
  return Math.max(0, MAX_PREVIEW_MS - (now - state.startedAt))
}

export type StartGates = {
  /** Pointer is over the card (mouse) or it was tapped (touch). */
  hovered: boolean
  /** The card is inside the viewport (IntersectionObserver). */
  visible: boolean
  /** The tab is in the foreground (visibilitychange). */
  pageVisible: boolean
  reducedMotion: boolean
  saveData: boolean
  coarsePointer: boolean
  /** Touch devices need an explicit tap; hover alone never starts there. */
  tapped: boolean
}

/**
 * All gates must pass before a preview may start. Reduced motion and save
 * data are absolute: no preview is ever created, not even for a tap.
 */
export function canStart(gates: StartGates): boolean {
  if (gates.reducedMotion || gates.saveData) return false
  if (!gates.visible || !gates.pageVisible) return false
  if (gates.coarsePointer) return gates.tapped
  return gates.hovered || gates.tapped
}
