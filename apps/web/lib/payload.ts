import config from '@payload-config'
import { getPayload } from 'payload'

import type { Locale } from '@/i18n/routing'

/**
 * Local API access (AGENTS.md: REST and Local only, no GraphQL).
 *
 * Pages run on the server inside the Worker, so the Local API avoids a
 * round trip through HTTP. `getPayload` memoizes the instance per request.
 */
export async function getPayloadClient() {
  return getPayload({ config })
}

/** Payload speaks 'zh-TW' / 'en'; our routes use the same codes. */
export function toPayloadLocale(locale: Locale) {
  return locale
}

/** Resolve a relationship field that may be a bare id or a populated doc. */
export function populated<T extends { id: number }>(value: T | number | null | undefined): T | null {
  return typeof value === 'object' && value !== null ? value : null
}
