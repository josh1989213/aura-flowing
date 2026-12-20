import { describe, expect, it } from 'vitest'

import { MOTION, motionKind } from './config'

describe('MOTION config', () => {
  it('keeps entrance and exit inside the MASTER 6.1 ranges', () => {
    expect(MOTION.enter).toBeGreaterThanOrEqual(0.4)
    expect(MOTION.enter).toBeLessThanOrEqual(0.7)
    expect(MOTION.exit).toBeGreaterThanOrEqual(0.2)
    expect(MOTION.exit).toBeLessThanOrEqual(0.3)
  })

  it('always exits faster than it enters', () => {
    expect(MOTION.exit).toBeLessThan(MOTION.enter)
  })

  it('keeps shift, stagger and parallax in range', () => {
    expect(MOTION.shift).toBeGreaterThanOrEqual(8)
    expect(MOTION.shift).toBeLessThanOrEqual(24)
    expect(MOTION.stagger).toBeGreaterThanOrEqual(0.02)
    expect(MOTION.stagger).toBeLessThanOrEqual(0.06)
    expect(MOTION.parallax).toBeLessThanOrEqual(120)
    expect(MOTION.magnetic).toBeGreaterThanOrEqual(0.25)
    expect(MOTION.magnetic).toBeLessThanOrEqual(0.3)
  })

  it('keeps the action button micro-interactions inside 150-300ms', () => {
    const { underline, sweep, exit } = MOTION.action
    for (const ms of [underline, sweep, exit]) {
      expect(ms).toBeGreaterThanOrEqual(0.15)
      expect(ms).toBeLessThanOrEqual(0.3)
    }
    expect(exit).toBeLessThan(underline)
    expect(exit).toBeLessThan(sweep)
    expect(MOTION.action.arrow).toBeGreaterThanOrEqual(2)
    expect(MOTION.action.arrowSweep).toBeGreaterThan(MOTION.action.arrow)
    expect(MOTION.action.light).toBeGreaterThanOrEqual(0.15)
    expect(MOTION.action.light).toBeLessThanOrEqual(0.3)
    expect(MOTION.action.lightFade).toBeGreaterThan(0)
    expect(MOTION.action.lightFade).toBeLessThanOrEqual(MOTION.action.light)
  })
})

describe('motionKind', () => {
  it('only accepts the two documented verbs', () => {
    expect(motionKind('permeate')).toBe('permeate')
    expect(motionKind('current')).toBe('current')
    expect(motionKind('spin')).toBeNull()
    expect(motionKind(null)).toBeNull()
  })
})
