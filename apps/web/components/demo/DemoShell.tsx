'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

/**
 * Fullscreen demo shell (design-system/pages/demo.md).
 *
 * The toolbar is hidden by default and slides in when the pointer reaches
 * the top edge of the screen; it retracts after two seconds of inactivity.
 * The loading indicator is a 1px vermilion ring, the only vermilion on this
 * page (whitelist item 4) and a deliberate exception to "no decorative
 * loops" because it is functional feedback.
 *
 * The iframe fades in when the demo posts { type: 'ready' } or after a
 * timeout, so a demo that does not implement the contract still becomes
 * usable.
 */
type DemoShellProps = {
  title: string
  demoUrl: string
  /** Fallback for the back button when there is no history. */
  showcaseHref: string
  available: boolean
}

const FADE_MS = 250
const TOOLBAR_HIDE_MS = 2000

export function DemoShell({ title, demoUrl, showcaseHref, available }: DemoShellProps) {
  const t = useTranslations('demo')
  const router = useRouter()
  const frameRef = useRef<HTMLIFrameElement>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [toolbarVisible, setToolbarVisible] = useState(false)
  const [ready, setReady] = useState(!available)

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.data && typeof event.data === 'object' && event.data.type === 'ready') {
        setReady(true)
      }
    }
    window.addEventListener('message', onMessage)
    // Survival timeout: never keep the ring forever.
    const fallback = setTimeout(() => setReady(true), 6000)
    return () => {
      window.removeEventListener('message', onMessage)
      clearTimeout(fallback)
    }
  }, [])

  useEffect(() => {
    function scheduleHide() {
      if (hideTimer.current) clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setToolbarVisible(false), TOOLBAR_HIDE_MS)
    }

    function onMove(event: PointerEvent) {
      if (event.clientY <= 64) {
        setToolbarVisible(true)
        scheduleHide()
      }
    }

    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (hideTimer.current) clearTimeout(hideTimer.current)
    }
  }, [])

  function goBack() {
    if (window.history.length > 1) router.back()
    else router.push(showcaseHref)
  }

  async function enterFullscreen() {
    const frame = frameRef.current
    if (!frame) return
    if (document.fullscreenElement) await document.exitFullscreen()
    else await frame.requestFullscreen?.()
  }

  return (
    <div className="relative h-dvh w-full bg-sumi-900 text-ink-100" style={{ colorScheme: 'dark' }}>
      <div
        className={[
          'absolute inset-x-0 top-0 z-[var(--z-nav)] flex h-12 items-center justify-between gap-4 border-b border-sumi-600 px-4',
          'transition-transform duration-150 ease-[var(--ease-exit)]',
          toolbarVisible ? 'translate-y-0' : '-translate-y-full',
        ].join(' ')}
        style={{ backgroundColor: 'rgba(10,10,10,0.7)', backdropFilter: 'blur(8px)' }}
      >
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={goBack}
            className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-300 hover:text-indigo-300"
          >
            ← {t('back')}
          </button>
          <span className="truncate font-serif text-[0.9375rem] text-ink-100">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={enterFullscreen}
            className="px-3 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-300 hover:text-indigo-300"
          >
            ⛶ {t('fullscreen')}
          </button>
          {available ? (
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-300 hover:text-indigo-300"
            >
              ↗ {t('openTab')}
            </a>
          ) : null}
        </div>
      </div>

      {available ? (
        <iframe
          ref={frameRef}
          src={demoUrl}
          title={title}
          className="h-dvh w-full border-0 transition-opacity"
          style={{ opacity: ready ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
          onLoad={() => setReady(true)}
        />
      ) : (
        <div className="flex h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
          <p className="max-w-[48ch] text-[1rem] leading-[1.85] text-ink-300">{t('unavailable')}</p>
          <a
            href={showcaseHref}
            className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-300 underline underline-offset-4"
          >
            {t('viewShowcase')} →
          </a>
        </div>
      )}

      {available && !ready ? (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          role="status"
          aria-label={t('loading')}
        >
          <span className="demo-loader block h-10 w-10 animate-spin rounded-full border border-vermilion border-r-transparent" />
        </div>
      ) : null}
    </div>
  )
}
