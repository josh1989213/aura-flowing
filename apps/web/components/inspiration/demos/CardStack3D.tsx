'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef, useState } from 'react'

import {
  advanceProgress,
  getSegment,
  interpolate,
  previewProgress,
  progressFromVertical,
  stackTransform,
  waitingTransform,
} from '@/lib/motion/card-stack'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import type { DemoProps } from '../demo-types'

/** Five numbered cards, matching the cover's deckLayers motif (01–05). */
const CARD_NUMBERS = [1, 2, 3, 4, 5] as const

/**
 * Exit for the active card: a lift and a push up-right, matching the cover's
 * indigo arrow. Opacity stays high enough to see the card leave, never a
 * sudden fade that leaves an apparently empty stage.
 */
const EXIT = { xPercent: 26, yPercent: -78, rotateZ: 9, rotateX: -28, z: 140, scale: 0.92, opacity: 0.42 } as const

/** Pin distance: 8 screens would hijack the reading column (specs/015). */
const PIN_DISTANCE = 3

/** Follow speed for the vertical scrollbar (0..1 per frame). */
const FOLLOW = 0.16

/**
 * CardStack3D: five washi cards with centred vermilion number seals, peeled
 * off one per scroll segment.
 *
 * Three modes, all driven by lib/motion/card-stack:
 * - pinned (full-width page): ScrollTrigger pins and scrubs across 3 screens.
 * - preview (the wall): a steady 3s timeline that peels 1–2 cards, then holds.
 * - interactive (`pinned=false`, the article's sticky column): a vertical
 *   browser-style scrollbar on the right; drag down to peel, up to return.
 *
 * Reduced motion renders the resting stack and never creates a tween.
 */
export default function CardStack3D({
  preview = false,
  budgetMs = 3000,
  runKey = 0,
  pinned = true,
}: DemoProps) {
  const scope = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = scope.current
      const host = stage.current
      if (!root || !host) return

      gsap.registerPlugin(ScrollTrigger)
      const cards = gsap.utils.toArray<HTMLElement>('[data-stack-card]', root)
      const total = cards.length

      const rest = () => {
        cards.forEach((card, i) => {
          const { y, scale } = stackTransform(i)
          gsap.set(card, {
            x: 0,
            y,
            scale,
            xPercent: 0,
            yPercent: 0,
            rotateZ: 0,
            rotateX: 0,
            z: 0,
            opacity: 1,
          })
          card.style.zIndex = String(total - i)
        })
      }

      /** Draw the stack at a 0..1 progress. Reversible: same inputs, same frame. */
      const draw = (p: number) => {
        const { activeCardIndex, segmentProgress } = getSegment(p, total)
        cards.forEach((card, i) => {
          card.style.zIndex = String(total - i)
          if (i < activeCardIndex) {
            gsap.set(card, { ...EXIT, y: 0 })
          } else if (i === activeCardIndex) {
            const t = segmentProgress * segmentProgress
            gsap.set(card, {
              xPercent: interpolate(0, EXIT.xPercent, t),
              yPercent: interpolate(0, EXIT.yPercent, t),
              rotateZ: interpolate(0, EXIT.rotateZ, t),
              rotateX: interpolate(0, EXIT.rotateX, t),
              z: interpolate(0, EXIT.z, t),
              scale: interpolate(1, EXIT.scale, t),
              opacity: interpolate(1, EXIT.opacity, t),
              x: 0,
              y: 0,
            })
          } else {
            const depth = i - activeCardIndex
            const { y, scale } = waitingTransform(depth, segmentProgress)
            gsap.set(card, {
              y,
              scale,
              x: 0,
              xPercent: 0,
              yPercent: 0,
              rotateZ: 0,
              rotateX: 0,
              z: 0,
              opacity: 1,
            })
          }
        })
      }

      // Reduced motion: one static staircase, no tween, no listeners.
      if (reduced) {
        rest()
        setProgress(0)
        return
      }

      // Preview (the wall): steady peel of 1–2 cards over the 3s budget.
      if (preview) {
        rest()
        const started = performance.now()
        let frame = 0

        const tick = () => {
          const p = previewProgress(performance.now() - started, budgetMs)
          draw(p)
          if (p >= previewProgress(budgetMs, budgetMs)) {
            // Budget exhausted: hold the last frame until the next hover.
            return
          }
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)

        return () => cancelAnimationFrame(frame)
      }

      // Interactive (article sticky column): vertical browser-style scrollbar.
      if (!pinned) {
        rest()
        let target = 0
        let current = 0
        let frame = 0

        const tick = () => {
          current += (target - current) * FOLLOW
          draw(current)
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)

        const rail = track.current
        const setFromY = (clientY: number) => {
          if (!rail) return
          const rect = rail.getBoundingClientRect()
          target = progressFromVertical(clientY - rect.top, rect.height)
          setProgress(target)
        }
        const onPointerDown = (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          el.setPointerCapture(event.pointerId)
          setFromY(event.clientY)
        }
        const onPointerMove = (event: PointerEvent) => {
          if (event.buttons === 0) return
          if (event.currentTarget !== rail || !rail?.hasPointerCapture(event.pointerId)) return
          setFromY(event.clientY)
        }
        const onKey = (event: KeyboardEvent) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
            target = advanceProgress(target, total, 1)
          } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
            target = advanceProgress(target, total, -1)
          } else if (event.key === 'PageDown') {
            target = Math.min(target + 0.5, 1)
          } else if (event.key === 'PageUp') {
            target = Math.max(target - 0.5, 0)
          } else if (event.key === 'Home') {
            target = 0
          } else if (event.key === 'End') {
            target = 1
          } else return
          event.preventDefault()
          setProgress(target)
        }

        host.addEventListener('keydown', onKey)
        rail?.addEventListener('pointerdown', onPointerDown)
        rail?.addEventListener('pointermove', onPointerMove)

        return () => {
          cancelAnimationFrame(frame)
          host.removeEventListener('keydown', onKey)
          rail?.removeEventListener('pointerdown', onPointerDown)
          rail?.removeEventListener('pointermove', onPointerMove)
        }
      }

      // Pinned (full-width page): ScrollTrigger scrubs the same segments.
      const mm = gsap.matchMedia()

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        rest()
        const trigger = ScrollTrigger.create({
          trigger: host,
          start: 'top top',
          end: `+=${PIN_DISTANCE * 100}%`,
          pin: true,
          pinSpacing: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => draw(self.progress),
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

  const interactive = !preview && !pinned

  return (
    <div ref={scope} data-motion="current" className="h-full w-full bg-sumi-900">
      <div
        ref={stage}
        tabIndex={interactive ? 0 : undefined}
        role={interactive ? 'group' : undefined}
        aria-label={interactive ? 'Card stack: drag the scrollbar on the right to peel cards' : undefined}
        className={
          preview
            ? 'relative flex h-full items-center justify-center overflow-hidden px-4 py-4'
            : pinned
              ? 'relative flex min-h-[70vh] flex-col justify-center gap-8 overflow-hidden px-6 py-12 md:flex-row md:items-center md:gap-12'
              : 'relative flex h-full flex-col justify-center overflow-hidden px-4 py-6'
        }
      >
        {interactive ? (
          <span className="sr-only">
            Five stacked cards numbered 01 to 05. Drag the vertical scrollbar on the right down to
            peel cards away, or up to bring them back. Arrow keys also step through the stack.
          </span>
        ) : null}

        {preview || !pinned ? null : (
          <div className="max-w-[40ch] md:flex-1">
            <h3 className="font-serif text-[1.75rem] leading-tight text-ink-100">Card stack 3D</h3>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-300">
              Scroll to peel the top card away. Each segment lifts one card up-right while the rest
              step up a slot.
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
          {CARD_NUMBERS.map((number, i) => (
            <article
              key={number}
              data-stack-card
              aria-label={`Card ${i + 1} of ${CARD_NUMBERS.length}`}
              className={
                preview
                  ? 'card-stack absolute inset-0 m-auto flex h-[70%] w-[70%] items-center justify-center border border-sumi bg-washi'
                  : 'card-stack absolute inset-0 m-auto flex h-[17rem] w-full max-w-[24rem] items-center justify-center border border-sumi bg-washi'
              }
              style={{ transformStyle: 'preserve-3d' }}
            >
              <span
                role="img"
                aria-label={`${i + 1} / ${CARD_NUMBERS.length}`}
                className="number-seal pointer-events-none grid h-16 w-16 place-items-center bg-vermilion font-mono text-2xl font-semibold text-washi"
                style={{ transform: 'rotate(-3deg)' }}
              >
                {String(number).padStart(2, '0')}
              </span>
            </article>
          ))}
        </div>

        {interactive ? (
          <div className="absolute inset-y-4 right-1 flex flex-col items-center gap-2">
            <span className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-indigo-300">
              Scroll
            </span>
            <div
              ref={track}
              role="slider"
              tabIndex={-1}
              aria-label="Scroll card stack"
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              className="relative h-[300px] min-h-[120px] flex-1 w-5 cursor-ns-resize touch-none border-l border-indigo-800"
            >
              <span
                aria-hidden="true"
                className="absolute left-0 w-1 bg-indigo-300"
                style={{
                  height: '25%',
                  top: `${progress * 75}%`,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
