import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { CONSENT_KEY, LOCALE_COOKIE, getConsent, setConsent, setLocaleCookie } from './consent'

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
})
