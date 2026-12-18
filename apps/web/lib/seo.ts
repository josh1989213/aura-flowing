import type { Metadata } from 'next'

import { LOCALES, DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

/**
 * Canonical + hreflang (decideLogs/07).
 *
 * Canonical points at the current locale's own URL, not at English:
 * both locales are meant to be indexed, they should not compete.
 * x-default points at the default locale.
 *
 * The host comes from NEXT_PUBLIC_SITE_URL at build time; on a preview
 * deployment without it, alternates are omitted rather than pointing at
 * localhost.
 */
export function siteUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL
  return raw ? raw.replace(/\/$/, '') : null
}

export function localePath(locale: Locale, path: string): string {
  const clean = path === '/' ? '' : path
  return locale === DEFAULT_LOCALE ? clean || '/' : `/zh-TW${clean}`
}

export function alternates(locale: Locale, path: string): Metadata['alternates'] {
  const base = siteUrl()
  if (!base) return undefined

  const languages: Record<string, string> = {}
  for (const l of LOCALES) languages[l] = `${base}${localePath(l, path)}`
  languages['x-default'] = `${base}${localePath(DEFAULT_LOCALE, path)}`

  return { canonical: `${base}${localePath(locale, path)}`, languages }
}
