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

/**
 * Poster image that swaps to a 3-second video preview on hover (desktop) or
 * tap (mobile). The vermilion sweep (card-hover-sweep) lives on the parent
 * <Link> and is untouched here.
 *
 * Under prefers-reduced-motion the video never plays — only the poster shows.
 */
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
    console.debug('[ProjectCardMedia] requestPlay', { reduced, videoUrl, hasVideoRef: !!videoRef.current })
    if (reduced || !videoUrl) {
      console.debug('[ProjectCardMedia] requestPlay skipped', { reduced, videoUrl })
      return
    }
    setPlaying(true)
    const v = videoRef.current
    if (v) {
      const tryPlay = () => {
        v.play().catch((err) => {
          console.error('[ProjectCardMedia] play failed', err)
          setPlaying(false)
        })
      }
      if (v.readyState >= 3) {
        tryPlay()
      } else {
        v.addEventListener('loadeddata', tryPlay, { once: true })
        v.load()
      }
    }
    timerRef.current = setTimeout(stopPlay, PREVIEW_DURATION_MS)
  }, [reduced, videoUrl, stopPlay])

  const toggleTap = useCallback(() => {
    if (playing) {
      stopPlay()
    } else {
      requestPlay()
    }
  }, [playing, requestPlay, stopPlay])

  // Clean up on unmount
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
      className="relative h-full w-full"
      onMouseEnter={() => {
        console.debug('[ProjectCardMedia] mouseenter', { videoUrl, reduced })
        requestPlay()
      }}
      onMouseLeave={() => {
        stopPlay()
      }}
      onPointerDown={() => {
        if (!reduced && videoUrl) toggleTap()
      }}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={posterAlt}
          loading={priority ? 'eager' : 'lazy'}
          className={`h-full w-full object-cover transition-opacity duration-200 ease-[var(--ease-enter)] ${
            playing ? 'opacity-0' : 'opacity-100'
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
          preload="metadata"
          onError={(e) => {
            console.error('[ProjectCardMedia] video error', e)
            setPlaying(false)
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ease-[var(--ease-enter)] ${
            playing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : null}
    </div>
  )
}
