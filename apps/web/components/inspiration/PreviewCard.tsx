'use client'

import { useEffect, useRef } from 'react'

import { MAX_PREVIEW_MS } from '@/lib/preview-arbiter'

import { usePreview } from './PreviewContext'
import { getDemo } from './registry'

/**
 * One card on the wall. It owns no animation state: it reports hover / tap
 * and visibility to the arbiter and renders the demo only while it is the
 * single active preview.
 *
 * A card that is not active renders its static poster, which is also the
 * permanent state under reduced motion or save-data.
 */
export function PreviewCard({
  id,
  inlineKey,
  posterUrl,
  posterAlt,
  children,
}: {
  id: string
  inlineKey: string | null
  posterUrl?: string | null
  posterAlt: string
  children: React.ReactNode
}) {
  const {
    activeId,
    disabled,
    coarsePointer,
    request,
    release,
    toggleTap,
    tappedId,
    observe,
    runKey,
  } = usePreview()
  const element = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = element.current
    if (!el || disabled) return
    return observe(id, el)
  }, [id, disabled, observe])

  const active = activeId === id && !disabled
  const Demo = active && inlineKey ? getDemo(inlineKey) : null
  const tapped = tappedId === id

  return (
    <div
      ref={element}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') request(id)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') release(id)
      }}
      onPointerDown={() => {
        if (coarsePointer) toggleTap(id)
      }}
      className="group relative block h-full w-full text-left"
    >
      <div className="relative aspect-[16/10] overflow-hidden border border-sumi-600 bg-sumi-800">
        {Demo ? (
          <Demo preview budgetMs={MAX_PREVIEW_MS} runKey={runKey} />
        ) : posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Payload media on R2
          <img
            src={posterUrl}
            alt={posterAlt}
            loading="lazy"
            className="h-full w-full object-cover opacity-80 transition-opacity duration-200 ease-[var(--ease-enter)] group-hover:opacity-100"
          />
        ) : (
          <div aria-hidden="true" className="h-full w-full bg-sumi-800" />
        )}

        {coarsePointer && inlineKey && !disabled ? (
          <span className="absolute bottom-2 right-2 font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-300">
            {tapped ? '■' : '▶'}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  )
}
