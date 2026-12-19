'use client'

import { useRef } from 'react'

import { useMotion } from '@/lib/motion/useMotion'

/**
 * Client boundary for the motion layer. Rendered once per site layout so
 * the GSAP/ScrollTrigger setup and cleanup live in one place; children stay
 * server components.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  useMotion(root)

  return (
    <div ref={root} data-motion-root="">
      {children}
    </div>
  )
}
