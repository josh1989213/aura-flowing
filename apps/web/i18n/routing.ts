import { defineRouting } from 'next-intl/routing'

/**
 * Locale routing (decideLogs/07-i18n-routing.md).
 *
 * English is the default and carries no prefix; zh-TW lives under /zh-TW.
 * `as-needed` is exactly that policy: the default locale is unprefixed.
 */
export const routing = defineRouting({
  locales: ['en', 'zh-TW'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // URL is the only source of truth. The NEXT_LOCALE cookie is read by our
  // own middleware for `/` only, and only after the visitor consented.
  localeDetection: false,
  // Without this next-intl still writes NEXT_LOCALE from Accept-Language,
  // which would be a cookie before consent.
  localeCookie: false,
})

export type Locale = (typeof routing.locales)[number]
