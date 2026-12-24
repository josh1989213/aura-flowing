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
 * B-1 ink nodes and B-2 brush lift share this single scrub timeline.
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
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length, opacity: 1 })
      // B-2: the last 10% of the same scrub fades the stroke to 0.7, reading
      // as a brush lifting off the paper while keeping the tip legible.
      const draw = gsap.timeline({
        scrollTrigger: {
          trigger: line,
          start: 'top 80%',
          end: 'bottom bottom',
          scrub: MOTION.scrub,
        },
      })
      draw.to(line, { strokeDashoffset: 0, ease: 'none', duration: 0.9 })
      draw.to(line, { opacity: 0.7, ease: 'none', duration: 0.1 })

      // B-1: ink nodes appear as the rule passes each step's marker, sharing
      // the section's single scrub (no extra ScrollTrigger / motion element).
      const scope = line.closest('ol')
      const nodes = scope ? scope.querySelectorAll<HTMLElement>('[data-node]') : []
      const lineTop = line.getBoundingClientRect().top
      const lineHeight = Math.max(1, line.getBoundingClientRect().height)
      gsap.set(nodes, { opacity: 0, scale: 0.6, transformOrigin: 'center' })
      for (const node of nodes) {
        const progress = (node.getBoundingClientRect().top - lineTop) / lineHeight
        draw.to(
          node,
          { opacity: 1, scale: 1, ease: 'expo.out', duration: 0.08 },
          Math.min(0.82, Math.max(0, progress * 0.85)),
        )
      }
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
