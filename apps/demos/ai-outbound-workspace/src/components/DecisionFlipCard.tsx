import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import type { DecisionCard } from '../domain/decision-card'

const REDUCED_MOTION =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const HOLD_MS = 2500

/** 3D blueprint flip card presented after a human approval decision. */
export function DecisionFlipCard({ card, onDone }: { card: DecisionCard | null; onDone: () => void }) {
  const [visible, setVisible] = useState<DecisionCard | null>(card)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    if (!card) {
      setVisible(null)
      return
    }
    setVisible(card)
    const el = cardRef.current
    let exitTween: gsap.core.Tween | null = null
    const tl = REDUCED_MOTION ? null : gsap.timeline()

    if (tl && el) {
      tl.fromTo(
        el,
        { rotateX: -72, z: -60, scale: 0.88, opacity: 0 },
        { rotateX: 0, z: 0, scale: 1, opacity: 1, duration: 0.52, ease: 'power3.out' }
      )
    }

    const timer = window.setTimeout(() => {
      if (tl && el) {
        exitTween = gsap.to(el, {
          rotateX: 28,
          z: -30,
          scale: 0.94,
          opacity: 0,
          duration: 0.24,
          ease: 'power2.in',
          onComplete: () => {
            setVisible(null)
            doneRef.current()
          },
        })
      } else {
        setVisible(null)
        doneRef.current()
      }
    }, HOLD_MS)

    return () => {
      window.clearTimeout(timer)
      tl?.kill()
      exitTween?.kill()
    }
  }, [card])

  if (!visible) return null

  return (
    <div className="decision-flip-stage" data-testid="decision-flip-card" aria-live="polite">
      <div ref={cardRef} className={`decision-flip-card tone-${visible.tone}`}>
        <div className="flip-head">
          <span className="flip-badge">{visible.badge}</span>
          <span className="flip-code">DECISION · BLUEPRINT</span>
        </div>
        <div className="flip-rule" />
        <div className="flip-title">{visible.title}</div>
        <div className="flip-detail">{visible.detail}</div>
      </div>
    </div>
  )
}
