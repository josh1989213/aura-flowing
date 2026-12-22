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
  /**
   * Hero title mask reveal (MASTER 6.2): each unit rises out of its own
   * mask and the reveal spreads from the centre outwards.
   */
  hero: {
    /**
     * Longer than the global 400-700ms entrance on purpose: the five words
     * read as ink blooming, not popping (UX-028, MASTER 6.1 exception).
     */
    duration: 0.8,
    /** Delay between units on wide viewports; wider than the 0.06 default. */
    stagger: 0.09,
    /** Hold before the first unit starts, so the page settles first. */
    delay: 0.25,
    /** Softer tail than expo.out; scoped to the hero title only. */
    ease: 'power3.out',
    /** Scale-up inside the mask; still a transform, never layout. */
    scaleFrom: 0.94,
    /** Below 768px the scene is absent, so the title alone must stay brisk. */
    small: {
      duration: 0.7,
      stagger: 0.06,
      delay: 0.15,
      scaleFrom: 0.97,
    },
  },
  /** Action button micro-interactions (MASTER 6.1: 150-300ms). */
  action: {
    /** Underline grows left to right. */
    underline: 0.2,
    /** Indigo fill sweeps left to right. */
    sweep: 0.25,
    /** Both schemes retract with this, always faster than the enter. */
    exit: 0.15,
    /** Arrow nudge on hover, px. */
    arrow: 4,
    arrowSweep: 6,
    /** Vermilion light sweeping after the fill / rule, 300ms. */
    light: 0.3,
    /** The light fades out once it has fully swept across. */
    lightFade: 0.12,
  },
} as const

export type MotionKind = 'permeate' | 'current'

export function motionKind(value: string | null | undefined): MotionKind | null {
  return value === 'permeate' || value === 'current' ? value : null
}
