import { describe, expect, it } from 'vitest'

import { asBoolean, asList, asString, parseFrontmatter } from './frontmatter'

describe('parseFrontmatter', () => {
  it('returns an empty map when there is no frontmatter', () => {
    expect(parseFrontmatter('# Just markdown')).toEqual({ data: {}, body: '# Just markdown' })
  })

  it('parses scalars, quoted values, inline lists and block lists', () => {
    const source = [
      '---',
      'title: Hello world',
      'quoted: "with: colon"',
      'featured: true',
      'tags: [gsap, three.js]',
      'authors:',
      '  - josh',
      '  - guest',
      '---',
      'Body text',
    ].join('\n')

    const { data, body } = parseFrontmatter(source)
    expect(data.title).toBe('Hello world')
    expect(data.quoted).toBe('with: colon')
    expect(data.tags).toEqual(['gsap', 'three.js'])
    expect(data.authors).toEqual(['josh', 'guest'])
    expect(body).toBe('Body text')
  })

  it('normalizes CRLF input', () => {
    const { data, body } = parseFrontmatter('---\r\ntitle: x\r\n---\r\nline\r\n')
    expect(data.title).toBe('x')
    expect(body).toBe('line\n')
  })
})

describe('frontmatter helpers', () => {
  it('reads the first value of a list', () => {
    expect(asString(['a', 'b'])).toBe('a')
    expect(asString(undefined)).toBeUndefined()
  })

  it('normalizes lists', () => {
    expect(asList('one')).toEqual(['one'])
    expect(asList(['one', 'two'])).toEqual(['one', 'two'])
    expect(asList(undefined)).toEqual([])
  })

  it('parses booleans without treating "false" as truthy', () => {
    expect(asBoolean('true')).toBe(true)
    expect(asBoolean('yes')).toBe(true)
    expect(asBoolean('false')).toBe(false)
    expect(asBoolean(undefined, true)).toBe(true)
  })
})
