import type { Locale } from './i18n'

/**
 * Cookie consent (runs/decisions/2026-12-18-static-layout.md, A+C decision).
 *
 * The only cookie this site sets is NEXT_LOCALE, which remembers the chosen
 * language. It is written exclusively after the visitor accepted the banner:
 * before that, nothing is stored beyond this consent flag itself, and the
 * flag lives in localStorage so no cookie exists before a decision.
 *
 * Values:
 *   accepted  - the language cookie may be written
 *   necessary - only strictly necessary storage; no language cookie
 */
export const CONSENT_KEY = 'aura-consent'
export const LOCALE_COOKIE = 'NEXT_LOCALE'

export type Consent = 'accepted' | 'necessary'

/**
 * Fired on window whenever the visitor makes (or changes) a decision.
 * Analytics listens for this instead of polling localStorage, so the tag
 * loads in the same interaction that granted consent.
 */
export const CONSENT_EVENT = 'aura-consent-change'

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

export function getConsent(): Consent | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(CONSENT_KEY)
    return value === 'accepted' || value === 'necessary' ? value : null
  } catch {
    // Storage can be blocked (private mode, disabled cookies): behave as
    // undecided rather than crashing the page.
    return null
  }
}

export function setConsent(value: Consent): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CONSENT_KEY, value)
  } catch {
    // Nothing to persist to; the banner simply reappears next visit.
  }
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: value }))
}

/**
 * Whether marketing/analytics tags may load. Only the explicit "accepted"
 * decision counts; "necessary" and "undecided" both mean no.
 */
export function analyticsAllowed(value: Consent | null): boolean {
  return value === 'accepted'
}

/**
 * Writes NEXT_LOCALE when (and only when) the visitor accepted.
 * Returns true if the cookie was written, so callers can be tested without
 * inspecting document.cookie.
 */
export function setLocaleCookie(locale: Locale): boolean {
  if (typeof document === 'undefined') return false
  if (getConsent() !== 'accepted') return false
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`
  return true
}
