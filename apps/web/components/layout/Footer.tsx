import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
import type { Setting } from '@/payload-types'

import { LocaleSwitch } from './LocaleSwitch'

/**
 * Footer (MASTER.md 7.3, design-system/pages/home.md section 06).
 *
 * Copyright, legal links, locale switch and social links. It reads
 * `Settings` when the data is available, and degrades to the copyright line
 * alone when it is not (fresh environment before seeding).
 *
 * Terms and privacy are linked here only, never in the primary nav: they
 * are reference pages, not part of the pitch.
 */
function socialLinks(settings: Setting | null) {
  return (settings?.socialLinks ?? []).filter((link) => link.url)
}

export async function Footer({ settings }: { settings: Setting | null }) {
  const t = await getTranslations('footer')
  const year = new Date().getFullYear()
  const links = socialLinks(settings)

  return (
    <footer className="border-t border-sumi-600 px-4 py-8 md:px-12" data-surface="light">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-6 bg-paper text-sumi-text">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-sumi-secondary">
          {t('copyright', { year })}
        </p>

        <div className="flex flex-wrap items-center gap-6">
          <nav aria-label={t('legal')} className="flex items-center gap-4">
            <Link
              href="/terms"
              className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-800 hover:underline"
            >
              {t('terms')}
            </Link>
            <Link
              href="/privacy"
              className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-800 hover:underline"
            >
              {t('privacy')}
            </Link>
          </nav>

          {links.length > 0 ? (
            <nav aria-label={t('links')} className="flex items-center gap-4">
              {links.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-800 hover:underline"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          ) : null}

          <div className="flex items-center gap-3" aria-label={t('langSwitch')}>
            <LocaleSwitch surface="light" />
          </div>
        </div>
      </div>
    </footer>
  )
}
