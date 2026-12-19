'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * Draws the process rule as the section scrolls (MASTER 6.2: scrub: true).
 *
 * The line is a 1px SVG stroke using stroke-dashoffset, which is a paint
 * property rather than transform; it is the one documented exception for
 * line drawing and only runs while the section is in view.
 */
export function ProcessLine() {
  const ref = useRef<SVGLineElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const line = ref.current
    if (!line || reduced) return

    gsap.registerPlugin(ScrollTrigger)
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const length = (line as unknown as SVGGeometryElement).getTotalLength?.() ?? 100
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length })
      gsap.to(line, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: line,
          start: 'top 80%',
          end: 'bottom 40%',
          scrub: MOTION.scrub,
        },
      })
    })
    return () => mm.revert()
  }, [reduced])

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute -left-px top-0 h-full w-px overflow-visible"
    >
      <line
        ref={ref}
        x1="0"
        y1="0"
        x2="0"
        y2="100%"
        stroke="var(--indigo-300)"
        strokeWidth="1"
      />
    </svg>
  )
}
