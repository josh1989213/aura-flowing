/**
 * Pure daylight kinematics for the architecture daylight content cluster
 * (specs/018-architecture-daylight-cluster).
 *
 * Mirrors the shipped constants in apps/demos/architecture-studio/src/scene/sun.ts
 * and progress.ts so the inspiration demos and the actual demo scene agree.
 * No three.js and no DOM: every function here is unit-testable.
 */

const DEG = Math.PI / 180

/** Tower height from `TOWER_PARAMS`: floors * floorHeight + slabThickness. */
export const TOWER_HEIGHT = 28 * 0.35 + 0.06

/** Testable visibility floor at the dusk endpoint (p = 1). */
export const DUSK_FLOOR = {
  elevation: 18,
  intensity: 0.7,
  warmth: 0.4,
  skyDusk: 0.55,
} as const

/** The old orange endpoint that swallowed the dark tower, for comparison. */
export const LEGACY_DUSK_ENDPOINT = {
  elevation: 8,
  intensity: 0.55,
  warmth: 0.85,
  skyDusk: 0.98,
} as const

function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi)
}

export type SectionBand = {
  /** 0..1 progress across equal-weight bands. */
  progress: number
  /** Zero-based visible section index. */
  band: number
  /** 0..1 progress inside the current band. */
  bandProgress: number
}

/**
 * Equal-weight section progress (A): every [anchor[i], anchor[i+1]) span,
 * plus the final anchor-to-maxScroll span, gets the same 1 / segments share.
 * A taller mobile section changes only its own local density, never pushing
 * later sections into the saturated tail near p = 1.
 */
export function sectionBand(scrollY: number, maxScroll: number, anchors: number[]): SectionBand {
  const end = Math.max(maxScroll, 1)
  if (anchors.length < 2) {
    const progress = clamp01(scrollY / end)
    return { progress, band: 0, bandProgress: progress }
  }
  const points = [...anchors, end]
  const segments = points.length - 1
  const weight = 1 / segments
  const y = clamp(scrollY, points[0], end)

  for (let i = 0; i < segments; i++) {
    const start = points[i]
    const stop = points[i + 1]
    if (y <= stop || i === segments - 1) {
      const span = Math.max(stop - start, 1)
      const bandProgress = clamp01((y - start) / span)
      return { progress: clamp(i * weight + bandProgress * weight, 0, 1), band: i, bandProgress }
    }
  }
  return { progress: 1, band: segments - 1, bandProgress: 1 }
}

export type SunState = {
  elevation: number
  azimuth: number
  warmth: number
  intensity: number
}

/**
 * Sun state from `sun.ts:99-109`. `sway` only nudges colour and intensity;
 * azimuth stays a pure function of p so shadow direction never wobbles.
 */
export function sunAt(p: number, sway = 0): SunState {
  const c = clamp01(p)
  const elevation = 18 + 42 * Math.sin(Math.PI * c)
  const azimuth = -75 + 150 * c
  const warmth = clamp(
    0.12 + 0.28 * Math.pow(Math.cos(Math.PI * c), 2) + 0.03 * Math.sin(Math.PI * c) + sway * 0.015,
    0,
    0.4,
  )
  const intensity = clamp(0.72 + 0.28 * Math.sin(Math.PI * c) + sway * 0.01, 0.7, 1)
  return { elevation, azimuth, warmth, intensity }
}

/** Section-indexed readout for the A demo's mono labels. */
export function sectionReadout(p: number, sections = 5): { band: number; elevation: number; azimuth: number } {
  const c = clamp01(p)
  const sun = sunAt(c)
  return {
    band: Math.min(Math.floor(c * sections), sections - 1),
    elevation: sun.elevation,
    azimuth: sun.azimuth,
  }
}

export type Vector3Like = { x: number; y: number; z: number }

/** Sun position vector S(p) from `sun.ts:113-124`. */
export function sunVector(p: number): Vector3Like {
  const s = sunAt(p)
  const e = s.elevation * DEG
  const a = s.azimuth * DEG
  const r = 30 + 10 * clamp01(p)
  return {
    x: Math.cos(e) * Math.sin(a) * r,
    y: Math.sin(e) * r,
    z: Math.cos(e) * Math.cos(a) * r,
  }
}

/**
 * Ground projection G = B - (H / S_y)(S_x, S_z) from `sun.ts:130-139`.
 * S_y >= 9.3 for all p, so there is no divide-by-zero singularity.
 */
export function shadowGroundPoint(p: number, baseX = 0): { x: number; z: number } {
  const s = sunVector(p)
  const t = TOWER_HEIGHT / s.y
  return { x: baseX - t * s.x, z: -t * s.z }
}

/** Finite one-way tower yaw (degrees), 0 -> 12, from `sun.ts:159-161`. */
export function towerYaw(p: number): number {
  return 12 * clamp01(p)
}

/** a_shadow(p) - theta_T(p): monotonically 105 -> 243 degrees, never reverses. */
export function shadowRelativeAzimuth(p: number): number {
  return sunAt(p).azimuth + 180 - towerYaw(p)
}

export type AngleState = { azimuth: number; elevation: number; yaw: number }

/** Shadow map rebake condition from `TowerScene.tsx:144-151`. */
export function shadowRebakeNeeded(prev: AngleState, next: AngleState): boolean {
  return (
    Math.abs(next.azimuth - prev.azimuth) > 0.5 ||
    Math.abs(next.elevation - prev.elevation) > 0.5 ||
    Math.abs(next.yaw - prev.yaw) > 0.5
  )
}

export type SkyWeights = { dawn: number; noon: number; dusk: number }

/** Gaussian dawn/noon/dusk blend from `sun.ts:143-151`. */
export function skyWeights(p: number): SkyWeights {
  const c = clamp01(p)
  const sigma = 0.5
  const wDawn = Math.exp(-Math.pow((c - 0) / sigma, 2))
  const wNoon = 2.3 * Math.exp(-Math.pow((c - 0.5) / sigma, 2))
  const wDusk = Math.exp(-Math.pow((c - 1) / sigma, 2))
  const sum = wDawn + wNoon + wDusk || 1
  return { dawn: wDawn / sum, noon: wNoon / sum, dusk: wDusk / sum }
}

export type VisibilityState = {
  elevation: number
  intensity: number
  warmth: number
  skyDusk: number
  visible: boolean
}

/** Evaluate a dusk endpoint against the visibility floor (C). */
export function visibilityFloor(
  p: number,
  endpoint: { elevation: number; intensity: number; warmth: number; skyDusk: number } | null = null,
): VisibilityState {
  const sun = sunAt(p)
  const state = endpoint ?? {
    elevation: sun.elevation,
    intensity: sun.intensity,
    warmth: sun.warmth,
    skyDusk: skyWeights(p).dusk,
  }
  return {
    ...state,
    visible:
      state.elevation >= DUSK_FLOOR.elevation &&
      state.intensity >= DUSK_FLOOR.intensity &&
      state.warmth <= DUSK_FLOOR.warmth &&
      state.skyDusk <= DUSK_FLOOR.skyDusk,
  }
}
