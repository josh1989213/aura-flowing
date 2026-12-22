import { describe, expect, it } from 'vitest'

import { groupLines, splitIntoUnits, splitWords } from './mask-lines'

describe('splitWords', () => {
  it('drops whitespace and keeps word order', () => {
    expect(splitWords('Ink  indigo flow')).toEqual(['Ink', 'indigo', 'flow'])
  })

  it('keeps CJK runs as single tokens', () => {
    expect(splitWords('墨藍流間')).toEqual(['墨藍流間'])
  })
})

describe('splitIntoUnits', () => {
  it('splits Han text one character per unit', () => {
    expect(splitIntoUnits('墨藍流')).toEqual([
      { text: '墨', mask: true },
      { text: '藍', mask: true },
      { text: '流', mask: true },
    ])
  })

  it('sticks punctuation to the previous Han character', () => {
    expect(splitIntoUnits('間、滲。').map((u) => u.text)).toEqual(['間、', '滲。'])
  })

  it('keeps Latin words whole with their punctuation', () => {
    expect(splitIntoUnits('a story, told')).toEqual([
      { text: 'a', mask: true },
      { text: ' ', mask: false },
      { text: 'story,', mask: true },
      { text: ' ', mask: false },
      { text: 'told', mask: true },
    ])
  })

  it('keeps apostrophes inside a Latin word', () => {
    expect(splitIntoUnits("don't").map((u) => u.text)).toEqual(["don't"])
  })

  it('folds whitespace runs into one unmasked unit', () => {
    const units = splitIntoUnits('墨  藍')
    expect(units).toEqual([
      { text: '墨', mask: true },
      { text: '  ', mask: false },
      { text: '藍', mask: true },
    ])
  })

  it('handles mixed CJK and Latin without losing characters', () => {
    const text = '用 GSAP 做動效'
    const units = splitIntoUnits(text)
    expect(units.map((u) => u.text).join('')).toBe(text)
    expect(units.filter((u) => u.mask).map((u) => u.text)).toEqual(['用', 'GSAP', '做', '動', '效'])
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
