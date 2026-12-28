import React, { useEffect, useRef, useState } from 'react'
import chiefPortrait from '../assets/portraits/chief-sato.webp'
import specialistAPortrait from '../assets/portraits/specialist-a.webp'
import specialistBPortrait from '../assets/portraits/specialist-b.webp'
import {
  activeCardIllumination,
  exposureAt,
  exposureAzimuth,
  sunAt,
  type CredentialIllumination,
} from '../scene/sun'
import type { Dictionary } from '../i18n'

type Person = {
  name: string
  role: string
  portraitAlt: string
  credentials: string[]
}

interface CredentialsSectionProps {
  content: Dictionary['credentialsContent']
  title: string
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

const CARD_IDS = ['dawn', 'noon', 'dusk'] as const
const DEFAULT_INDEX = 1

/**
 * 設計師資質：聚光與時間軸解耦。
 * 曝光計（游標／觸控／方向鍵）＋釘選比較（點擊／Enter／Space）＋縮放；
 * 一切與捲動無關，第三張卡在視窗內即可被照亮。
 */
export const CredentialsSection: React.FC<CredentialsSectionProps> = ({ content, title }) => {
  const frameRefs = useRef<(HTMLDivElement | null)[]>([null, null, null])
  const rafRef = useRef(0)
  const dragRef = useRef<{ x: number; y: number } | null>(null)
  const [reduced, setReduced] = useState(false)
  const [canHover, setCanHover] = useState(true)
  const [activeIdx, setActiveIdx] = useState<number>(DEFAULT_INDEX)
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null)
  const [exposure, setExposure] = useState<number>(1)

  useEffect(() => {
    const sync = () => {
      frameRefs.current.forEach((frame) => {
        if (frame) frame.style.setProperty('--portrait-width', `${frame.clientWidth}px`)
      })
    }
    sync()
    const ro = new ResizeObserver(sync)
    frameRefs.current.forEach((frame) => {
      if (frame) ro.observe(frame)
    })
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mqHover = window.matchMedia('(hover: hover)')
    const sync = () => {
      setReduced(mqReduced.matches)
      setCanHover(mqHover.matches)
    }
    sync()
    mqReduced.addEventListener('change', sync)
    mqHover.addEventListener('change', sync)
    return () => {
      mqReduced.removeEventListener('change', sync)
      mqHover.removeEventListener('change', sync)
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const people: Person[] = [content.specialists[0], content.chief, content.specialists[1]]
  const portraits = [specialistAPortrait, chiefPortrait, specialistBPortrait]

  const baseIllumination: CredentialIllumination = reduced
    ? { dawn: 1, noon: 1, dusk: 1 }
    : activeCardIllumination(pinnedIdx ?? activeIdx)
  const baseWeights = [baseIllumination.dawn, baseIllumination.noon, baseIllumination.dusk]

  const handlePointerMove = (idx: number, e: React.PointerEvent<HTMLElement>) => {
    if (reduced) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pointerX = (e.clientX - rect.left) / Math.max(rect.width, 1)
    const pointerY = 1 - (e.clientY - rect.top) / Math.max(rect.height, 1)
    const next = exposureAt(pointerX, pointerY)
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      setActiveIdx(idx)
      setExposure(next)
    })
  }

  const handleGridLeave = () => {
    if (!canHover || reduced) return
    cancelAnimationFrame(rafRef.current)
    setActiveIdx(pinnedIdx ?? DEFAULT_INDEX)
    setExposure(1)
  }

  const togglePin = (idx: number) => {
    if (reduced) return
    setPinnedIdx(pinnedIdx === idx ? null : idx)
    setActiveIdx(idx)
    setExposure(1)
  }

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLElement>) => {
    if (reduced) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      togglePin(idx)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      setActiveIdx(idx)
      setExposure(clamp01(exposure + (e.key === 'ArrowRight' ? 0.1 : -0.1)))
    } else if (e.key === 'Escape' && pinnedIdx !== null) {
      e.preventDefault()
      setPinnedIdx(null)
    }
  }

  return (
    <section
      className="demo-section credentials-section section-scrim-horizontal"
      data-daylight-anchor="credentials"
      id="credentials"
      aria-label={title}
    >
      <h2 className="credentials-heading">{title}</h2>

      <div className="credentials-grid" onMouseLeave={handleGridLeave}>
        {people.map((person, idx) => {
          const isPinned = !reduced && pinnedIdx === idx
          const isActive = !reduced && (activeIdx === idx || isPinned)
          const cardExposure = reduced ? 1 : isPinned ? 1 : activeIdx === idx ? exposure : 0
          const weight = reduced
            ? 1
            : Math.max(baseWeights[idx], isActive ? 0.15 + cardExposure * 0.85 : 0)
          const azimuth = exposureAzimuth(idx, cardExposure)
          const warmth = reduced ? 0 : sunAt((azimuth + 60) / 120, 0).warmth
          const sign = azimuth >= 0 ? '+' : '-'
          const readout = `EXPOSURE ${Math.round(cardExposure * 100)
            .toString()
            .padStart(3, ' ')}% / AZIMUTH ${sign}${Math.abs(Math.round(azimuth))
            .toString()
            .padStart(2, '0')}°`
          return (
            <article
              key={person.name + idx}
              className={`credentials-card${idx === 1 ? ' credentials-card--chief' : ''}${reduced ? ' credentials-card--flat' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={isPinned}
              data-active={isActive ? 'true' : 'false'}
              data-pinned={isPinned ? 'true' : 'false'}
              style={{
                '--illumination': String(weight.toFixed(3)),
                '--sun-warmth': String(warmth.toFixed(3)),
                '--pointer-exposure': String(cardExposure.toFixed(3)),
              } as React.CSSProperties}
              onMouseEnter={() => {
                if (canHover && !reduced) {
                  setActiveIdx(idx)
                  setExposure(1)
                }
              }}
              onFocus={() => {
                if (!reduced) {
                  setActiveIdx(idx)
                  setExposure(1)
                }
              }}
              onPointerDown={(e) => {
                if (!reduced) dragRef.current = { x: e.clientX, y: e.clientY }
              }}
              onPointerMove={(e) => handlePointerMove(idx, e)}
              onClick={(e) => {
                const start = dragRef.current
                dragRef.current = null
                if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) return
                togglePin(idx)
              }}
              onKeyDown={(e) => handleKeyDown(idx, e)}
            >
              <div className="credentials-portrait-frame" ref={(el) => { frameRefs.current[idx] = el }}>
                <img
                  src={portraits[idx]}
                  alt={person.portraitAlt}
                  width={480}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="credentials-portrait"
                />
                <span className="credentials-warm-glow" aria-hidden="true" />
                <span className="credentials-exposure-line" aria-hidden="true" />
              </div>
              <div className="credentials-meta">
                <span className="credentials-time">{content.timeLabels[CARD_IDS[idx]]}</span>
                <h3 className="credentials-name">{person.name}</h3>
                <p className="credentials-role">{person.role}</p>
                <ul className="credentials-list">
                  {person.credentials.map((item) => (
                    <li key={item} className="credentials-item">{item}</li>
                  ))}
                </ul>
                <div className="credentials-readout-row">
                  <span className="credentials-exposure-readout">{readout}</span>
                  {isPinned && <span className="credentials-pinned-label">PINNED</span>}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default CredentialsSection
