'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

export type PrincipleCard = {
  index: string
  word: string
  quality: string
  detail: string
}

/**
 * Transform origin per card, chosen so the edge the card leaves towards is
 * the edge that recedes first (near to far): leaving right hinges on the left
 * edge, leaving top-left hinges on the bottom-right corner.
 */
const HINGE = [
  'right bottom', // 墨 -> 左上
  'left center', // 藍 -> 右
  'left top', // 流 -> 右下
  'right center', // 間 -> 左
  'left bottom', // 滲 -> 右上
] as const

/** Restrained flip: 60-75deg, no translateZ, shrink to 0.85 (no motion sickness). */
const FLIP = [
  { rotateX: 18, rotateY: -64 },
  { rotateY: 70 },
  { rotateX: -16, rotateY: 62 },
  { rotateY: -70 },
  { rotateX: 14, rotateY: 58 },
] as const

const DEPTH_STEP = 8

/**
 * A card resting in the stack. Depth 0 is the top card.
 *
 * Painting order is `order`, and later siblings paint on top, so the top card
 * needs the highest order: order = total - 1 - depth.
 */
function stackStyle(depth: number, total: number): React.CSSProperties {
  return {
    transform: `translateY(${depth * DEPTH_STEP}px) scale(${1 - depth * 0.01})`,
    order: total - 1 - depth,
    opacity: depth === 0 ? 1 : 1 - depth * 0.12,
  }
}

type Props = {
  cards: PrincipleCard[]
  /** Section heading and lead, kept inside the pinned area. */
  children?: React.ReactNode
}

export function PrincipleCardStack({ cards, children }: Props) {
  const pinRef = useRef<HTMLDivElement>(null)
  const stackRef = useRef<HTMLUListElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const pin = pinRef.current
      const stack = stackRef.current
      if (!pin || !stack || reduced) return

      gsap.registerPlugin(ScrollTrigger)
      const cardEls = gsap.utils.toArray<HTMLElement>('[data-card]', stack)
      const total = cardEls.length
      const mm = gsap.matchMedia()

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        cardEls.forEach((card, i) => {
          gsap.set(card, { ...stackStyle(i, total), transformOrigin: HINGE[i] })
        })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pin,
            start: 'top top',
            end: () => `+=${window.innerHeight * 2}`,
            pin: true,
            pinSpacing: true,
            scrub: MOTION.scrub,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })

        cardEls.forEach((card, i) => {
          tl.to(
            card,
            {
              ...FLIP[i],
              scale: 0.85,
              opacity: 0,
              duration: 1,
              ease: 'power1.inOut',
            },
            i,
          )
          // Settle at the back of the stack, ready for the next pass.
          tl.set(card, stackStyle(total - 1, total), i + 1)
        })

        return () => {
          tl.scrollTrigger?.kill()
          tl.kill()
        }
      })

      mm.add('(max-width: 1023px)', () => {
        cardEls.forEach((card, i) => gsap.set(card, { ...stackStyle(i, total) }))
      })

      return () => mm.revert()
    },
    { scope: pinRef, dependencies: [reduced] },
  )

  /* Small screens: a light lift on whichever card is centred in the scroller. */
  useEffect(() => {
    if (reduced) return
    const scroller = scrollerRef.current
    if (!scroller) return
    const items = Array.from(scroller.querySelectorAll<HTMLElement>('[data-swipe]'))
    const matches = window.matchMedia('(max-width: 1023px)')
    if (!matches.matches) return

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          gsap.to(el, {
            scale: entry.isIntersecting ? 1 : 0.96,
            opacity: entry.isIntersecting ? 1 : 0.72,
            duration: MOTION.enter,
            ease: 'expo.out',
            overwrite: 'auto',
          })
        }
      },
      { root: scroller, threshold: 0.6 },
    )
    items.forEach((item) => io.observe(item))
    return () => io.disconnect()
  }, [reduced])

  return (
    <div ref={pinRef}>
      {children}

      {/* Desktop: one pinned card per flip. Hidden below lg, and shown as a
          plain list when the reader prefers reduced motion. */}
      <ul
        ref={stackRef}
        className="mt-12 hidden grid-cols-1 [perspective:1200px] lg:grid motion-reduce:grid motion-reduce:gap-6 motion-reduce:[perspective:none]"
      >
        {cards.map((card) => (
          <li
            key={card.index}
            data-card
            className="col-start-1 row-start-1 grid h-[22rem] grid-cols-1 content-start gap-4 border border-sumi-600 p-8 md:grid-cols-12 md:items-baseline md:gap-8 motion-reduce:static motion-reduce:h-auto motion-reduce:row-auto motion-reduce:transform-none! motion-reduce:opacity-100! motion-reduce:order-none!"
          >
            <div className="flex items-baseline gap-4 md:col-span-3">
              <span className="font-mono text-[0.75rem] text-indigo-300">{card.index}</span>
              <h3 className="font-serif text-[2rem] leading-none text-ink-100">{card.word}</h3>
            </div>
            <p className="text-[0.9375rem] leading-relaxed text-ink-300 md:col-span-4">
              {card.quality}
            </p>
            <p className="text-[0.9375rem] leading-relaxed text-ink-100 md:col-span-5">
              {card.detail}
            </p>
          </li>
        ))}
      </ul>

      {/* Small screens: native horizontal snap, the vertical scroll is untouched.
          Under reduced motion the desktop list already shows everything, so
          this scroller steps aside. */}
      <div
        ref={scrollerRef}
        className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-6 lg:hidden motion-reduce:hidden"
      >
        {cards.map((card) => (
          <article
            key={card.index}
            data-swipe
            className="w-[85vw] shrink-0 snap-center border border-sumi-600 p-6"
          >
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-[0.75rem] text-indigo-300">{card.index}</span>
              <h3 className="font-serif text-[2rem] leading-none text-ink-100">{card.word}</h3>
            </div>
            <p className="mt-6 text-[0.9375rem] leading-relaxed text-ink-300">{card.quality}</p>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-100">{card.detail}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
