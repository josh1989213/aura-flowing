'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * The 1px indigo current line beside the FAQ process (MASTER 6.2: "current").
 *
 * Scroll-scrubbed with no pin, matching ProcessLine's single 1px stroke; the
 * endpoint ink node only changes opacity. All question text is rendered by the
 * server — this component is purely decorative and never gates content.
 */
export function FaqProcessLine() {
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
      const draw = gsap.timeline({
        scrollTrigger: {
          trigger: line,
          start: 'top 80%',
          end: 'bottom bottom',
          scrub: MOTION.scrub,
        },
      })
      draw.to(line, { strokeDashoffset: 0, ease: 'none', duration: 1 })

      const scope = line.closest('ol')
      const nodes = scope ? scope.querySelectorAll<HTMLElement>('[data-node]') : []
      const lineTop = line.getBoundingClientRect().top
      const lineHeight = Math.max(1, line.getBoundingClientRect().height)
      gsap.set(nodes, { opacity: 0 })
      for (const node of nodes) {
        const progress = (node.getBoundingClientRect().top - lineTop) / lineHeight
        draw.to(
          node,
          { opacity: 1, ease: 'expo.out', duration: 0.08 },
          Math.min(0.85, Math.max(0, progress * 0.9)),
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
