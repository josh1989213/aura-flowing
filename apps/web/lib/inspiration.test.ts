import { describe, expect, it } from 'vitest'

import {
  DEMO_KEYS,
  demoFromContent,
  demoSteps,
  faqFromContent,
  filterByStack,
  resolveDemoTarget,
  sortByPublishedAt,
} from './inspiration'

const doc = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  title: 'A',
  slug: 'a',
  stack: [{ id: 10, slug: 'gsap' }],
  publishedAt: '2026-12-01T00:00:00.000Z',
  ...overrides,
})

describe('sortByPublishedAt', () => {
  it('sorts newest first without mutating the input', () => {
    const input = [
      doc({ id: 1, publishedAt: '2026-12-01T00:00:00.000Z' }),
      doc({ id: 2, publishedAt: '2026-12-20T00:00:00.000Z' }),
      doc({ id: 3, publishedAt: null }),
    ]
    const sorted = sortByPublishedAt(input)
    expect(sorted.map((d) => d.id)).toEqual([2, 1, 3])
    expect(input.map((d) => d.id)).toEqual([1, 2, 3])
  })
})

describe('filterByStack', () => {
  it('matches by tag slug, and by id when the stack is bare ids', () => {
    const docs = [doc({ id: 1 }), doc({ id: 2, stack: [{ id: 11, slug: 'three' }] })]
    expect(filterByStack(docs, 'gsap').map((d) => d.id)).toEqual([1])
    expect(filterByStack([doc({ id: 4, stack: [10] })], 'gsap', 10).map((d) => d.id)).toEqual([4])
    // A bare id with no id to compare against cannot match by slug.
    expect(filterByStack([doc({ id: 4, stack: [10] })], 'gsap')).toEqual([])
  })

  it('returns everything when nothing is selected', () => {
    const docs = [doc({ id: 1 }), doc({ id: 2 })]
    expect(filterByStack(docs, null)).toBe(docs)
  })
})

describe('demoFromContent', () => {
  const content = (fields: Record<string, unknown>) => ({
    root: {
      type: 'root',
      children: [
        { type: 'paragraph', children: [{ type: 'text', text: 'intro' }] },
        {
          type: 'list',
          children: [{ type: 'listitem', children: [{ type: 'block', fields }] }],
        },
      ],
    },
  })

  it('finds the first demoStage, even nested in a list', () => {
    expect(
      demoFromContent(content({ blockType: 'demoStage', mode: 'inline', inlineKey: 'hover-ink' })),
    ).toEqual({
      mode: 'inline',
      inlineKey: 'hover-ink',
      demoPath: null,
    })
  })

  it('reads iframe mode and ignores other blocks', () => {
    expect(
      demoFromContent(
        content({ blockType: 'demoStage', mode: 'iframe', demoPath: '/inspiration-demos/x/' }),
      ),
    ).toEqual({ mode: 'iframe', inlineKey: null, demoPath: '/inspiration-demos/x/' })
    expect(demoFromContent(content({ blockType: 'codeSample', code: 'x' }))).toBeNull()
    expect(demoFromContent(null)).toBeNull()
  })
})

describe('demoSteps', () => {
  it('collects captions of demo stages as steps', () => {
    const content = {
      root: {
        children: [
          { type: 'block', fields: { blockType: 'demoStage', caption: 'Hover the canvas.' } },
          { type: 'block', fields: { blockType: 'demoStage' } },
          { type: 'block', fields: { blockType: 'codeSample', code: 'x' } },
        ],
      },
    }
    expect(demoSteps(content)).toEqual([{ title: 'Demo', steps: ['Hover the canvas.'] }])
  })
})

describe('faqFromContent', () => {
  const para = (text: string) => ({
    type: 'paragraph',
    children: [{ type: 'text', text }],
  })
  const heading = (text: string, tag = 'h2') => ({
    type: 'heading',
    tag,
    children: [{ type: 'text', text }],
  })

  it('pairs each sub-heading with the text under it', () => {
    const content = {
      root: {
        children: [
          para('Before'),
          heading('FAQ'),
          heading('Why GSAP?', 'h3'),
          para('Because it is cheap on the main thread.'),
          heading('Does it work on mobile?', 'h3'),
          para('Yes, with tap-to-play.'),
          heading('Unrelated'),
          para('Ignored'),
        ],
      },
    }
    expect(faqFromContent(content, /^FAQ/i)).toEqual([
      { question: 'Why GSAP?', answer: 'Because it is cheap on the main thread.' },
      { question: 'Does it work on mobile?', answer: 'Yes, with tap-to-play.' },
    ])
  })

  it('returns nothing for a FAQ made only of prose', () => {
    const content = { root: { children: [heading('FAQ'), para('Just prose.')] } }
    expect(faqFromContent(content, /^FAQ/i)).toEqual([])
  })

  it('closes the FAQ at the next heading of the same level', () => {
    const content = {
      root: {
        children: [
          heading('FAQ'),
          heading('Q1?', 'h3'),
          para('A1.'),
          heading('Next section'),
          heading('Not a question', 'h3'),
          para('Not an answer.'),
        ],
      },
    }
    expect(faqFromContent(content, /^FAQ/i)).toEqual([{ question: 'Q1?', answer: 'A1.' }])
  })
})

describe('resolveDemoTarget', () => {
  const registry = new Set<string>(DEMO_KEYS)

  it('resolves a known inline key and rejects an unknown one', () => {
    expect(
      resolveDemoTarget({ mode: 'inline', inlineKey: 'hover-ink', demoPath: null }, registry),
    ).toEqual({ kind: 'inline', key: 'hover-ink' })
    expect(
      resolveDemoTarget({ mode: 'inline', inlineKey: 'nope', demoPath: null }, registry),
    ).toEqual({ kind: 'unavailable' })
  })

  it('accepts a same-origin demo path', () => {
    expect(
      resolveDemoTarget(
        { mode: 'iframe', inlineKey: null, demoPath: '/inspiration-demos/x/' },
        registry,
      ),
    ).toEqual({ kind: 'iframe', src: '/inspiration-demos/x/' })
  })

  it('rejects anything outside the demo folder or trying to escape it', () => {
    const bad = [
      'https://evil.example/x/',
      '//evil.example/x/',
      '/inspiration-demos/../../admin',
      '/inspiration-demos/x\\..\\y',
      '/other/x/',
      '',
    ]
    for (const demoPath of bad) {
      expect(
        resolveDemoTarget({ mode: 'iframe', inlineKey: null, demoPath }, registry),
        demoPath,
      ).toEqual({ kind: 'unavailable' })
    }
    expect(resolveDemoTarget(null, registry)).toEqual({ kind: 'unavailable' })
  })
})
