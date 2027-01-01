import { describe, expect, it } from 'vitest'
import { clampFloatingPosition, sliderFromZoom, zoomFromSlider } from './floating'
import { MAX_ZOOM, MIN_ZOOM } from './camera'

describe('floating HUD geometry', () => {
  it('clamps a floating surface inside the canvas with margin', () => {
    expect(clampFloatingPosition({ x: -20, y: 590 }, { w: 200, h: 30 }, { w: 800, h: 600 }, 8)).toEqual({ x: 8, y: 562 })
    expect(clampFloatingPosition({ x: 9999, y: -50 }, { w: 200, h: 30 }, { w: 800, h: 600 }, 8)).toEqual({ x: 592, y: 8 })
  })

  it('leaves an in-bounds position untouched', () => {
    expect(clampFloatingPosition({ x: 120, y: 200 }, { w: 200, h: 30 }, { w: 800, h: 600 }, 8)).toEqual({ x: 120, y: 200 })
  })

  it('falls back to margin when canvas is smaller than the surface', () => {
    expect(clampFloatingPosition({ x: 50, y: 50 }, { w: 300, h: 30 }, { w: 200, h: 20 }, 8)).toEqual({ x: 8, y: 8 })
  })

  it('maps slider 0..100 to MIN_ZOOM..MAX_ZOOM logarithmically', () => {
    expect(zoomFromSlider(0)).toBeCloseTo(MIN_ZOOM, 5)
    expect(zoomFromSlider(100)).toBeCloseTo(MAX_ZOOM, 5)
    expect(sliderFromZoom(MIN_ZOOM)).toBe(0)
    expect(sliderFromZoom(MAX_ZOOM)).toBe(100)
  })

  it('round-trips zoom through slider with acceptable integer precision', () => {
    for (const z of [0.6, 0.68, 0.85, 1, 1.2, 1.6, 2]) {
      expect(zoomFromSlider(sliderFromZoom(z))).toBeCloseTo(z, 1)
    }
  })
})
