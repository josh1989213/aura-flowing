'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * Hero heading mask reveal (MASTER 6.2: character mask rise + stagger).
 *
 * SplitText is a GSAP Club plugin, so each word is wrapped in an
 * overflow-hidden span and animated with yPercent. Only transform is
 * animated; reduced motion renders the plain heading with no wrapper.
 */
export function MaskHeading({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const words = el.querySelectorAll<HTMLElement>('[data-mask-word]')
    const tween = gsap.fromTo(
      words,
      { yPercent: 110 },
      {
        yPercent: 0,
        duration: MOTION.enter,
        ease: 'expo.out',
        stagger: MOTION.stagger,
        delay: 0.05,
      },
    )
    return () => {
      tween.kill()
    }
  }, [reduced, text])

  return (
    <h1 ref={ref} className={className}>
      {text.split(/(\s+)/).map((part, i) =>
        part.trim().length === 0 ? (
          <span key={i}> </span>
        ) : (
          <span key={i} className="inline-block overflow-hidden align-bottom">
            <span data-mask-word className="inline-block">
              {part}
            </span>
          </span>
        ),
      )}
    </h1>
  )
}
