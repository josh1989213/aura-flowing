import { describe, expect, it } from 'vitest'
import { dictionaries, isLocale, locales } from './index'

const flatten = (obj: Record<string, unknown>, prefix = ''): Record<string, unknown> => {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key
    if (Array.isArray(value)) {
      out[full] = value
    } else if (value && typeof value === 'object') {
      Object.assign(out, flatten(value as Record<string, unknown>, full))
    } else {
      out[full] = value
    }
  }
  return out
}

describe('architecture-studio locale dictionaries', () => {
  it('has identical key sets across all three locales with non-empty values', () => {
    const en = flatten(dictionaries.en as unknown as Record<string, unknown>)
    const keys = Object.keys(en).sort()
    expect(keys.length).toBeGreaterThan(20)

    for (const locale of locales) {
      const dict = flatten(dictionaries[locale] as unknown as Record<string, unknown>)
      expect(Object.keys(dict).sort()).toEqual(keys)
      for (const key of keys) {
        const value = dict[key]
        if (Array.isArray(value)) {
          expect(value.length, `${locale}.${key}`).toBeGreaterThan(0)
          for (const item of value) {
            expect(typeof item, `${locale}.${key}`).toBe('string')
            expect((item as string).trim(), `${locale}.${key}`).not.toBe('')
          }
        } else {
          expect(typeof value, `${locale}.${key}`).toBe('string')
          expect((value as string).trim(), `${locale}.${key}`).not.toBe('')
        }
      }
    }
  })

  it('validates unknown locale values', () => {
    expect(isLocale('en')).toBe(true)
    expect(isLocale('zh-TW')).toBe(true)
    expect(isLocale('ja')).toBe(true)
    expect(isLocale('fr')).toBe(false)
    expect(isLocale(null)).toBe(false)
  })
})
