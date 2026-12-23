'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'

import {
  getSegment,
  interpolate,
  stackTransform,
  waitingTransform,
} from '@/lib/motion/card-stack'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import type { DemoProps } from '../demo-types'

/** Values are illustrative: the demo teaches the technique, not real cards. */
const CARDS = [
  { title: 'Depth', label: 'perspective: 1200px' },
  { title: 'Order', label: 'z-index descending' },
  { title: 'Stack', label: 'translateY + scale' },
  { title: 'Lift', label: 'rotateX + translateZ' },
  { title: 'Hand-off', label: 'back.out(1.7)' },
] as const

/** The fully exited state; also the active card's end state, so no jump. */
const EXIT = { yPercent: -90, rotateX: -38, z: 180, scale: 0.86, opacity: 0.2 } as const

/** Pin distance: 8 screens would hijack the reading column (specs/015). */
const PIN_DISTANCE = 3

/**
 * CardStack3D: five cards stacked in 3D, peeled off one per scroll segment.
 *
 * Inline demo (inspiration DemoStage). Desktop pins the stage and scrubs the
 * four segments; below 1024px it shows the resting stack with a single
 * entrance; reduced motion renders a plain list and never creates a tween.
 * In the wall's preview mode it plays a short one-shot intro and stops after
 * `budgetMs`, so a stationary pointer cannot keep it alive.
 */
export default function CardStack3D({
  preview = false,
  budgetMs = 3000,
  runKey = 0,
  pinned = true,
}: DemoProps) {
  const scope = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      const pin = stage.current
      if (!root || !pin) return

      gsap.registerPlugin(ScrollTrigger)
      const cards = gsap.utils.toArray<HTMLElement>('[data-stack-card]', root)
      const total = cards.length

      const rest = () => {
        cards.forEach((card, i) => {
          const { y, scale } = stackTransform(i)
          gsap.set(card, { y, scale, yPercent: 0, rotateX: 0, z: 0, opacity: 1 })
          card.style.zIndex = String(total - i)
        })
      }

      // Reduced motion: one static staircase, no tween, no pin.
      if (reduced) {
        rest()
        return
      }

      // Preview: a single peeled card, then stop. No pin, no scroll.
      if (preview) {
        rest()
        const tl = gsap.timeline({ paused: true })
        tl.to(cards[0], { ...EXIT, duration: 0.9, ease: 'power2.in' })
        tl.to(cards[1], { ...stackTransform(0), duration: 0.6, ease: 'back.out(1.7)' }, '<0.2')
        tl.play()
        const timer = setTimeout(() => tl.pause(), budgetMs)
        return () => {
          clearTimeout(timer)
          tl.kill()
        }
      }

      const mm = gsap.matchMedia()

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        rest()

        // In the article's sticky column a pin would fight the sticky, so the
        // same segments are scrubbed against the stage's own travel instead.
        const trigger = ScrollTrigger.create({
          trigger: pinned ? pin : root,
          start: pinned ? 'top top' : 'top bottom',
          end: pinned ? `+=${PIN_DISTANCE * 100}%` : 'bottom top',
          pin: pinned,
          pinSpacing: pinned,
          scrub: 1,
          anticipatePin: pinned ? 1 : 0,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const { activeCardIndex, segmentProgress } = getSegment(self.progress, total)
            cards.forEach((card, i) => {
              if (i < activeCardIndex) {
                gsap.set(card, EXIT)
              } else if (i === activeCardIndex) {
                const t = segmentProgress * segmentProgress
                gsap.set(card, {
                  yPercent: interpolate(0, EXIT.yPercent, t),
                  rotateX: interpolate(0, EXIT.rotateX, t),
                  z: interpolate(0, EXIT.z, t),
                  scale: interpolate(1, EXIT.scale, t),
                  opacity: interpolate(1, EXIT.opacity, t),
                  y: 0,
                })
              } else {
                const depth = i - activeCardIndex
                // waitingTransform already applies the back-out ease.
                const { y, scale } = waitingTransform(depth, segmentProgress)
                gsap.set(card, { y, scale, yPercent: 0, rotateX: 0, z: 0, opacity: 1 })
              }
            })
          },
        })

        return () => trigger.kill()
      })

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        rest()
        const entrance = gsap.from(cards, {
          yPercent: 18,
          opacity: 0,
          duration: 0.6,
          ease: 'expo.out',
          stagger: 0.04,
          scrollTrigger: { trigger: root, start: 'top 85%', once: true },
        })
        return () => entrance.kill()
      })

      return () => mm.revert()
    },
    { scope, dependencies: [reduced, preview, budgetMs, runKey, pinned] },
  )

  return (
    <div ref={scope} data-motion="current" className="w-full bg-sumi-900">
      <div
        ref={stage}
        className={
          preview
            ? 'relative flex h-full items-center justify-center overflow-hidden px-4 py-4'
            : pinned
              ? 'relative flex min-h-[70vh] flex-col justify-center gap-8 overflow-hidden px-6 py-12 md:flex-row md:items-center md:gap-12'
              : 'relative flex h-full flex-col justify-center overflow-hidden px-4 py-6'
        }
      >
        {preview || !pinned ? null : (
          <div className="max-w-[40ch] md:flex-1">
            <h3 className="font-serif text-[1.75rem] leading-tight text-ink-100">Sticky card stack</h3>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-300">
              Scroll to peel the top card away. Each segment lifts one card with a tilt and a
              forward push while the rest step up a slot.
            </p>
          </div>
        )}

        <div
          className={
            preview || !pinned
              ? 'cards-wrapper relative h-full w-full [perspective:1200px]'
              : 'cards-wrapper relative mx-auto h-[22rem] w-full [perspective:1200px] md:flex-1'
          }
          style={{ transformStyle: 'preserve-3d' }}
        >
          {CARDS.map((card, i) => (
            <article
              key={card.title}
              data-stack-card
              aria-label={`Card ${i + 1} of ${CARDS.length}`}
              className={
                preview
                  ? 'card-stack absolute inset-0 m-auto flex h-[70%] w-[70%] flex-col justify-between border border-sumi-600 bg-sumi-800 p-4'
                  : 'card-stack absolute inset-0 m-auto flex h-[17rem] w-full max-w-[26rem] flex-col justify-between border border-sumi-600 bg-sumi-800 p-6'
              }
            >
              <div className="flex items-start justify-between">
                <span
                  role="img"
                  aria-label={`${i + 1} / ${CARDS.length}`}
                  className="number-seal grid h-11 w-11 place-items-center bg-vermilion font-mono text-[0.8125rem] font-semibold text-washi"
                  style={{ transform: 'rotate(-3deg)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                {preview ? null : (
                  <span className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500">
                    {String(i + 1).padStart(2, '0')} / {String(CARDS.length).padStart(2, '0')}
                  </span>
                )}
              </div>
              {preview ? null : (
                <div>
                  <h4 className="font-serif text-[1.5rem] leading-none text-ink-100">{card.title}</h4>
                  <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-indigo-300">
                    {card.label}
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
