'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import gsap from 'gsap'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * Route wipe (MASTER 6.1: enter 400-700ms, exit 200-300ms, yPercent).
 *
 * Rendered from (site)/template.tsx, which remounts on every navigation, so
 * the enter half is the visible wipe. The exit half runs on the previous
 * instance and is therefore capped at MOTION.exit by the overlay's own
 * duration; there is no router event to hook it to in the App Router.
 * Reduced motion removes the overlay entirely.
 */
export function PageTransition() {
  const overlay = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const pathname = usePathname()

  useEffect(() => {
    const el = overlay.current
    if (!el || reduced) return
    const tween = gsap.fromTo(
      el,
      { yPercent: 0 },
      { yPercent: -100, duration: MOTION.enter, ease: 'expo.out' },
    )
    return () => {
      tween.kill()
    }
  }, [pathname, reduced])

  if (reduced) return null

  return (
    <div
      ref={overlay}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[var(--z-overlay)] bg-sumi-900"
    />
  )
}
