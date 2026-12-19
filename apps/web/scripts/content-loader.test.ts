import { describe, expect, it } from 'vitest'

import { splitBody } from './content-loader.ts'

describe('splitBody', () => {
  it('returns the whole body as English when there is no zh marker', () => {
    expect(splitBody('English only.\n')).toEqual({ en: 'English only.', zh: '' })
  })

  it('splits English and zh-TW at the marker', () => {
    const result = splitBody('First.\n\n<!--:zh-TW-->\n\n第一段。\n')
    expect(result.en).toBe('First.')
    expect(result.zh).toBe('第一段。')
  })
})
