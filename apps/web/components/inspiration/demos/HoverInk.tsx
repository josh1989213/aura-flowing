'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import type { DemoProps } from '../demo-types'

/**
 * HoverInk: a GSAP-only demo (no three.js).
 *
 * Four ink marks drift inside their cell; hovering gathers them inward and
 * the 1px frame around them swells. Only transform and opacity move, and the
 * shapes stay square: the design system has zero border radius everywhere.
 *
 * Preview mode (the wall) is stricter: it runs for `budgetMs` and then
 * pauses, so a stationary pointer cannot keep it alive forever.
 */
export default function HoverInk({ preview = false, budgetMs = 3000, runKey = 0 }: DemoProps) {
  const scope = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      if (!root || reduced) return

      const marks = root.querySelectorAll<HTMLElement>('[data-ink-mark]')
      const frame = root.querySelector<HTMLElement>('[data-ink-frame]')
      const started = performance.now()

      const tl = gsap.timeline({ repeat: preview ? 0 : -1, repeatDelay: 0.4 })
      tl.fromTo(
        marks,
        { scale: 0.55, opacity: 0.35 },
        { scale: 1, opacity: 1, duration: MOTION.enter, ease: 'expo.out', stagger: MOTION.stagger },
      ).fromTo(
        frame,
        { scale: 0.8, opacity: 0 },
        { scale: 1, opacity: 1, duration: MOTION.enter, ease: 'expo.out' },
        '<',
      )

      let timer: ReturnType<typeof setTimeout> | undefined
      if (preview) {
        timer = setTimeout(() => tl.pause(), Math.max(0, budgetMs - (performance.now() - started)))
      }

      return () => {
        if (timer) clearTimeout(timer)
        tl.kill()
      }
    },
    { scope, dependencies: [reduced, preview, runKey] },
  )

  return (
    <div
      ref={scope}
      className="relative grid aspect-[16/10] w-full place-items-center overflow-hidden bg-sumi-900"
    >
      <div
        data-ink-frame
        aria-hidden="true"
        className="absolute h-32 w-32 border border-indigo-300/60"
      />
      {[0, 1, 2, 3].map((index) => (
        <span
          key={index}
          data-ink-mark
          aria-hidden="true"
          className="absolute h-6 w-6 bg-indigo-300"
          style={{
            transform: `translate(${(index % 2 === 0 ? -1 : 1) * (18 + index * 10)}px, ${
              (index < 2 ? -1 : 1) * (12 + index * 8)
            }px)`,
          }}
        />
      ))}
      <p className="relative z-10 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-300">
        hover-ink
      </p>
    </div>
  )
}
