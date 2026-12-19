'use client'

import { useEffect, useRef } from 'react'

import { useReducedMotion } from '@/lib/motion/reduced-motion'

import { Seal } from './Seal'

type SealStampProps = {
  href: string
  /** Accessible name for the link, from the locale messages. */
  label: string
  className?: string
}

/** Dispatched by InkScene once the ink has fully gathered on the stamp. */
export const SEAL_CONVERGED_EVENT = 'ink:seal-converged'

/** If the ink never reports, press anyway (three.js failed, or no shader). */
const FALLBACK_MS = 1200
/** With a live shader, only guard against it never converging. */
const SHADER_FALLBACK_MS = 5000

/**
 * The AF seal as an interactive stamp (home.md section 06).
 *
 * It links to WhatsApp and presses itself in like a real stamp: the ink
 * gathers underneath first (InkScene dispatches SEAL_CONVERGED_EVENT), then
 * the seal lands with a slight overshoot. A fallback timer presses it on
 * narrow screens where the shader never runs, and a longer one guards
 * against a shader that never reports.
 *
 * The animation runs on an inner span through the Web Animations API, so the
 * link's focus ring and hit area are never transformed and nothing is written
 * to the attributes React hydrates. Reduced motion shows the seal at rest.
 *
 * data-seal-anchor is read by the ink shader to pull the blot into this spot.
 */
export function SealStamp({ href, label, className }: SealStampProps) {
  const linkRef = useRef<HTMLAnchorElement>(null)
  const markRef = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const mark = markRef.current
    const link = linkRef.current
    if (!mark || !link || reduced) return

    // Held at the first keyframe until the ink has gathered.
    const press = mark.animate(
      [
        // Seal already tilts itself by -3deg, so the outer wrapper animates
        // the press only and ends straight: rotating here too would double it.
        { opacity: 0, transform: 'scale(1.6) rotate(-11deg)' },
        { opacity: 1, transform: 'scale(0.96) rotate(1deg)', offset: 0.7 },
        { opacity: 1, transform: 'scale(1) rotate(0deg)' },
      ],
      {
        duration: 420,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'both',
      },
    )
    press.pause()

    let done = false
    let fallback = 0
    const play = () => {
      if (done) return
      done = true
      window.clearTimeout(fallback)
      press.play()
    }

    const onConverged = () => play()
    window.addEventListener(SEAL_CONVERGED_EVENT, onConverged)

    // Only start the fallback clock once the stamp is actually on screen.
    // With a live ink layer the seal must wait for the ink to gather; without
    // one (narrow screen, reduced motion) it presses after a short beat.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || fallback) continue
          observer.disconnect()
          const hasInk = document.querySelector('[data-ink-layer]') !== null
          fallback = window.setTimeout(play, hasInk ? SHADER_FALLBACK_MS : FALLBACK_MS)
        }
      },
      { threshold: 0.6 },
    )
    observer.observe(link)

    return () => {
      window.clearTimeout(fallback)
      window.removeEventListener(SEAL_CONVERGED_EVENT, onConverged)
      observer.disconnect()
      press.cancel()
    }
  }, [reduced])

  return (
    <a
      ref={linkRef}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      data-seal-anchor
      className={[
        'inline-block',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300',
        className ?? '',
      ].join(' ')}
    >
      <span ref={markRef} className="inline-block transition-transform duration-200 ease-out hover:scale-105 active:scale-95">
        <Seal size={52} />
      </span>
    </a>
  )
}
