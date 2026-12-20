'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'

import { Link } from '@/i18n/navigation'
import { MOTION } from '@/lib/motion/config'

/**
 * Action link with a GSAP micro-interaction (MASTER 6.1: 150-300ms).
 *
 * Two schemes, both only ever animating transform / opacity:
 *   underline -> "permeate": entrance rise + 1px rule growing left to right
 *   sweep     -> "current":  entrance rise + indigo fill sweeping left to right
 *
 * The verb is documented here rather than on the element: `data-motion` is
 * owned by the page-level motion layer (useMotion), which would otherwise
 * animate this element a second time.
 *
 * Reduced motion creates no tween at all: the link renders in its final
 * state. Hover is bound only under `(hover: hover)` so touch devices never
 * keep a stuck hover state.
 */
export type MotionActionScheme = 'underline' | 'sweep'
export type MotionActionSurface = 'dark' | 'light'

type Props = {
  href: string
  label: string
  scheme: MotionActionScheme
  surface?: MotionActionSurface
  className?: string
  'aria-label'?: string
}

const BASE =
  'group relative inline-flex min-h-[44px] items-center gap-2 font-mono uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

const SCHEMES: Record<`${MotionActionScheme}-${MotionActionSurface}`, string> = {
  'underline-dark':
    'py-2 pr-6 text-[0.75rem] tracking-[0.16em] text-ink-300 focus-visible:outline-indigo-300',
  'underline-light':
    'py-2 pr-6 text-[0.75rem] tracking-[0.16em] text-indigo-800 focus-visible:outline-indigo-800',
  'sweep-dark':
    'overflow-hidden border border-indigo-300 px-6 py-3 text-[0.8125rem] tracking-[0.08em] text-ink-100 focus-visible:outline-indigo-300',
  'sweep-light':
    'overflow-hidden border border-indigo-800 px-6 py-3 text-[0.8125rem] tracking-[0.08em] text-indigo-800 focus-visible:outline-indigo-800',
}

const BAR: Record<MotionActionSurface, string> = {
  dark: 'bg-indigo-300',
  light: 'bg-indigo-800',
}

export function MotionAction({
  href,
  label,
  scheme,
  surface = 'dark',
  className,
  'aria-label': ariaLabel,
}: Props) {
  const ref = useRef<HTMLAnchorElement>(null)

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      const bar = el.querySelector<HTMLElement>('[data-motion-bar],[data-motion-fill]')
      const arrow = el.querySelector<HTMLElement>('[data-motion-arrow]')
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.registerPlugin(ScrollTrigger)
        // Siblings enter in reading order with a small stagger, without a
        // shared batch: the index in the document sets the delay.
        const index = gsap.utils.toArray<HTMLElement>('[data-motion-action]').indexOf(el)
        gsap.from(el, {
          opacity: 0,
          y: scheme === 'sweep' ? 12 : 8,
          duration: MOTION.enter,
          delay: (Math.max(index, 0) % 4) * MOTION.stagger,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: MOTION.start, once: true },
        })
      })

      mm.add('(hover: hover) and (prefers-reduced-motion: no-preference)', () => {
        if (!bar) return
        const light = el.querySelector<HTMLElement>('[data-motion-light]')
        gsap.set(bar, { scaleX: 0 })
        // The CSS parks the light at translateX(-100%). GSAP parses that
        // matrix into a pixel x, which would offset every xPercent tween and
        // leave the light resting mid-button. Clearing x once makes the
        // sweep run edge to edge.
        if (light) gsap.set(light, { x: 0, xPercent: -100, opacity: 1 })
        const enterDuration = scheme === 'sweep' ? MOTION.action.sweep : MOTION.action.underline
        const arrowShift = scheme === 'sweep' ? MOTION.action.arrowSweep : MOTION.action.arrow

        const enter = () => {
          const tl = gsap.timeline()
          tl.to(bar, { scaleX: 1, duration: enterDuration, ease: 'power2.out', overwrite: 'auto' })
          if (arrow) {
            tl.to(arrow, { x: arrowShift, duration: enterDuration, ease: 'power2.out', overwrite: 'auto' }, 0)
          }
          // The vermilion light sweeps once, after the fill / rule lands
          // (MASTER 3.4 item 6, UX-026): overlay only, never a second fill.
          // It crosses the whole button and then fades, so it never stops
          // visibly in the middle.
          if (light) {
            tl.fromTo(
              light,
              { xPercent: -100, opacity: 1 },
              { xPercent: 100, duration: MOTION.action.light, ease: 'power1.out', overwrite: 'auto' },
              `>-${enterDuration * 0.2}`,
            ).to(
              light,
              { opacity: 0, duration: MOTION.action.lightFade, ease: 'power1.out', overwrite: 'auto' },
              '>-0.04',
            )
          }
        }
        const leave = () => {
          gsap.to(bar, { scaleX: 0, duration: MOTION.action.exit, ease: 'power1.in', overwrite: 'auto' })
          if (arrow) {
            gsap.to(arrow, { x: 0, duration: MOTION.action.exit, ease: 'power1.in', overwrite: 'auto' })
          }
          if (light) {
            gsap.to(light, {
              opacity: 0,
              duration: MOTION.action.exit,
              ease: 'power1.in',
              overwrite: 'auto',
              // Park it ready for the next hover, but only if no new sweep
              // started in the meantime (overwrite kills this tween then).
              onComplete: () => gsap.set(light, { x: 0, xPercent: -100 }),
            })
          }
        }

        el.addEventListener('mouseenter', enter)
        el.addEventListener('mouseleave', leave)
        el.addEventListener('focus', enter)
        el.addEventListener('blur', leave)
        return () => {
          el.removeEventListener('mouseenter', enter)
          el.removeEventListener('mouseleave', leave)
          el.removeEventListener('focus', enter)
          el.removeEventListener('blur', leave)
        }
      })

      return () => mm.revert()
    },
    { scope: ref, dependencies: [scheme, surface] },
  )

  return (
    <Link
      ref={ref}
      href={href}
      aria-label={ariaLabel}
      data-motion-action={scheme}
      className={[BASE, SCHEMES[`${scheme}-${surface}`], className ?? ''].join(' ')}
    >
      {scheme === 'sweep' ? (
        <span
          data-motion-fill=""
          aria-hidden="true"
          className="absolute inset-0 origin-left bg-indigo-800"
        />
      ) : null}
      {/* Whitelist item 6: 20% vermilion light over the fill / rule. The
          overflow wrapper keeps xPercent travel inside the button without
          clipping the focus outline on the link itself (UX-026). */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span data-motion-light="" className="action-hover-sweep absolute inset-0 block" />
      </span>
      <span className="relative flex items-center gap-2">
        {label}
        <span data-motion-arrow="" aria-hidden="true">
          →
        </span>
      </span>
      {scheme === 'underline' ? (
        <span
          data-motion-bar=""
          aria-hidden="true"
          className={`absolute bottom-0 left-0 h-px w-full origin-left ${BAR[surface]}`}
        />
      ) : null}
    </Link>
  )
}
