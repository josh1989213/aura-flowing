import { describe, expect, it } from 'vitest'

import { markdownToLexical } from './lexical-from-markdown'

type Node = { type: string; tag?: string; listType?: string; children?: Node[]; text?: string; format?: number }

function nodes(markdown: string): Node[] {
  return markdownToLexical(markdown).root.children as unknown as Node[]
}

describe('markdownToLexical', () => {
  it('wraps paragraphs and joins consecutive lines', () => {
    const [first, second] = nodes('one line\nstill the same paragraph\n\nsecond')
    expect(first.type).toBe('paragraph')
    expect(first.children?.[0].text).toBe('one line still the same paragraph')
    expect(second.children?.[0].text).toBe('second')
  })

  it('maps h2 and h3 to heading nodes', () => {
    const [h2, h3] = nodes('## Section\n### Sub')
    expect(h2).toMatchObject({ type: 'heading', tag: 'h2' })
    expect(h3).toMatchObject({ type: 'heading', tag: 'h3' })
  })

  it('maps blockquotes', () => {
    const [quote] = nodes('> quoted words')
    expect(quote.type).toBe('quote')
    expect(quote.children?.[0].text).toBe('quoted words')
  })

  it('groups bullet and numbered lists separately', () => {
    const [bullet, numbered] = nodes('- a\n- b\n\n1. one\n2. two')
    expect(bullet).toMatchObject({ type: 'list', listType: 'bullet' })
    expect(bullet.children).toHaveLength(2)
    expect(numbered).toMatchObject({ type: 'list', listType: 'number' })
    expect(numbered.children).toHaveLength(2)
  })

  it('keeps fenced code verbatim', () => {
    const [code] = nodes('```ts\nconst a = 1\nconst b = 2\n```')
    expect(code.type).toBe('code')
    expect(code.children?.[0].text).toBe('const a = 1\nconst b = 2')
  })

  it('parses inline bold, italic and code into format flags', () => {
    const [paragraph] = nodes('plain **bold** *italic* `code`')
    const formats = paragraph.children?.map((child) => child.format) ?? []
    expect(formats).toContain(0)
    expect(formats).toContain(1)
    expect(formats).toContain(2)
    expect(formats).toContain(16)
  })

  it('parses inline links into link nodes with their url', () => {
    const [paragraph] = nodes('see [the seal post](/blog/ink-ring-to-seal) for more')
    const link = paragraph.children?.find((child) => child.type === 'link')
    expect(link).toMatchObject({ type: 'link', fields: { url: '/blog/ink-ring-to-seal' } })
    expect((link?.children as Node[] | undefined)?.[0].text).toBe('the seal post')
  })

  it('turns a rule into a horizontalrule node', () => {
    expect(nodes('before\n\n---\n\n after')[1].type).toBe('horizontalrule')
  })

  it('turns a demo fence into a demoStage block', () => {
    const [demo] = nodes(
      '```demo\nmode: inline\ninlineKey: ring-to-ink\ncaption: Hover the rings.\n```',
    ) as {
      type: string
      fields: Record<string, string>
    }[]
    expect(demo.type).toBe('block')
    expect(demo.fields).toMatchObject({
      blockType: 'demoStage',
      mode: 'inline',
      inlineKey: 'ring-to-ink',
      caption: 'Hover the rings.',
    })
  })

  it('reads an indented code: | payload inside a demo fence', () => {
    const [demo] = nodes(
      '```demo\nmode: inline\ninlineKey: ring-to-ink\ncode: |\n  const a = 1\n  const b = 2\n```',
    ) as { type: string; fields: Record<string, string> }[]
    expect(demo.fields.code).toBe('const a = 1\nconst b = 2')
  })

  it('turns a fence with a filename suffix into a codeSample block', () => {
    const [sample] = nodes('```ts filename=ring.ts\nconst a = 1\n```') as {
      type: string
      fields: Record<string, string>
    }[]
    expect(sample.type).toBe('block')
    expect(sample.fields).toMatchObject({
      blockType: 'codeSample',
      language: 'ts',
      filename: 'ring.ts',
      code: 'const a = 1',
    })
  })
})
