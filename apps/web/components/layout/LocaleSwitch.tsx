'use client'

import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

import { useLocale, useTranslations } from 'next-intl'

import { localeHref, type Locale } from '@/lib/i18n'
import { setLocaleCookie } from '@/lib/consent'

/**
 * Locale switch (decideLogs/07, UX-019: switching keeps the current path).
 *
 * The path and query string are carried over so `/works?industry=saas`
 * becomes `/zh-TW/works?industry=saas`. The current locale is indigo-200 on
 * dark surfaces; the other one is muted with a hairline vermilion underline
 * (MASTER.md 3.4 whitelist item 5).
 *
 * A plain anchor, not next/link: switching locale changes the whole
 * document (messages, lang attribute), so a full navigation is correct.
 */
type LocaleSwitchProps = {
  surface?: 'dark' | 'light'
  className?: string
}

function LocaleSwitchInner({ surface = 'dark', className }: LocaleSwitchProps) {
  const locale = useLocale() as Locale
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const t = useTranslations('locale')

  const query = searchParams.toString()
  const path = query ? `${pathname}?${query}` : pathname

  const styles =
    surface === 'light'
      ? {
          current: 'text-indigo-800',
          other:
            'text-sumi-secondary underline decoration-vermilion decoration-1 underline-offset-4 hover:text-sumi-text',
          divider: 'bg-border-on-light',
        }
      : {
          current: 'text-indigo-200',
          other:
            'text-ink-500 underline decoration-vermilion decoration-1 underline-offset-4 hover:text-ink-300',
          divider: 'bg-sumi-600',
        }

  const item = (target: Locale, current: boolean) => (
    <a
      key={target}
      href={localeHref(target, path)}
      lang={target}
      hrefLang={target}
      aria-current={current ? 'true' : undefined}
      // Keep NEXT_LOCALE in step with the click, otherwise the root redirect
      // in middleware would send an English click back to /zh-TW. The helper
      // is a no-op unless the visitor accepted the consent banner.
      onClick={() => setLocaleCookie(target)}
      className={[
        'font-mono text-[0.75rem] uppercase tracking-[0.16em] transition-colors duration-200',
        current ? styles.current : styles.other,
      ].join(' ')}
    >
      {t(target)}
    </a>
  )

  return (
    <div
      className={['flex items-center gap-3', className ?? ''].join(' ')}
      aria-label={t('label')}
    >
      {item('en', locale === 'en')}
      <span aria-hidden="true" className={`h-4 w-px ${styles.divider}`} />
      {item('zh-TW', locale === 'zh-TW')}
    </div>
  )
}

export function LocaleSwitch(props: LocaleSwitchProps) {
  // useSearchParams needs a Suspense boundary during static rendering.
  return (
    <Suspense fallback={<div className={props.className} />}>
      <LocaleSwitchInner {...props} />
    </Suspense>
  )
}
