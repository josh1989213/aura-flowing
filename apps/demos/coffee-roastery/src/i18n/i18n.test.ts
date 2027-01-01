import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import zhTW from './locales/zh-TW.json'
import es from './locales/es.json'

// 簡體專用字集：繁簡不同形、且繁體絕不會出現的字（掃描 zh-TW 全部字串）。
// 「只」不在禁列——副詞用法繁體即寫「只」（如「只剩」），誤改量詞「隻」反而錯誤。
const SIMPLIFIED_ONLY = '赶个这为们时还过进远运迈边达关发国龙门见头现长间问题经义风飞乐东车马鸟鱼鸭爱坚买卖乱'
const SIMPLIFIED_SET = new Set(SIMPLIFIED_ONLY)

function collectStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(collectStrings)
  if (value && typeof value === 'object') return Object.values(value).flatMap(collectStrings)
  return []
}

describe('i18n segments and visit', () => {
  it('uses es instead of ja and covers all three marketing axes in every locale', () => {
    for (const dict of [en, zhTW, es]) {
      expect(dict.segments.length).toBeGreaterThanOrEqual(9)
      expect(dict.segments.length).toBeLessThanOrEqual(10)
      const axes = new Set(dict.segments.map((s) => s.axis))
      expect(axes).toEqual(new Set(['scenery', 'coffee', 'stopped']))
      expect(dict.segments[0].time).toBe('15:30')
      expect(dict.segments[dict.segments.length - 1].time).toBe('17:00')
      expect(dict.visit.title).toBe('Esquerra del Riu')
      expect(dict.visit.phoneDisplay).toContain('555')
      expect(dict.visit.note.length).toBeGreaterThan(0)
    }
    expect(es.affordanceHint.length).toBeGreaterThan(0)
  })

  it('every segment carries plain-language guide copy in all locales', () => {
    for (const dict of [en, zhTW, es]) {
      expect(dict.segments).toHaveLength(10)
      for (const seg of dict.segments) {
        expect(typeof (seg as { guide?: unknown }).guide).toBe('string')
        expect(((seg as { guide?: string }).guide ?? '').trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('zh-TW contains no simplified-only glyphs (regression guard)', () => {
    const all = collectStrings(zhTW).join('')
    const offenders = [...new Set([...all].filter((ch) => SIMPLIFIED_SET.has(ch)))]
    expect(offenders).toEqual([])
    // 「只剩」之「只」為副詞，繁體正確寫法，守衛不得誤禁
    expect(all).toContain('只剩')
  })
})
