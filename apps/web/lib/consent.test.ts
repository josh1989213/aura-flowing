import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  analyticsAllowed,
  CONSENT_EVENT,
  CONSENT_KEY,
  LOCALE_COOKIE,
  getConsent,
  setConsent,
  setLocaleCookie,
} from './consent'

function clearCookies() {
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim()
    if (name) document.cookie = `${name}=; path=/; max-age=0`
  }
}

describe('consent', () => {
  beforeEach(() => {
    window.localStorage.clear()
    clearCookies()
  })

  afterEach(() => {
    window.localStorage.clear()
    clearCookies()
  })

  it('starts undecided', () => {
    expect(getConsent()).toBeNull()
  })

  it('round-trips both decisions and ignores unknown values', () => {
    setConsent('accepted')
    expect(getConsent()).toBe('accepted')
    window.localStorage.setItem(CONSENT_KEY, 'maybe')
    expect(getConsent()).toBeNull()
  })

  it('does not write the locale cookie before a decision', () => {
    expect(setLocaleCookie('zh-TW')).toBe(false)
    expect(document.cookie).not.toContain(LOCALE_COOKIE)
  })

  it('does not write the locale cookie when only necessary storage was allowed', () => {
    setConsent('necessary')
    expect(setLocaleCookie('zh-TW')).toBe(false)
    expect(document.cookie).not.toContain(LOCALE_COOKIE)
  })

  it('writes NEXT_LOCALE after acceptance', () => {
    setConsent('accepted')
    expect(setLocaleCookie('zh-TW')).toBe(true)
    expect(document.cookie).toContain(`${LOCALE_COOKIE}=zh-TW`)
  })

  it('only allows analytics tags after an explicit acceptance', () => {
    expect(analyticsAllowed(null)).toBe(false)
    expect(analyticsAllowed('necessary')).toBe(false)
    expect(analyticsAllowed('accepted')).toBe(true)
  })

  it('announces every decision so analytics can react immediately', () => {
    const listener = vi.fn()
    window.addEventListener(CONSENT_EVENT, listener)
    setConsent('accepted')
    setConsent('necessary')
    window.removeEventListener(CONSENT_EVENT, listener)

    expect(listener).toHaveBeenCalledTimes(2)
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe('accepted')
    expect((listener.mock.calls[1][0] as CustomEvent).detail).toBe('necessary')
  })
})
