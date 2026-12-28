import React, { useEffect, useRef, useState } from 'react'
import { createProgressSource } from '../scene/progress'
import type { Dictionary } from '../i18n'

interface DaylightSpineProps {
  content: Dictionary['credentialsContent']
}

/**
 * 全頁宏觀日照縱軸：讀取與 TowerScene 相同的分段捲動進度 p，
 * 以左緣 1px 垂直軌道與 transform 游標視覺化 06:00 → 12:00 → 17:30。
 * 刻度按鈕只做段落跳轉，不控制設計師卡片的聚光。
 */
export const DaylightSpine: React.FC<DaylightSpineProps> = ({ content }) => {
  const trackRef = useRef<HTMLDivElement>(null)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const sync = () => track.style.setProperty('--spine-height', `${track.clientHeight}px`)
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(track)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const progress = createProgressSource()
    let raf = 0
    const update = () => {
      raf = 0
      track.style.setProperty('--spine-progress', String(progress.get()))
    }
    const schedule = () => {
      if (raf) return
      raf = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    update()
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  const jumpTo = (ratio: number) => {
    const progress = createProgressSource()
    window.scrollTo({ top: progress.scrollToProgress(ratio), behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <nav className={`daylight-spine${reduced ? ' daylight-spine--flat' : ''}`} aria-label={content.sunScaleLabel}>
      <div className="daylight-spine-track" ref={trackRef}>
        <span className="daylight-spine-marker" aria-hidden="true" />
        <div className="daylight-spine-ticks">
          {(['dawn', 'noon', 'dusk'] as const).map((key, idx) => (
            <button
              key={key}
              type="button"
              className="daylight-spine-tick"
              onClick={() => jumpTo(idx / 2)}
            >
              <span className="daylight-spine-tick-label" aria-hidden="true">
                {content.timeLabels[key]}
              </span>
              <span className="sr-only">{content.timeLabels[key]}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}

export default DaylightSpine
