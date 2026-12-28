'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { useReducedMotion } from '@/lib/motion/reduced-motion'

const PREVIEW_DURATION_MS = 3000

type Props = {
  posterUrl?: string | null
  posterAlt: string
  videoUrl?: string | null
  priority?: boolean
}

export function ProjectCardMedia({
  posterUrl,
  posterAlt,
  videoUrl,
  priority = false,
}: Props) {
  const reduced = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [playing, setPlaying] = useState(false)
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(hover: none) and (pointer: coarse)')
    setIsTouch(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsTouch(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const stopPlay = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const v = videoRef.current
    if (v) {
      v.pause()
      v.currentTime = 0
    }
    setPlaying(false)
  }, [])

  const requestPlay = useCallback(() => {
    if (reduced || !videoUrl) return
    setPlaying(true)
    const v = videoRef.current
    if (v) {
      const tryPlay = () => {
        v.play().catch(() => setPlaying(false))
      }
      if (v.readyState >= 3) tryPlay()
      else {
        v.addEventListener('loadeddata', tryPlay, { once: true })
        v.load()
      }
    }
    timerRef.current = setTimeout(stopPlay, PREVIEW_DURATION_MS)
  }, [reduced, videoUrl, stopPlay])

  const toggleTap = useCallback(() => {
    if (playing) stopPlay()
    else requestPlay()
  }, [playing, requestPlay, stopPlay])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      const v = videoRef.current
      if (v) {
        v.pause()
        v.src = ''
      }
    }
  }, [])

  const hasVideo = Boolean(videoUrl) && !reduced

  return (
    <div
      className="relative h-full w-full bg-sumi-900"
      onMouseEnter={() => { if (!isTouch) requestPlay() }}
      onMouseLeave={() => { if (!isTouch) stopPlay() }}
      onPointerDown={(e) => {
        if (!reduced && videoUrl && isTouch) {
          e.preventDefault()
          toggleTap()
        }
      }}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={posterAlt}
          loading={priority ? 'eager' : 'lazy'}
          className={`h-full w-full object-contain transition-all duration-200 ease-[var(--ease-enter)] ${
            playing ? 'opacity-0 scale-[1.02]' : 'opacity-100 scale-100'
          }`}
        />
      ) : (
        <div aria-hidden="true" className="h-full w-full bg-sumi-700" />
      )}

      {hasVideo ? (
        <video
          ref={videoRef}
          src={videoUrl!}
          muted
          playsInline
          aria-hidden="true"
          preload="none"
          onError={() => setPlaying(false)}
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-[var(--ease-enter)] ${
            playing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : null}

      {playing && isTouch ? (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); stopPlay() }}
          className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center bg-sumi-900/80 text-indigo-300 transition-opacity duration-150 hover:bg-sumi-900"
          aria-label="暫停預覽"
        >
          <svg viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
            <rect x="3" y="2" width="3" height="12" />
            <rect x="10" y="2" width="3" height="12" />
          </svg>
        </button>
      ) : null}
    </div>
  )
}
