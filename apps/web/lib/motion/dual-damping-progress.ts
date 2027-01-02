// Pure progress math shared by the coffee-roastery stage and the
// Dual-Damping Scroll Progress inspiration demo.
// Same raw target, two damping constants -> depth without per-frame React churn.

export const MID_DAMPING = 0.07
export const FAR_DAMPING = 0.035
export const COMMIT_THRESHOLD = 0.004
export const CONVERGE_EPSILON = 0.0004

export type DualDampingState = {
  raw: number
  mid: number
  far: number
}

export type StageStyleVars = Record<string, string | number>

export function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 1e-6))
  return t * t * (3 - 2 * t)
}

/** One exponential damping step; snaps to target once within CONVERGE_EPSILON. */
export function stepDamped(target: number, current: number, damping = MID_DAMPING): number {
  const goal = clamp01(target)
  const next = current + (goal - current) * damping
  return Math.abs(goal - next) < CONVERGE_EPSILON ? goal : next
}

/** Feed one raw progress source into a fast mid layer and a slow far layer. */
export function dualDampingStep(state: DualDampingState, rawTarget: number): DualDampingState {
  const raw = clamp01(rawTarget)
  return {
    raw,
    mid: stepDamped(raw, state.mid, MID_DAMPING),
    far: stepDamped(raw, state.far, FAR_DAMPING),
  }
}

/** True when either damped value moved enough to justify a React commit. */
export function shouldCommitProgress(prev: DualDampingState, next: DualDampingState): boolean {
  return (
    Math.abs(next.mid - prev.mid) >= COMMIT_THRESHOLD ||
    Math.abs(next.far - prev.far) >= COMMIT_THRESHOLD ||
    next.raw === 0 ||
    next.raw === 1
  )
}

/** Deterministic wall-preview sweep; 0..budgetMs maps linearly to 0..1. */
export function previewProgressAt(elapsedMs: number, budgetMs: number): number {
  return clamp01(elapsedMs / Math.max(budgetMs, 1))
}

/** Mirror the coffee stage's CSS variables from two damped progress values. */
export function stageStyleVars(state: DualDampingState, closeup: number): StageStyleVars {
  const c = clamp01(closeup)
  const cu = clamp01(smoothstep(0.22, 0.33, state.mid) - smoothstep(0.56, 0.67, state.mid))
  const shrink = 1 - c * 0.5
  const farT = clamp01((clamp01(state.far) - 0.86) / 0.14)
  return {
    '--closeup': c,
    '--closeup-text-scale': 1 - 0.28 * c,
    '--story-opacity': 1 - c * 0.35,
    '--parallax-far': Number((-18 * clamp01(state.far) * shrink).toFixed(3)),
    '--parallax-mid': Number((-42 * clamp01(state.mid) * shrink).toFixed(3)),
    '--city-glow': clamp01((clamp01(state.mid) - 0.55) / 0.45),
    '--backdrop-dim': 1 - 0.65 * (farT * farT * (3 - 2 * farT)),
    '--closeup-auto': cu,
  }
}
