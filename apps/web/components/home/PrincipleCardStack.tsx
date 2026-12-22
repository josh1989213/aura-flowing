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
 * Position of a card resting in the stack. Depth 0 is the top card.
 *
 * Painting order is `order`, and later siblings paint on top, so the top card
 * needs the highest order: order = total - 1 - depth.
 *
 * Only the frame carries this style; the text is a separate layer whose
 * opacity is driven by depth, so the edges of the cards below stay visible
 * while exactly one card's copy is readable.
 */
function stackStyle(depth: number, total: number): React.CSSProperties {
  return {
    transform: `translateY(${depth * DEPTH_STEP}px) scale(${1 - depth * 0.01})`,
    order: total - 1 - depth,
  }
}

/** Only the top card's text is readable; the frame stays fully visible. */
function contentStyle(depth: number): React.CSSProperties {
  return { opacity: depth === 0 ? 1 : 0 }
}

/**
 * Shared card body: index and character on the left, a 1px rule, then the
 * quality as a label above the detail as body copy.
 */
function CardBody({ card }: { card: PrincipleCard }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center md:gap-10">
      <div className="flex flex-col gap-2 md:col-span-3">
        <span className="font-mono text-[0.75rem] text-indigo-300">{card.index}</span>
        <h3 className="font-serif text-[3.5rem] leading-none text-ink-100">{card.word}</h3>
      </div>
      <div aria-hidden="true" className="hidden h-full min-h-[6rem] w-px bg-sumi-600 md:col-span-1 md:block" />
      <div className="md:col-span-8">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
          {card.quality}
        </p>
        <p className="mt-4 max-w-[46ch] text-[1rem] leading-relaxed text-ink-100">{card.detail}</p>
      </div>
    </div>
  )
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
          gsap.set(card.querySelector('[data-card-content]'), contentStyle(i))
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
            // Never settle mid-flip: snap to the middle of each hold, where the
            // card is face up and its copy is readable.
            snap: {
              snapTo: (progress: number) => {
                const holds = cardEls.map((_, i) =>
                  i === cardEls.length - 1 ? (i + 0.5) / cardEls.length : (i + 0.35) / cardEls.length,
                )
                return holds.reduce((a, b) =>
                  Math.abs(b - progress) < Math.abs(a - progress) ? b : a,
                )
              },
              duration: { min: 0.2, max: 0.6 },
              delay: 0.05,
              ease: 'power1.inOut',
            },
          },
        })

        // The last card (滲) never flips away: it stays face up until the pin
        // releases, so the tail of the section is a readable card instead of
        // an empty frame.
        cardEls.slice(0, -1).forEach((card, i) => {
          const content = card.querySelector('[data-card-content]')
          // Each slot is mostly hold: the card stays face up and readable,
          // then flips away in its last third.
          tl.to(
            card,
            {
              ...FLIP[i],
              scale: 0.85,
              duration: 0.35,
              ease: 'power1.inOut',
            },
            i + 0.65,
          )
          // Copy clears just before the flip starts.
          tl.to(content, { opacity: 0, duration: 0.15, ease: 'power1.out' }, i + 0.6)
          const nextContent = cardEls[i + 1]?.querySelector('[data-card-content]')
          if (nextContent) {
            tl.to(nextContent, { opacity: 1, duration: 0.2, ease: 'power1.in' }, i + 0.9)
          }
          // Settle at the back of the stack, ready for the next pass.
          tl.set(card, stackStyle(total - 1, total), i + 1)
        })

        // Tail hold: the last card settles face up at depth 0 and breathes
        // very slightly while the reader finishes it.
        const lastCard = cardEls[total - 1]
        tl.to(lastCard, { ...stackStyle(0, total), duration: 0.3, ease: 'power1.out' }, total - 1)
        tl.to(lastCard, { scale: 1.02, duration: 0.7, ease: 'none' }, total - 0.7)

        return () => {
          tl.scrollTrigger?.kill()
          tl.kill()
        }
      })

      mm.add('(max-width: 1023px)', () => {
        cardEls.forEach((card, i) => {
          gsap.set(card, { ...stackStyle(i, total) })
          gsap.set(card.querySelector('[data-card-content]'), contentStyle(i))
        })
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

          // One vermilion sweep per arrival, the first card included: the
          // light crosses the card fully, then fades out of frame.
          const light = el.querySelector<HTMLElement>('[data-swipe-sweep]')
          if (!light) continue
          if (!entry.isIntersecting) {
            gsap.killTweensOf(light)
            gsap.set(light, { xPercent: -100, opacity: 0 })
            continue
          }
          gsap.killTweensOf(light)
          gsap
            .timeline()
            // The CSS parks the light at translateX(-100%), which GSAP parses
            // into a pixel x. Clearing x once makes the sweep run edge to edge.
            .set(light, { x: 0, xPercent: -100, opacity: 1 })
            .to(light, {
              xPercent: 100,
              duration: MOTION.enter,
              ease: 'power1.out',
              overwrite: 'auto',
            })
            .to(
              light,
              { opacity: 0, duration: MOTION.exit, ease: 'power1.out', overwrite: 'auto' },
              '>-0.1',
            )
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
            className="col-start-1 row-start-1 border border-sumi-600 p-8 motion-reduce:static motion-reduce:row-auto motion-reduce:transform-none! motion-reduce:order-none!"
          >
            <div
              data-card-content
              className="motion-reduce:opacity-100!"
            >
              <CardBody card={card} />
            </div>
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
            className="relative w-[85vw] shrink-0 snap-center overflow-hidden border border-sumi-600 p-6"
          >
            <CardBody card={card} />
            {/* Whitelist item 2: the same 20% vermilion light as the hover
                sweep, replayed on each arrival. Decorative, so hidden from
                assistive tech. */}
            <span
              aria-hidden="true"
              data-swipe-sweep
              className="card-flip-sweep pointer-events-none absolute inset-0"
            />
          </article>
        ))}
      </div>
    </div>
  )
}
