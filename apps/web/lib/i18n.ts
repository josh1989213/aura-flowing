import { routing, type Locale } from '@/i18n/routing'

export type { Locale }

export const LOCALES = routing.locales
export const DEFAULT_LOCALE = routing.defaultLocale

export function isLocale(value: string | undefined): value is Locale {
  return value === 'en' || value === 'zh-TW'
}

/**
 * Prefix a path for a locale: English is unprefixed, zh-TW lives under
 * /zh-TW (decideLogs/07). A query string, when present, is kept intact so
 * filter state survives locale switches.
 */
export function localeHref(locale: Locale, path: string): string {
  const [pathname, query] = path.split('?')
  const clean = pathname === '/' ? '' : pathname.replace(/^\/(en|zh-TW)(?=\/|$)/, '')
  const prefixed = locale === DEFAULT_LOCALE ? clean || '/' : `/zh-TW${clean || ''}`
  return query ? `${prefixed}?${query}` : prefixed
}

/** The other locale, for the two-way switcher. */
export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'zh-TW' : 'en'
}
