'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

import { MOTION } from '@/lib/motion/config'
import { splitIntoUnits } from '@/lib/motion/mask-lines'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

/**
 * Hero heading mask reveal (MASTER 6.2), permeate.
 *
 * SplitText is a GSAP Club plugin, so units come from `splitIntoUnits`: Han
 * text splits per character (punctuation stuck to the previous one), Latin
 * per word. Each unit sits in its own overflow-hidden mask and rises out of
 * it, and the stagger starts at the centre so the reveal spreads outwards
 * like ink bleeding from one drop. Only transform and opacity are animated.
 *
 * The mask wrapper carries `pb`/`-mb` of the same size: the heading's
 * line-height (0.95) is tighter than the serif's descenders, and without the
 * extra room the comma tails would be clipped by overflow-hidden.
 *
 * Below 768px the ink scene is absent, so the title is the only animation on
 * the page: it runs shorter and with a smaller stagger. Reduced motion
 * renders the plain heading, with no tween and no wrappers.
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
    const units = el.querySelectorAll<HTMLElement>('[data-mask-unit]')

    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px)', () => {
      const hero = MOTION.hero
      const tween = gsap.fromTo(
        units,
        { yPercent: 110, scale: hero.scaleFrom, opacity: 0 },
        {
          yPercent: 0,
          scale: 1,
          opacity: 1,
          duration: hero.duration,
          ease: hero.ease,
          stagger: { each: hero.stagger, from: 'center' },
          delay: hero.delay,
          onComplete: () => gsap.set(units, { clearProps: 'transform,opacity,willChange' }),
        },
      )
      return () => tween.kill()
    })
    mm.add('(max-width: 767px)', () => {
      const small = MOTION.hero.small
      const tween = gsap.fromTo(
        units,
        { yPercent: 110, scale: small.scaleFrom, opacity: 0 },
        {
          yPercent: 0,
          scale: 1,
          opacity: 1,
          duration: small.duration,
          ease: MOTION.hero.ease,
          stagger: { each: small.stagger, from: 'center' },
          delay: small.delay,
          onComplete: () => gsap.set(units, { clearProps: 'transform,opacity,willChange' }),
        },
      )
      return () => tween.kill()
    })

    return () => mm.revert()
  }, [reduced, text])

  if (reduced) {
    return (
      <h1 ref={ref} className={className}>
        {text}
      </h1>
    )
  }

  return (
    <h1 ref={ref} aria-label={text} className={className}>
      {splitIntoUnits(text).map((unit, i) =>
        unit.mask ? (
          <span
            key={i}
            aria-hidden="true"
            className="-mb-[0.15em] inline-block overflow-hidden pb-[0.15em] align-bottom"
          >
            <span data-mask-unit className="inline-block origin-bottom">
              {unit.text}
            </span>
          </span>
        ) : (
          <span key={i} aria-hidden="true">
            {unit.text}
          </span>
        ),
      )}
    </h1>
  )
}
