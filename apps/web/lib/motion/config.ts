/**
 * Motion parameters, mirroring design-system/MASTER.md section 6.1.
 *
 * Every component reads from here instead of writing 0.6 / 0.25 inline, so a
 * change to the spec is a single edit. The values are asserted against the
 * documented ranges in config.test.ts.
 */
export const MOTION = {
  /** Expo-out entrance, 400-700ms. */
  enter: 0.6,
  /** Power1-in exit, 200-300ms (always faster than enter). */
  exit: 0.25,
  /** 8-24px: beyond that it reads as sliding, not floating. */
  shift: 16,
  /** Stagger between siblings, 0.02-0.06s. */
  stagger: 0.04,
  /** Scroll-scrubbed sections are damped by this many seconds. */
  scrub: 0.6,
  /** Parallax displacement cap in px (MASTER 6.2: <= 120). */
  parallax: 120,
  /** Magnetic pull strength, 0.25-0.3. */
  magnetic: 0.25,
  /** Pointer lerp damping for the hero scene. */
  damping: 0.05,
  /** Start a section entrance when its top passes 88% of the viewport. */
  start: 'top 88%',
} as const

export type MotionKind = 'permeate' | 'current'

export function motionKind(value: string | null | undefined): MotionKind | null {
  return value === 'permeate' || value === 'current' ? value : null
}
