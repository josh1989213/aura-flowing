// src/components/StoryOverlay.tsx
// 左側固定文字欄：9-10 段短詩依 p 分段停格，末段轉為到店資訊紙卡（1+2 混合方案）。
// 所有 UI 字串走三語 locale，不硬編碼；地圖為抽象 SVG，無外部圖磚。

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { segmentIndex } from '../scene/progress'
import { cupScreenPolygon, rectCenterInsidePolygons, segmentSide } from '../scene/cameraPose'
import type { Dictionary, Locale } from '../i18n'

export type StoryOverlayProps = {
  p: number
  dict: Dictionary
  locale: Locale
  reducedMotion: boolean
}

const NBSP = '\u00A0'

/**
 * 第十七輪逐字拆分：en/es 以詞為單位（避免單詞中間斷行），zh-TW 逐字。
 * 空白轉 NBSP 防 span 塌陷；_segmenter 不可用時以 regex 詞彙切分兜底。
 */
type WordSegmenterCtor = new (
  locale: string,
  options?: { granularity?: string },
) => { segment: (text: string) => Iterable<{ segment: string }> }

function splitStoryText(text: string, locale: Locale): string[] {
  if (!text) return []
  if (locale !== 'zh-TW') {
    const Segmenter = (Intl as unknown as { Segmenter?: WordSegmenterCtor }).Segmenter
    if (Segmenter) {
      try {
        const segmenter = new Segmenter(locale, { granularity: 'word' })
        return Array.from(segmenter.segment(text), (seg) => seg.segment)
      } catch {
        /* 落入 regex 兜底 */
      }
    }
    return text.match(/\s+|\S+/g) ?? [text]
  }
  return Array.from(text)
}

function StoryText({ text, locale }: { text: string; locale: Locale }) {
  return (
    <>
      {splitStoryText(text, locale).map((token, i) => (
        <span key={i} className="story-char">{/^\s+$/.test(token) ? NBSP.repeat(token.length) : token}</span>
      ))}
    </>
  )
}

function useSwappedIndex(index: number, reducedMotion: boolean): { shown: number; phase: 'idle' | 'leaving' | 'entering' } {
  const [shown, setShown] = useState(index)
  const [phase, setPhase] = useState<'idle' | 'leaving' | 'entering'>('idle')

  useEffect(() => {
    if (reducedMotion || index === shown) return
    setPhase('leaving')
    // 離場 250ms 先淡完，再換句以 650ms 淡入（不重疊）
    const timer = window.setTimeout(() => {
      setShown(index)
      setPhase('entering')
    }, 250)
    return () => window.clearTimeout(timer)
  }, [index, shown, reducedMotion])

  useEffect(() => {
    if (phase !== 'entering') return
    const timer = window.setTimeout(() => setPhase('idle'), 650)
    return () => window.clearTimeout(timer)
  }, [phase])

  return { shown, phase }
}

function VisitMap({ alt, label }: { alt: string; label: string }) {
  return (
    <svg
      className="visit-map"
      viewBox="0 0 320 200"
      role="img"
      aria-label={alt}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{label}</title>
      <rect width="320" height="200" fill="#F5F0E1" />
      {/* 水平河帶 */}
      <path d="M0 112 C80 104 140 122 220 114 C265 110 295 106 320 112 L320 152 C280 146 240 154 190 154 C120 154 70 140 0 148 Z" fill="#D4C4A8" />
      <path d="M0 130 C90 124 160 140 240 134 C280 132 300 128 320 130" stroke="#78350F" strokeWidth="1" fill="none" opacity="0.45" />
      {/* 街廓線（左岸） */}
      <path d="M0 40 L320 40 M0 76 L320 76 M44 0 L44 112 M128 0 L128 112 M228 0 L228 112" stroke="#3B2618" strokeWidth="1" opacity="0.35" fill="none" />
      {/* 橋：呼應 B 高潮杯中出現過的橋 */}
      <rect x="146" y="102" width="28" height="58" fill="#F5F0E1" stroke="#3B2618" strokeWidth="1.5" />
      <path d="M150 108 L150 154 M170 108 L170 154" stroke="#78350F" strokeWidth="1" opacity="0.6" />
      {/* 露台圖釘 */}
      <path d="M96 96 L96 112" stroke="#92400E" strokeWidth="1.5" />
      <circle cx="96" cy="92" r="5" fill="#92400E" />
      <circle cx="96" cy="92" r="9" fill="none" stroke="#B5651D" strokeWidth="1" opacity="0.7" />
      <text x="18" y="182" fill="#78350F" fontFamily="monospace" fontSize="9" letterSpacing="1.5">
        {label.toUpperCase()}
      </text>
    </svg>
  )
}

export function StoryOverlay({ p, dict, locale, reducedMotion }: StoryOverlayProps) {
  const showVisit = reducedMotion || p >= 0.92
  const target = segmentIndex(p, dict.segments.length)
  const { shown, phase } = useSwappedIndex(target, reducedMotion || showVisit)
  const segment = dict.segments[shown]
  const axis = dict.axisLabels[segment.axis]
  const innerRef = useRef<HTMLDivElement>(null)
  const lineState = phase === 'leaving' ? ' story-line--leaving' : phase === 'entering' ? ' story-line--entering' : ''

  // 第十八輪：以字元中心點落在杯身/杯耳雙多邊形內判定（孔洞與杯口上方不誤判），直接 toggle class。
  // reduced-motion 時 p 被呼叫端固定為 0、多邊形不在文字區，自然全原色。
  useLayoutEffect(() => {
    const root = innerRef.current
    if (!root || showVisit) return
    const measure = () => {
      const polys = cupScreenPolygon(p, window.innerWidth, window.innerHeight)
      const chars = root.querySelectorAll<HTMLElement>('.story-char')
      chars.forEach((el) => {
        const r = el.getBoundingClientRect()
        const hit = r.width > 0 && r.height > 0 && rectCenterInsidePolygons(r, polys)
        el.classList.toggle('story-char--on-cup', hit)
      })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [p, shown, locale, phase, reducedMotion, showVisit])

  return (
    <div className="story-overlay">
      {showVisit ? (
        <section className="visit-card visit-card--visible" aria-label={dict.visit.title}>
          <p className="visit-card__title">{dict.visit.title}</p>
          <p className="visit-card__sub">{dict.visit.subtitle}</p>
          <div className="visit-card__grid">
            <div>
              <span className="visit-card__label">{dict.visit.place}</span>
              <p className="visit-card__address">{dict.visit.addressLine}</p>
            </div>
            <VisitMap alt={dict.visit.mapAlt} label={dict.visit.mapLabel} />
          </div>
          <div className="visit-card__phone">
            <div>
              <span className="visit-card__label">{dict.visit.phoneLabel}</span>
              <span className="visit-card__phone-number">{dict.visit.phoneDisplay}</span>
            </div>
            <span className="visit-card__fictional">{dict.visit.fictionalTag}</span>
          </div>
          <p className="visit-card__note">{dict.visit.note}</p>
        </section>
      ) : (
        <div ref={innerRef} className={`story-overlay__inner story-overlay__inner--${segmentSide(shown)}`} data-side={segmentSide(shown)}>
          <p className="story-time"><StoryText text={segment.time} locale={locale} /></p>
          <p className={`story-line${lineState}`} key={shown}><StoryText text={segment.line} locale={locale} /></p>
          <p className={`story-guide${lineState}`} key={`guide-${shown}`}><StoryText text={segment.guide} locale={locale} /></p>
          <p className="story-axis"><StoryText text={axis} locale={locale} /></p>
          <p className="disclaimer"><StoryText text={dict.disclaimer} locale={locale} /></p>
        </div>
      )}
    </div>
  )
}
