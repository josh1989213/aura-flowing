'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { MOTION } from '@/lib/motion/config'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import { Seal } from '../ui/Seal'
import { Button } from '../ui/Button'
import { LocaleSwitch } from './LocaleSwitch'

/**
 * Navigation shell — MASTER.md 7.3.
 *
 * Fixed to the top, translucent ink with a blur (the only permitted use of
 * backdrop blur: it is a floating layer, not a card). Left: AF seal and
 * wordmark. Middle: primary routes. Right: locale switch then the WhatsApp
 * call to action.
 *
 * `Link` comes from next-intl's navigation so hrefs carry the locale prefix
 * (English unprefixed, zh-TW under /zh-TW).
 *
 * The mobile panel is portalled to <body> on purpose. The header carries a
 * backdrop-filter, and a filtered element becomes the containing block for
 * position: fixed descendants (CSS Filter Effects). Rendered inside the
 * header, the full-screen panel would collapse into the 64px header strip
 * and its text would overlap the page underneath.
 */
const NAV_ITEMS = [
  { key: 'work', href: '/works' },
  { key: 'inspiration', href: '/inspiration' },
  { key: 'blog', href: '/blog' },
  { key: 'faq', href: '/faq' },
  { key: 'about', href: '/#maker' },
  { key: 'contact', href: '/#cta' },
] as const

export function Nav({ whatsappHref }: { whatsappHref?: string }) {
  const t = useTranslations('nav')
  const reduced = useReducedMotion()

  // `open` keeps the panel mounted (it outlives the exit tween);
  // `expanded` is the logical state exposed through aria.
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  // The portal target only exists in the browser; gate on mount so the
  // server and the first client render agree.
  const [mounted, setMounted] = useState(false)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => setMounted(true), [])

  const openMenu = useCallback(() => {
    setOpen(true)
    setExpanded(true)
  }, [])

  const closeMenu = useCallback(
    (restoreFocus = true) => {
      setExpanded(false)
      if (restoreFocus) triggerRef.current?.focus()

      const panel = panelRef.current
      if (!panel || reduced) {
        setOpen(false)
        return
      }
      // Exit is always shorter than enter (MASTER 6.1): power1.in, MOTION.exit
      gsap.to(panel, {
        opacity: 0,
        duration: MOTION.exit,
        ease: 'power1.in',
        onComplete: () => setOpen(false),
      })
    },
    [reduced],
  )

  // Background scroll lock while the panel is up.
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  // Escape closes; focus moves into the panel on open.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu()
    }
    document.addEventListener('keydown', onKeyDown)
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, closeMenu])

  // Entrance: ink bleeding down the screen — verb "permeate" (MASTER 6.0).
  // The panel fades in while each item rises out of an overflow-hidden mask
  // (yPercent, not a px shift: the mask needs the item's full height). The
  // stagger is wider than MOTION.stagger so the sequence is legible; the
  // whole entrance lands at about 0.7s, the MASTER upper bound.
  // Only opacity and transform; reduced motion shows the panel immediately.
  useGSAP(
    () => {
      const panel = panelRef.current
      if (!open || !panel || reduced) return

      const items = panel.querySelectorAll<HTMLElement>('[data-menu-item]')
      const timeline = gsap
        .timeline()
        .fromTo(
          panel,
          { opacity: 0 },
          { opacity: 1, duration: MOTION.enter, ease: 'expo.out' },
        )
        .fromTo(
          items,
          { yPercent: 100 },
          {
            yPercent: 0,
            duration: MOTION.enter,
            ease: 'expo.out',
            stagger: 0.06,
          },
          '-=0.4',
        )

      return () => {
        timeline.kill()
      }
    },
    { dependencies: [open, reduced] },
  )

  return (
    <header
      className="nav-shell fixed inset-x-0 top-0 z-[var(--z-nav)] border-b border-sumi-600"
      style={{ backgroundColor: 'rgba(10,10,10,0.85)', backdropFilter: 'blur(8px)' }}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-12">
        <Link href="/" className="flex items-center gap-3" aria-label={t('home')}>
          <Seal size={44} />
          <span className="font-serif text-[0.9375rem] tracking-[0.08em] text-ink-100 md:text-[1rem]">
            AURA <span className="text-ink-300">FLOWING</span>
          </span>
        </Link>

        <nav aria-label={t('primary')} className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-300 transition-colors duration-200 ease-[var(--ease-enter)] hover:text-indigo-300"
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <LocaleSwitch className="hidden md:flex" />

          {whatsappHref ? (
            <Button
              variant="primary"
              surface="dark"
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex"
            >
              WhatsApp
            </Button>
          ) : (
            <Link href="/#cta" className="hidden md:inline-flex">
              <Button variant="primary" surface="dark" tabIndex={-1}>
                WhatsApp
              </Button>
            </Link>
          )}

          <button
            ref={triggerRef}
            type="button"
            onClick={() => (open ? closeMenu() : openMenu())}
            aria-expanded={expanded}
            aria-controls="mobile-menu"
            aria-label={t('menu')}
            className="flex h-11 w-11 items-center justify-center text-ink-100 md:hidden"
          >
            {/* Three rules: the outer two cross into an X, the middle one
                collapses. Only transform changes. */}
            <span aria-hidden="true" className="relative block h-4 w-6">
              <span
                className={`absolute left-0 top-0 h-px w-6 bg-current transition-transform duration-200 ease-[var(--ease-enter)] ${
                  expanded ? 'translate-y-[7.5px] rotate-45' : ''
                }`}
              />
              <span
                className={`absolute left-0 top-[7.5px] h-px w-6 bg-current transition-transform duration-200 ease-[var(--ease-enter)] ${
                  expanded ? 'scale-x-0' : ''
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 h-px w-6 bg-current transition-transform duration-200 ease-[var(--ease-enter)] ${
                  expanded ? '-translate-y-[7.5px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {mounted &&
        open &&
        createPortal(
          <div
            id="mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('menu')}
            data-motion="permeate"
            className="fixed inset-x-0 bottom-0 top-16 z-[var(--z-menu)] flex flex-col overflow-y-auto bg-sumi-900/85 px-6 py-8 md:hidden"
          >
            <nav aria-label={t('primary')} className="flex flex-col">
              {NAV_ITEMS.map((item, i) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => closeMenu(false)}
                  className="border-b border-sumi-600 py-4 font-serif text-[1.5rem] text-ink-100"
                >
                  <span className="block overflow-hidden">
                    <span data-menu-item className="block">
                      <span className="mr-3 font-mono text-[0.75rem] text-indigo-300">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {t(item.key)}
                    </span>
                  </span>
                </Link>
              ))}
            </nav>

            <div className="mt-8 overflow-hidden">
              <div data-menu-item className="flex items-center justify-between">
                <LocaleSwitch />
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300"
                  >
                    WhatsApp
                  </a>
                ) : (
                  <Link
                    href="/#cta"
                    onClick={() => closeMenu(false)}
                    className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300"
                  >
                    WhatsApp
                  </Link>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </header>
  )
}
