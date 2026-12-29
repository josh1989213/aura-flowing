'use client'

import { useEffect, useRef, useState } from 'react'

import { useReducedMotion } from '@/lib/motion/reduced-motion'

export type MakerSignatureCopy = {
  makerLabel: string
  makerTitle: string
  makerLead: string
  makerAiLead: string
  makerCaption: string
  makerPlay: string
  makerReplay: string
  makerReduced: string
  makerPortraitAlt: string
  makerStrokes: Record<string, { title: string; body: string }>
}

const STROKE_KEYS = ['year', 'aquarius', 'cs', 'experience', 'tools'] as const
const PORTRAIT_VIDEO = '/api/media/file/maker-portrait.mp4'
const PORTRAIT_POSTER = '/api/media/file/maker-portrait.webp'

/**
 * Five strokes + one signature (home.md section 02, UX-031).
 *
 * The 2-second peace-sign portrait has no timeline to explore, so it is not
 * scrubbed or looped: opening all five strokes plays it once as a stamp, and
 * the visitor can choose to replay. Reduced motion shows the poster and all
 * five strokes expanded, with no animation or video.
 */
export function MakerSignature({ t }: { t: MakerSignatureCopy }) {
  const reduced = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [open, setOpen] = useState<boolean[]>(() => STROKE_KEYS.map(() => false))
  const [videoFailed, setVideoFailed] = useState(false)
  const [hasAutoPlayed, setHasAutoPlayed] = useState(false)
  const [hasManuallyPlayed, setHasManuallyPlayed] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)

  const allOpen = open.every(Boolean)
  const canPlay = !reduced && !videoFailed
  const showCenterSeal = canPlay && !isPlaying && (hasEnded || !hasAutoPlayed)

  const playPortrait = () => {
    const v = videoRef.current
    if (!v) return
    setHasManuallyPlayed(true)
    setHasAutoPlayed(true)
    setHasEnded(false)
    setIsPlaying(true)
    v.currentTime = 0
    v.play().catch(() => setVideoFailed(true))
  }

  /** Autoplay only once all five strokes are visible; manual play takes precedence. */
  useEffect(() => {
    if (!canPlay || !allOpen || hasAutoPlayed || hasManuallyPlayed || videoFailed) return
    const v = videoRef.current
    if (!v) return
    setHasAutoPlayed(true)
    setIsPlaying(true)
    v.play().catch(() => setVideoFailed(true))
  }, [canPlay, allOpen, hasAutoPlayed, hasManuallyPlayed, videoFailed])

  /** Release the media element when the section unmounts. */
  useEffect(() => {
    const v = videoRef.current
    return () => v?.pause()
  }, [canPlay])

  const toggle = (index: number) => {
    setOpen((prev) => prev.map((value, i) => (i === index ? !value : value)))
  }

  const onStrokeKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!reduced) toggle(index)
    }
  }

  return (
    <section
      id="maker"
      data-motion="current"
      className="scroll-mt-16 border-t border-sumi-600 px-4 py-24 md:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
          <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
            02 /
          </span>
          {t.makerLabel}
        </h2>

        <h3 className="mt-8 max-w-[40em] font-serif text-[length:var(--type-h2)] leading-[1.2] tracking-[-0.02em] text-ink-100">
          {t.makerTitle}
        </h3>
        <p className="mt-6 max-w-[40em] text-[1rem] leading-[1.85] text-ink-300 line-break-strict">
          {t.makerLead}
        </p>
        <p className="mt-6 max-w-[40em] border-l border-indigo-300 pl-6 text-[1rem] leading-[1.85] text-ink-100 line-break-strict">
          {t.makerAiLead}
        </p>

        <div className="mt-16 grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-10">
          {/* Left five columns: the portrait window and its one-time signature. */}
          <div className="order-2 md:order-1 md:col-span-5">
            <div className="border border-sumi-600 bg-sumi-800">
              <div className="relative aspect-[9/16] w-full overflow-hidden">
                <img
                  src={PORTRAIT_POSTER}
                  alt={t.makerPortraitAlt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                {canPlay ? (
                    <video
                      ref={videoRef}
                      src={PORTRAIT_VIDEO}
                      autoPlay={false}
                      muted={true}
                      playsInline
                      preload="metadata"
                      aria-hidden="true"
                      onError={() => setVideoFailed(true)}
                      onPlay={() => setIsPlaying(true)}
                      onEnded={(e) => {
                        e.currentTarget.pause()
                        setIsPlaying(false)
                        setHasEnded(true)
                      }}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                ) : null}
                {showCenterSeal ? (
                  <button
                    type="button"
                    onClick={playPortrait}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        playPortrait()
                      }
                    }}
                    aria-label={hasEnded ? t.makerReplay : t.makerPlay}
                    className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center border border-indigo-300 bg-sumi-900/70 text-indigo-300 transition-opacity duration-200 ease-[var(--ease-enter)] hover:border-indigo-200 hover:text-indigo-200"
                  >
                    {hasEnded ? (
                      <svg
                        viewBox="0 0 24 24"
                        width="24"
                        height="24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                        aria-hidden="true"
                      >
                        <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                        <path d="M20 4v5h-5" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        width="24"
                        height="24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    )}
                  </button>
                ) : null}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
                {t.makerCaption}
              </p>
              {canPlay && hasAutoPlayed ? (
                <button
                  type="button"
                  onClick={playPortrait}
                  className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-300 underline underline-offset-4 transition-opacity duration-200 ease-[var(--ease-enter)] hover:text-indigo-200"
                >
                  {t.makerReplay}
                </button>
              ) : reduced ? (
                <p className="font-mono text-[0.6875rem] tracking-[0.08em] text-ink-500">
                  {t.makerReduced}
                </p>
              ) : null}
            </div>
          </div>

          {/* Right seven columns: five strokes as a ruled definition list. */}
          <div className="order-1 md:order-2 md:col-span-7">
            <dl className="border-t border-sumi-600">
              {STROKE_KEYS.map((key, i) => {
                const stroke = t.makerStrokes[key]
                const isOpen = reduced || open[i]
                const panelId = `maker-stroke-${key}`
                return (
                  <div key={key} className="border-b border-sumi-600">
                    <dt>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => !reduced && toggle(i)}
                        onKeyDown={(e) => onStrokeKeyDown(i, e)}
                        className={`group flex w-full items-baseline gap-6 px-4 py-6 text-left transition-colors duration-200 ease-[var(--ease-enter)] ${
                          isOpen
                            ? 'bg-indigo-800 text-ink-100'
                            : 'text-ink-100 hover:bg-sumi-800'
                        }`}
                      >
                        <span
                          className={`font-mono text-[0.75rem] ${
                            isOpen ? 'text-ink-300' : 'text-indigo-300'
                          }`}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="font-serif text-[1.5rem] leading-tight">
                          {stroke.title}
                        </span>
                        <span
                          aria-hidden="true"
                          className="ml-auto origin-left scale-x-0 h-px w-16 bg-indigo-200 transition-transform duration-500 ease-[var(--ease-enter)] group-hover:scale-x-100"
                          style={isOpen ? { transform: 'scaleX(1)' } : undefined}
                        />
                      </button>
                    </dt>
                    {isOpen ? (
                      <dd
                        id={panelId}
                        className="px-4 pb-6 pt-4 max-w-[40em] text-[0.9375rem] leading-[1.85] text-ink-300 line-break-strict"
                      >
                        {stroke.body}
                      </dd>
                    ) : null}
                  </div>
                )
              })}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
