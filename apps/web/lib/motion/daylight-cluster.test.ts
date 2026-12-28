import { describe, expect, it } from 'vitest'

import {
  DUSK_FLOOR,
  LEGACY_DUSK_ENDPOINT,
  TOWER_HEIGHT,
  sectionBand,
  sectionReadout,
  shadowGroundPoint,
  shadowRebakeNeeded,
  shadowRelativeAzimuth,
  skyWeights,
  sunAt,
  sunVector,
  towerYaw,
  visibilityFloor,
} from './daylight-cluster'

const ANCHORS = [0, 600, 1400, 2200, 3000]

describe('sectionBand (A: equal-weight section progress)', () => {
  it('gives every visible section band the same 0.2 progress share', () => {
    expect(sectionBand(0, 3800, ANCHORS).progress).toBeCloseTo(0)
    expect(sectionBand(600, 3800, ANCHORS).progress).toBeCloseTo(0.2)
    expect(sectionBand(1400, 3800, ANCHORS).progress).toBeCloseTo(0.4)
    expect(sectionBand(2200, 3800, ANCHORS).progress).toBeCloseTo(0.6)
    expect(sectionBand(3000, 3800, ANCHORS).progress).toBeCloseTo(0.8)
    expect(sectionBand(3800, 3800, ANCHORS).progress).toBeCloseTo(1)
  })

  it('does not compress later bands when one section becomes much taller', () => {
    const stretched = [0, 600, 1400, 2200, 6500]
    expect(sectionBand(6500, 7200, stretched).progress).toBeCloseTo(0.8)
    expect(sectionBand(7200, 7200, stretched).progress).toBeCloseTo(1)
  })

  it('clamps out-of-range scroll and handles fewer than two anchors', () => {
    expect(sectionBand(-100, 3800, ANCHORS).progress).toBe(0)
    expect(sectionBand(9999, 3800, ANCHORS).progress).toBe(1)
    expect(sectionBand(500, 1000, [0]).progress).toBeCloseTo(0.5)
  })

  it('reports the current band and section-indexed sun angle', () => {
    expect(sectionReadout(0.5, 5).band).toBe(2)
    expect(sectionReadout(0.5).elevation).toBeCloseTo(60)
    expect(sectionReadout(1).elevation).toBeGreaterThanOrEqual(DUSK_FLOOR.elevation)
  })
})

describe('sunVector and shadowGroundPoint (B: yaw x shadow kinematics)', () => {
  it('keeps the sun elevation between 18 and 60 degrees with no sway in azimuth', () => {
    expect(sunAt(0).elevation).toBeCloseTo(18)
    expect(sunAt(0.5).elevation).toBeCloseTo(60)
    expect(sunAt(1).elevation).toBeCloseTo(18)
    expect(sunAt(0.7, 0.4).azimuth).toBeCloseTo(sunAt(0.7, -0.4).azimuth)
    expect(sunAt(0.7, 0.4).intensity).not.toBeCloseTo(sunAt(0.7, -0.4).intensity)
  })

  it('never puts the sun on or below the ground plane', () => {
    for (let i = 0; i <= 20; i++) {
      expect(sunVector(i / 20).y).toBeGreaterThan(9)
    }
  })

  it('sweeps the ground shadow monotonically across the ground', () => {
    const xs = Array.from({ length: 21 }, (_, i) => shadowGroundPoint(i / 20, 2.5).x)
    // S_x goes -75 -> +75 degrees, so G_x = B - (H/S_y) S_x sweeps right -> left.
    for (let i = 1; i < xs.length; i++) {
      expect(xs[i]).toBeLessThan(xs[i - 1])
    }
    expect(shadowGroundPoint(0.5, 0).x).toBeCloseTo(0)
    expect(TOWER_HEIGHT / Math.tan((18 * Math.PI) / 180)).toBeGreaterThan(29)
  })

  it('keeps the shadow relative to the yawing tower monotonically increasing', () => {
    const values = [0, 0.25, 0.5, 0.75, 1].map(shadowRelativeAzimuth)
    expect(values[0]).toBeCloseTo(105)
    expect(values[4]).toBeCloseTo(243)
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1])
    }
    expect(towerYaw(1)).toBeCloseTo(12)
  })

  it('rebakes the shadow map when either the sun or the tower turns past 0.5 degrees', () => {
    const prev = { azimuth: -75, elevation: 18, yaw: 0 }
    expect(shadowRebakeNeeded(prev, { ...prev, azimuth: -74.6 })).toBe(false)
    expect(shadowRebakeNeeded(prev, { ...prev, azimuth: -74.2 })).toBe(true)
    expect(shadowRebakeNeeded(prev, { ...prev, yaw: 0.6 })).toBe(true)
  })
})

describe('skyWeights and visibilityFloor (C: dusk visibility)', () => {
  it('never lets dusk take over the entire sky at p=1', () => {
    const dusk = skyWeights(1)
    expect(dusk.dusk).toBeLessThanOrEqual(DUSK_FLOOR.skyDusk)
    expect(dusk.noon).toBeGreaterThan(0)
    expect(dusk.dawn + dusk.noon + dusk.dusk).toBeCloseTo(1)
  })

  it('holds every visibility floor at the end of the day', () => {
    const floor = visibilityFloor(1)
    expect(floor.elevation).toBeGreaterThanOrEqual(DUSK_FLOOR.elevation)
    expect(floor.intensity).toBeGreaterThanOrEqual(DUSK_FLOOR.intensity)
    expect(floor.warmth).toBeLessThanOrEqual(DUSK_FLOOR.warmth)
    expect(floor.skyDusk).toBeLessThanOrEqual(DUSK_FLOOR.skyDusk)
    expect(floor.visible).toBe(true)
  })

  it('flags the legacy orange endpoint as violating the floor', () => {
    expect(LEGACY_DUSK_ENDPOINT.warmth).toBeGreaterThan(DUSK_FLOOR.warmth)
    expect(LEGACY_DUSK_ENDPOINT.skyDusk).toBeGreaterThan(DUSK_FLOOR.skyDusk)
    expect(visibilityFloor(1, LEGACY_DUSK_ENDPOINT).visible).toBe(false)
  })
})
