'use client'

import { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'

import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

export type FaqItem = { question: string; answer: React.ReactNode; plainAnswer: string }

/**
 * AEO-safe Q&A groups ("permeate", MASTER 6.0).
 *
 * Every answer is rendered into the initial HTML by the server. GSAP only
 * animates opacity and a small y offset when the visitor opens a question;
 * reduced motion skips the tween entirely while keeping all answers visible
 * and operable by keyboard. The plain answer text passed alongside the node
 * is the single source for FAQPage JSON-LD.
 */
export function FaqAccordion({
  id,
  label,
  items,
  answerLabel,
}: {
  id: string
  label: string
  items: FaqItem[]
  answerLabel: string
}) {
  const [open, setOpen] = useState<Record<number, boolean>>({})
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (reduced || !root.current) return
      const panels = root.current.querySelectorAll<HTMLElement>('[data-faq-answer]')
      const tweens: gsap.core.Tween[] = []
      panels.forEach((panel) => {
        const isOpen = panel.dataset.open === 'true'
        tweens.push(
          gsap.fromTo(
            panel,
            { opacity: isOpen ? 0 : 1, y: isOpen ? 12 : 0 },
            {
              opacity: 1,
              y: 0,
              duration: isOpen ? MOTION.enter : MOTION.exit,
              ease: isOpen ? 'expo.out' : 'power1.in',
              overwrite: true,
            },
          ),
        )
      })
      return () => tweens.forEach((tween) => tween.kill())
    },
    { dependencies: [open, reduced], scope: root },
  )

  return (
    <section id={id} aria-labelledby={`${id}-label`} className="border-t border-border-on-light">
      <h2
        id={`${id}-label`}
        className="mt-10 font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800"
      >
        {label}
      </h2>
      <div ref={root}>
        {items.map((item, index) => {
          const isOpen = Boolean(open[index])
          const panelId = `${id}-answer-${index}`
          const buttonId = `${id}-question-${index}`
          return (
            <div key={item.question} className="border-b border-border-on-light">
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen((prev) => ({ ...prev, [index]: !prev[index] }))}
                  className="flex w-full items-start justify-between gap-6 py-6 text-left font-serif text-[1.125rem] leading-[1.5] text-sumi-text hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-800 md:text-[1.25rem]"
                >
                  <span>{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="mt-1 shrink-0 font-mono text-[0.875rem] text-indigo-800"
                  >
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                data-faq-answer
                data-open={isOpen ? 'true' : 'false'}
                className={`px-0 pb-6 text-[1rem] leading-[1.85] text-sumi-secondary ${
                  isOpen ? 'block' : 'hidden'
                }`}
              >
                <span className="sr-only">{answerLabel}: </span>
                {item.answer}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
