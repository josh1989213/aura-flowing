import { describe, expect, it } from 'vitest'

import { inspirationOriginHref } from './origin'

describe('inspirationOriginHref', () => {
  it('maps matched English articles to their inspiration note', () => {
    expect(inspirationOriginHref('posts', 'principle-card-stack', 'en')).toBe(
      '/inspiration/card-stack-3d',
    )
    expect(inspirationOriginHref('posts', 'ink-ring-to-seal', 'en')).toBe(
      '/inspiration/ring-to-ink',
    )
    expect(inspirationOriginHref('inspirations', 'dusk-visibility', 'en')).toBe(
      '/inspiration/dusk-visibility',
    )
  })

  it('maps matched Chinese articles to the Chinese inspiration slug', () => {
    expect(inspirationOriginHref('posts', '服務理念卡牌', 'zh-TW')).toBe(
      '/inspiration/卡片堆疊3D',
    )
    expect(inspirationOriginHref('inspirations', '塔體微轉影子掃動', 'zh-TW')).toBe(
      '/inspiration/塔體微轉影子掃動',
    )
  })

  it('falls back to the inspiration library root for unmatched or missing slugs', () => {
    expect(inspirationOriginHref('posts', 'payload-on-workers', 'en')).toBe('/inspiration')
    expect(inspirationOriginHref('posts', '朱色光掃', 'zh-TW')).toBe('/inspiration')
    expect(inspirationOriginHref('posts', null, 'en')).toBe('/inspiration')
  })
})
