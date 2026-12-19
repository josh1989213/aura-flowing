'use client'

import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'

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
 * (English unprefixed, zh-TW under /zh-TW). The mobile menu is a static
 * disclosure for now; GSAP handles it in P4.
 */
const NAV_ITEMS = [
  { key: 'work', href: '/works' },
  { key: 'blog', href: '/blog' },
  { key: 'about', href: '/about' },
  { key: 'contact', href: '/contact' },
] as const

export function Nav({ whatsappHref }: { whatsappHref?: string }) {
  const t = useTranslations('nav')

  return (
    <header
      className="nav-shell fixed inset-x-0 top-0 z-[var(--z-nav)] border-b border-sumi-600"
      style={{ backgroundColor: 'rgba(10,10,10,0.85)', backdropFilter: 'blur(8px)' }}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-12">
        <Link href="/" className="flex items-center gap-3" aria-label={t('home')}>
          <Seal size={44} />
          <span className="font-serif text-[1rem] tracking-[0.08em] text-ink-100">AURA</span>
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
            <Link href="/contact" className="hidden md:inline-flex">
              <Button variant="primary" surface="dark" tabIndex={-1}>
                WhatsApp
              </Button>
            </Link>
          )}

          <details className="md:hidden">
            <summary
              className="flex h-11 w-11 cursor-pointer list-none items-center justify-center text-ink-100"
              aria-label={t('menu')}
            >
              <span className="sr-only">{t('menu')}</span>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </summary>
            <div className="fixed inset-0 top-16 z-[var(--z-menu)] flex flex-col bg-sumi-900 px-6 py-8 md:hidden">
              {NAV_ITEMS.map((item, i) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="border-b border-sumi-600 py-4 font-serif text-[1.5rem] text-ink-100"
                >
                  <span className="mr-3 font-mono text-[0.75rem] text-indigo-300">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {t(item.key)}
                </Link>
              ))}
              <div className="mt-8 flex items-center justify-between">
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
                    href="/contact"
                    className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300"
                  >
                    WhatsApp
                  </Link>
                )}
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  )
}
