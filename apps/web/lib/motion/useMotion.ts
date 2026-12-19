'use client'

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { MOTION, motionKind } from './config'
import { useReducedMotion } from './reduced-motion'

/**
 * Declarative motion for a subtree.
 *
 * Every animated element declares its verb with data-motion:
 *   permeate -> entrance fade + 16px rise (opacity leads by 20%)
 *   current  -> scroll-scrubbed parallax, capped at MOTION.parallax
 *
 * Hard rules from MASTER.md 6.3:
 * - reduced motion disables everything (no tween is ever created)
 * - at most two animated elements per viewport: entrances run as a batch,
 *   one element at a time, and parallax only applies on md and up
 * - only transform / opacity are animated
 */
export function useMotion(root: React.RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = root.current
    if (!el || reduced) return

    gsap.registerPlugin(ScrollTrigger)
    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Only the outermost declared element animates: a nested card inside an
      // animated section would otherwise run two tweens at once, breaking the
      // two-animated-elements-per-viewport budget (MASTER 6.3).
      const outermost = (selector: string) =>
        gsap.utils.toArray<HTMLElement>(selector, el).filter((item) => {
          const ancestor = item.parentElement?.closest('[data-motion]')
          return !ancestor || !el.contains(ancestor)
        })

      const permeate = outermost('[data-motion="permeate"]')
      const current = outermost('[data-motion="current"]')

      // Entrance runs through the Web Animations API: unlike gsap.set or a
      // class toggle it writes nothing into the DOM's attributes, so React's
      // hydration / Fast Refresh diff always matches the server HTML.
      // fill 'both' + paused holds the first keyframe (hidden) until the
      // section enters the viewport; only opacity and transform are used.
      const entrances: Animation[] = []
      for (const item of permeate) {
        const anim = item.animate(
          [
            { opacity: 0, transform: `translateY(${MOTION.shift}px)` },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: MOTION.enter * 1000,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          },
        )
        anim.pause()
        entrances.push(anim)
        ScrollTrigger.create({
          trigger: item,
          start: MOTION.start,
          once: true,
          onEnter: () => anim.play(),
        })
      }

      // immediateRender: false keeps the parallax transform off the DOM until
      // the first scroll update.
      for (const item of current) {
        gsap.fromTo(
          item,
          { y: MOTION.parallax * -0.5 },
          {
            y: MOTION.parallax * 0.5,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: MOTION.scrub },
          },
        )
      }

      return () => {
        for (const anim of entrances) anim.cancel()
      }
    })

    return () => mm.revert()
  }, [root, reduced])
}

/** Marks an element for the motion layer. Reads data-motion off the DOM. */
export function motionAttrs(value: unknown): 'permeate' | 'current' | undefined {
  return motionKind(typeof value === 'string' ? value : null) ?? undefined
}
