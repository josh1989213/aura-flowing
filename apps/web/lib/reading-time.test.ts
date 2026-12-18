import { describe, expect, it } from 'vitest'

import { countWords, readingTime } from './reading-time'

describe('countWords', () => {
  it('counts Latin words one each', () => {
    expect(countWords('one two three')).toBe(3)
  })

  it('counts each CJK glyph as two words', () => {
    expect(countWords('中文測試')).toBe(8)
  })

  it('mixes both scripts', () => {
    expect(countWords('use GSAP 做動效')).toBe(2 + 3 * 2)
  })

  it('ignores punctuation-only input', () => {
    expect(countWords('   ，。  ')).toBe(0)
  })
})

describe('readingTime', () => {
  it('never returns less than one minute', () => {
    expect(readingTime('')).toBe(1)
    expect(readingTime('hi')).toBe(1)
  })

  it('rounds up', () => {
    // 231 Latin words -> 2 minutes at 230 wpm
    const text = Array.from({ length: 231 }, () => 'w').join(' ')
    expect(readingTime(text)).toBe(2)
  })

  it('grows with content', () => {
    const short = 'short text'
    const long = Array.from({ length: 700 }, () => 'w').join(' ')
    expect(readingTime(long)).toBeGreaterThan(readingTime(short))
  })
})
