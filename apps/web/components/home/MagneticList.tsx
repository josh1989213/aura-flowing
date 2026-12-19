'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * Magnetic pull for capability labels (MASTER 6.2: quickTo, strength 0.25).
 *
 * Desktop only: gsap.matchMedia removes the listeners below 768px, and
 * reduced motion skips it entirely. The list itself keeps its CSS hover.
 */
export function MagneticList({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return

    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const items = el.querySelectorAll<HTMLElement>('[data-magnetic]')
      const cleanups: (() => void)[] = []

      for (const item of items) {
        const xTo = gsap.quickTo(item, 'x', { duration: 0.4, ease: 'power3.out' })
        const yTo = gsap.quickTo(item, 'y', { duration: 0.4, ease: 'power3.out' })

        const onMove = (event: MouseEvent) => {
          const rect = item.getBoundingClientRect()
          const dx = event.clientX - (rect.left + rect.width / 2)
          const dy = event.clientY - (rect.top + rect.height / 2)
          xTo(dx * MOTION.magnetic)
          yTo(dy * MOTION.magnetic)
        }
        const onLeave = () => {
          xTo(0)
          yTo(0)
        }

        item.addEventListener('mousemove', onMove)
        item.addEventListener('mouseleave', onLeave)
        cleanups.push(() => {
          item.removeEventListener('mousemove', onMove)
          item.removeEventListener('mouseleave', onLeave)
        })
      }

      return () => cleanups.forEach((fn) => fn())
    })

    return () => mm.revert()
  }, [reduced])

  return <ul ref={ref} className={className}>{children}</ul>
}
