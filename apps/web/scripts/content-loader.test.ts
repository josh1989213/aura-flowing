import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { loadInspirations, loadProjects, loadTags, splitBody } from './content-loader.ts'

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

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'aura-content-'))
  for (const [path, contents] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, contents, 'utf8')
  }
  return root
}

describe('loadTags', () => {
  it('parses slug | title | parent rows and skips comments and blanks', () => {
    const root = fixture({
      'content/tags.md': [
        '# shared tag dictionary',
        'gsap | GSAP |',
        'scrolltrigger | ScrollTrigger | gsap',
        'shaders | Shaders | three.js',
        '',
        'malformed row',
      ].join('\n'),
    })
    expect(loadTags(root)).toEqual([
      { slug: 'gsap', title: 'GSAP' },
      { slug: 'scrolltrigger', title: 'ScrollTrigger', parent: 'gsap' },
      { slug: 'shaders', title: 'Shaders', parent: 'three.js' },
    ])
  })

  it('returns an empty list when the file does not exist', () => {
    expect(loadTags(fixture({}))).toEqual([])
  })
})

describe('loadInspirations', () => {
  it('reads frontmatter, stack and related, and splits the bilingual body', () => {
    const root = fixture({
      'content/inspirations/ring-to-ink.md': [
        '---',
        'title: Ring to ink',
        'zhTitle: 同心圓到墨',
        'slug: ring-to-ink',
        'excerpt: How the ink blob is drawn.',
        'publishedAt: 2026-12-23T00:00:00.000Z',
        'stack:',
        '  - three.js',
        '  - gsap',
        'related: [ink-ring-to-seal]',
        'status: published',
        '---',
        '',
        'English body.',
        '',
        '<!--:zh-TW-->',
        '',
        '中文正文。',
      ].join('\n'),
    })
    const [entry] = loadInspirations(root)
    expect(entry).toMatchObject({
      slug: 'ring-to-ink',
      title: 'Ring to ink',
      zhTitle: '同心圓到墨',
      stack: ['three.js', 'gsap'],
      related: ['ink-ring-to-seal'],
      status: 'published',
    })
    expect(entry.body.en).toBe('English body.')
    expect(entry.body.zh).toBe('中文正文。')
  })
})

describe('loadProjects', () => {
  it('leaves demoSlug undefined when the frontmatter omits it', () => {
    const root = fixture({
      'content/projects/coffee.md': [
        '---',
        'title: Coffee Brand',
        'slug: coffee-brand',
        'demoKind: embedded',
        'status: published',
        '---',
        '',
        'Body.',
      ].join('\n'),
    })
    const [entry] = loadProjects(root)
    expect(entry.demoSlug).toBeUndefined()
  })
})
