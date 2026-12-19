import { describe, expect, it } from 'vitest'

import { groupLines, splitWords } from './mask-lines'

describe('splitWords', () => {
  it('drops whitespace and keeps word order', () => {
    expect(splitWords('Ink  indigo flow')).toEqual(['Ink', 'indigo', 'flow'])
  })

  it('keeps CJK runs as single tokens', () => {
    expect(splitWords('墨藍流間')).toEqual(['墨藍流間'])
  })
})

describe('groupLines', () => {
  it('groups words into fixed-size lines', () => {
    expect(groupLines('a b c d e', 2)).toEqual([['a', 'b'], ['c', 'd'], ['e']])
  })

  it('falls back to one word per line for a non-positive size', () => {
    expect(groupLines('a b', 0)).toEqual([['a'], ['b']])
  })
})
