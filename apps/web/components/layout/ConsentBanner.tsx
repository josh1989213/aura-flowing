'use client'

import { useEffect, useState } from 'react'

import { useLocale, useTranslations } from 'next-intl'

import { getConsent, setConsent, setLocaleCookie } from '@/lib/consent'
import type { Locale } from '@/lib/i18n'

import { Button } from '@/components/ui/Button'

/**
 * Cookie consent bar (AURA style: paper surface, 1px rule, no radius or
 * shadow). The only cookie this site writes is NEXT_LOCALE, and only after
 * "Accept"; "Necessary only" keeps the choice in localStorage and writes
 * nothing else.
 *
 * Rendered only after mount: localStorage is unavailable during SSR, and a
 * server-rendered banner would flash for visitors who already decided.
 * It is a region, not a modal: no focus trap, nothing is blocked behind it.
 */
export function ConsentBanner() {
  const t = useTranslations('consent')
  const locale = useLocale() as Locale
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(getConsent() === null)
  }, [])

  if (!visible) return null

  const decide = (value: 'accepted' | 'necessary') => {
    setConsent(value)
    if (value === 'accepted') setLocaleCookie(locale)
    setVisible(false)
  }

  return (
    <div
      role="region"
      aria-label={t('label')}
      data-surface="light"
      className="fixed inset-x-0 bottom-0 z-[var(--z-overlay)] border-t border-sumi-600 bg-paper text-sumi-text"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-12">
        <p className="max-w-[60ch] text-sm leading-[1.85]">{t('body')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button surface="light" variant="secondary" onClick={() => decide('necessary')}>
            {t('necessary')}
          </Button>
          <Button surface="light" onClick={() => decide('accepted')}>
            {t('accept')}
          </Button>
        </div>
      </div>
    </div>
  )
}
