'use client'

import { useId, useState } from 'react'

/**
 * Project card details (design-system/pages/works.md).
 *
 * The design idea is clamped to two lines by default; the expand button
 * reveals it in full plus the motion notes (what each interaction does).
 * Nothing is animated on purpose: the panel only swaps content, so there
 * is no height tween to fight the transform/opacity rule.
 */
export function ProjectCardDetails({
  designConcept,
  motionNotes,
  labels,
}: {
  designConcept: string
  motionNotes: { action: string; result: string }[]
  labels: { expand: string; collapse: string; design: string; motion: string }
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const hasMore = Boolean(designConcept) || motionNotes.length > 0

  return (
    <div className="mt-3">
      <div id={panelId}>
        {designConcept ? (
          <>
            <p className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500">
              {labels.design}
            </p>
            <p
              className={
                open
                  ? 'mt-2 text-[0.9375rem] leading-relaxed text-ink-300'
                  : 'mt-2 line-clamp-2 text-[0.9375rem] leading-relaxed text-ink-300'
              }
            >
              {designConcept}
            </p>
          </>
        ) : null}

        {open && motionNotes.length > 0 ? (
          <div className="mt-4 border-t border-sumi-600 pt-4">
            <p className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500">
              {labels.motion}
            </p>
            <ul className="mt-2 divide-y divide-sumi-600">
              {motionNotes.map((note, i) => (
                <li
                  key={i}
                  className="flex min-h-[36px] items-center gap-3 py-2 text-[0.875rem]"
                >
                  <span className="w-[6.5rem] shrink-0 font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-500">
                    {note.action}
                  </span>
                  <span aria-hidden="true" className="text-indigo-300">
                    →
                  </span>
                  <span className="text-ink-100">{note.result}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {hasMore ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="mt-3 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-indigo-300 underline underline-offset-4 hover:text-indigo-200"
        >
          {open ? labels.collapse : labels.expand}
        </button>
      ) : null}
    </div>
  )
}
