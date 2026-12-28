import { describe, expect, it } from 'vitest'

import en from '../../messages/en.json'
import zhTW from '../../messages/zh-TW.json'

describe('origin dictionary keys', () => {
  it('keeps the same origin keys in both locales with non-empty strings', () => {
    const enKeys = Object.keys(en.origin).sort()
    expect(enKeys).toEqual(Object.keys(zhTW.origin).sort())
    expect(enKeys).toEqual(['demoLink', 'inspirationLink', 'label', 'projectLink'])
    for (const key of enKeys) {
      expect(en.origin[key as keyof typeof en.origin].trim().length).toBeGreaterThan(0)
      expect(zhTW.origin[key as keyof typeof zhTW.origin].trim().length).toBeGreaterThan(0)
    }
  })
})
