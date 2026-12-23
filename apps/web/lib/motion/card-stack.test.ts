import { describe, expect, it } from 'vitest'

import {
  CARD_STACK,
  backOut,
  getSegment,
  interpolate,
  stackTransform,
  waitingTransform,
} from './card-stack'

describe('getSegment', () => {
  it('starts on the first card with zero segment progress', () => {
    expect(getSegment(0, 5)).toEqual({ activeCardIndex: 0, segmentProgress: 0, segmentSize: 0.25 })
  })

  it('moves to the next card exactly at each boundary', () => {
    expect(getSegment(0.25, 5).activeCardIndex).toBe(1)
    expect(getSegment(0.5, 5).activeCardIndex).toBe(2)
    expect(getSegment(0.75, 5).activeCardIndex).toBe(3)
  })

  it('reports the relative progress inside the current segment', () => {
    const { activeCardIndex, segmentProgress } = getSegment(0.375, 5)
    expect(activeCardIndex).toBe(1)
    expect(segmentProgress).toBeCloseTo(0.5)
  })

  it('clamps progress 1 to the last segment, fully played', () => {
    expect(getSegment(1, 5)).toEqual({ activeCardIndex: 3, segmentProgress: 1, segmentSize: 0.25 })
  })

  it('clamps out-of-range progress instead of indexing past the cards', () => {
    expect(getSegment(-2, 5).activeCardIndex).toBe(0)
    expect(getSegment(9, 5).activeCardIndex).toBe(3)
  })

  it('never divides by zero with a single card', () => {
    const result = getSegment(0.5, 1)
    expect(result.activeCardIndex).toBe(0)
    expect(Number.isFinite(result.segmentSize)).toBe(true)
  })
})

describe('stackTransform', () => {
  it('leaves the top card untouched', () => {
    expect(stackTransform(0)).toEqual({ y: 0, scale: 1 })
  })

  it('pushes each deeper card down and shrinks it', () => {
    expect(stackTransform(2)).toEqual({
      y: 2 * CARD_STACK.yOffset,
      scale: 1 - 2 * CARD_STACK.scaleDecay,
    })
  })
})

describe('waitingTransform', () => {
  it('is identity at t=0 and one step forward at t=1', () => {
    const start = waitingTransform(2, 0)
    expect(start.y).toBeCloseTo(2 * CARD_STACK.yOffset)
    expect(start.scale).toBeCloseTo(1 - 2 * CARD_STACK.scaleDecay)

    const end = waitingTransform(2, 1)
    expect(end.y).toBeCloseTo(1 * CARD_STACK.yOffset)
    expect(end.scale).toBeCloseTo(1 - 1 * CARD_STACK.scaleDecay)
  })

  it('matches the resting stack at the hand-off point, so no card jumps', () => {
    // depth 1 at t=1 lands exactly where depth 0 rests.
    expect(waitingTransform(1, 1)).toEqual(stackTransform(0))
  })

  it('overshoots slightly mid-flight because of the back-out ease', () => {
    const mid = waitingTransform(1, 0.6)
    expect(mid.y).toBeLessThan(0)
  })
})

describe('eases and interpolation', () => {
  it('backOut starts at 0 and ends at 1', () => {
    expect(backOut(0)).toBeCloseTo(0)
    expect(backOut(1)).toBeCloseTo(1)
  })

  it('interpolate is linear and clamps nothing on its own', () => {
    expect(interpolate(0, -100, 0.5)).toBe(-50)
    expect(interpolate(10, 20, 0)).toBe(10)
    expect(interpolate(10, 20, 1)).toBe(20)
  })
})
