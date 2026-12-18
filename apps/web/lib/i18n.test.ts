import { describe, expect, it } from 'vitest'

import { isLocale, localeHref, otherLocale } from './i18n'

describe('localeHref', () => {
  it('leaves English paths unprefixed', () => {
    expect(localeHref('en', '/works')).toBe('/works')
    expect(localeHref('en', '/')).toBe('/')
  })

  it('prefixes zh-TW paths', () => {
    expect(localeHref('zh-TW', '/works')).toBe('/zh-TW/works')
    expect(localeHref('zh-TW', '/')).toBe('/zh-TW')
  })

  it('preserves the query string', () => {
    expect(localeHref('zh-TW', '/works?industry=saas')).toBe('/zh-TW/works?industry=saas')
    expect(localeHref('en', '/zh-TW/works?industry=saas')).toBe('/works?industry=saas')
  })

  it('is idempotent when the path already carries a prefix', () => {
    expect(localeHref('en', '/zh-TW/blog')).toBe('/blog')
    expect(localeHref('zh-TW', '/zh-TW/blog')).toBe('/zh-TW/blog')
  })

  it('does not strip a prefix-like segment', () => {
    expect(localeHref('en', '/endless')).toBe('/endless')
  })
})

describe('isLocale', () => {
  it('accepts the two configured locales', () => {
    expect(isLocale('en')).toBe(true)
    expect(isLocale('zh-TW')).toBe(true)
  })

  it('rejects everything else', () => {
    expect(isLocale('fr')).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })
})

describe('otherLocale', () => {
  it('toggles', () => {
    expect(otherLocale('en')).toBe('zh-TW')
    expect(otherLocale('zh-TW')).toBe('en')
  })
})
