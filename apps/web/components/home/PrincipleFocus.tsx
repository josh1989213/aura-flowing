'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * Principle focus: the mono index and character brighten once as the reader
 * scrolls to the row. Quality/detail stay untouched and fully legible.
 *
 * Two media branches (MASTER 6.3 + runs/decisions/2026-12-22):
 * - >= 1024px: the section entrance has already happened, so this second
 *   stroke lifts opacity 0.55 -> 1 (never dimmer than the resting copy).
 * - < 1024px: a single 0 -> 1 reveal only. A small viewport shows one or two
 *   rows at a time; stacking a second stroke on the entrance would exceed
 *   the two-animated-elements budget and read as flicker.
 *
 * Reduced motion creates no tween: the wrapper renders in its final state.
 * Only transform and opacity are animated; no colour, shadow or loop.
 */
type Props = {
  children: React.ReactNode
}

export function PrincipleFocus({ children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const el = ref.current
      if (!el || reduced) return

      gsap.registerPlugin(ScrollTrigger)
      const mm = gsap.matchMedia()

      const reveal = (fromOpacity: number) =>
        gsap.fromTo(
          el,
          { opacity: fromOpacity, y: MOTION.shift },
          {
            opacity: 1,
            y: 0,
            duration: MOTION.enter,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: MOTION.start, once: true },
          },
        )

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        reveal(0.55)
      })

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        reveal(0)
      })

      return () => mm.revert()
    },
    { scope: ref, dependencies: [reduced] },
  )

  return (
    <div ref={ref} className="flex items-baseline gap-4 md:col-span-3">
      {children}
    </div>
  )
}
