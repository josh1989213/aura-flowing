/**
 * Props every inline demo receives.
 *
 * `preview` is the wall's miniature mode: the demo must then respect the
 * tighter budget (30fps target, PREVIEW_MAX_DPR, stop after `budgetMs`) and
 * must not own any timers beyond that. In an article stage `preview` is false
 * and the demo gets the full budget from MASTER.md.
 */
export type DemoProps = {
  preview?: boolean
  /** Stop after this many ms in preview mode; ignored otherwise. */
  budgetMs?: number
  /** Bumped by the "replay" button to restart the demo from scratch. */
  runKey?: number
  /**
   * False when the demo is mounted inside a sticky side column: the demo must
   * then not pin itself (a ScrollTrigger pin fights the sticky) and must fill
   * its fixed-height container instead of a viewport-relative one.
   */
  pinned?: boolean
}
