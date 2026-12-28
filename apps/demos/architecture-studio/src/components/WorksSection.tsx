// @vitest-environment jsdom
import React, { useEffect, useRef, useState } from 'react'
import AxonometricView from './AxonometricView'
import { WORK_ASSETS, WORKS_IMAGE_HEIGHT, WORKS_IMAGE_WIDTH } from '../data/works'
import type { Dictionary } from '../i18n'

interface WorksSectionProps {
  content: Dictionary['worksContent']
  title: string
}

const ENTER_MS = 500
const EXIT_MS = 200

/**
 * Selected Works: harbour drawer / focus zoom (option B).
 * Six pixel-art buildings in a 3x2 grid; selecting one promotes it to the
 * spotlight while the other five recede, revealing the fictional location,
 * project name and structural concept. Motion is strictly transform/opacity.
 */
export const WorksSection: React.FC<WorksSectionProps> = ({ content, title }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const [reduced, setReduced] = useState(false)
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([])
  const closingRef = useRef(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (openIdx === null) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setOpenIdx((cur) => (cur === null ? null : (cur + 1) % WORK_ASSETS.length))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setOpenIdx((cur) => (cur === null ? null : (cur - 1 + WORK_ASSETS.length) % WORK_ASSETS.length))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openIdx])

  const close = () => {
    const idx = openIdx
    if (closingRef.current) return
    closingRef.current = true
    setOpenIdx(null)
    window.setTimeout(() => {
      closingRef.current = false
      if (idx !== null) triggerRefs.current[idx]?.focus()
    }, reduced ? 0 : EXIT_MS)
  }

  const toggle = (idx: number) => {
    if (openIdx === idx) close()
    else setOpenIdx(idx)
  }

  const transition = reduced
    ? 'none'
    : `transform ${openIdx === null ? EXIT_MS : ENTER_MS}ms cubic-bezier(0.16, 1, 0.3, 1), opacity ${openIdx === null ? EXIT_MS : ENTER_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`

  const active = openIdx === null ? null : content.projects[openIdx]

  return (
    <section
      className="demo-section works-section section-scrim-horizontal"
      data-daylight-anchor="works"
      style={{ borderTop: '2px solid var(--concrete-800)' }}
    >
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '2rem' }}>{title}</h2>

      <div
        className={`works-grid${openIdx === null ? '' : ' works-grid--focused'}`}
        data-open={openIdx === null ? 'false' : 'true'}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '2rem' }}
      >
        {WORK_ASSETS.map((work, idx) => {
          const project = content.projects[idx]
          const isOpen = openIdx === idx
          const isReceded = openIdx !== null && !isOpen
          return (
            <div
              key={work.slug}
              className={`works-slot${isOpen ? ' works-slot--open' : ''}${isReceded ? ' works-slot--receded' : ''}`}
              style={{
                opacity: reduced || !isReceded ? 1 : 0.35,
                transform: reduced
                  ? 'none'
                  : isOpen
                    ? 'scale(1.04) translateY(-6px)'
                    : 'scale(1) translateY(0px)',
                transition,
              }}
            >
              <AxonometricView className={isOpen ? 'works-axo--open' : ''}>
                <button
                  ref={(el) => { triggerRefs.current[idx] = el }}
                  type="button"
                  className="works-card"
                  aria-expanded={isOpen}
                  aria-pressed={isOpen}
                  aria-label={`${project.name} — ${project.location}`}
                  onClick={() => toggle(idx)}
                >
                  <img
                    src={work.image}
                    alt={project.imageAlt}
                    width={WORKS_IMAGE_WIDTH}
                    height={WORKS_IMAGE_HEIGHT}
                    loading="lazy"
                    decoding="async"
                    className="works-image"
                  />
                  <div className="works-meta">
                    <div className="works-meta-row">
                      <span className="works-meta-label">{content.locationLabel}</span>
                      <span className="works-meta-value">{project.location}</span>
                    </div>
                    <div className="works-meta-row">
                      <span className="works-meta-label">{content.nameLabel}</span>
                      <span className="works-meta-value works-name">{project.name}</span>
                    </div>
                  </div>
                  <span className="works-marker" aria-hidden="true" />
                </button>
              </AxonometricView>
            </div>
          )
        })}
      </div>

      {active && openIdx !== null && (
        <div className="works-drawer" role="region" aria-label={active.name}>
          <div className="works-drawer-rule" aria-hidden="true" />
          <div className="works-drawer-head">
            <span className="works-drawer-index">{content.indexLabel.replace('{n}', String(openIdx + 1))}</span>
            <div className="works-drawer-controls">
              <button type="button" className="works-control" onClick={() => setOpenIdx((openIdx - 1 + WORK_ASSETS.length) % WORK_ASSETS.length)}>
                {content.previous}
              </button>
              <button type="button" className="works-control" onClick={() => setOpenIdx((openIdx + 1) % WORK_ASSETS.length)}>
                {content.next}
              </button>
              <button type="button" className="works-control" onClick={close}>
                {content.close}
              </button>
            </div>
          </div>
          <p className="works-drawer-concept">
            <span className="works-drawer-concept-label">{content.conceptLabel}：</span>
            {active.concept}
          </p>
        </div>
      )}
    </section>
  )
}

export default WorksSection
