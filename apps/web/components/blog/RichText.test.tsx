import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { RichText, extractHeadings, lexicalToPlainText, slugifyHeading } from './RichText'

// DemoStage (mounted for a demoStage block) calls useTranslations, which needs
// a NextIntlClientProvider tree. The block tests only care about the fields
// reaching the stage, so the hook is stubbed to return the key itself.
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

// jsdom has no matchMedia, which useReducedMotion (inside DemoStage) calls.
vi.mock('@/lib/motion/reduced-motion', () => ({ useReducedMotion: () => false }))

const doc = {
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Plain ' },
          { type: 'text', text: 'bold', format: 1 },
        ],
      },
      {
        type: 'heading',
        tag: 'h2',
        children: [{ type: 'text', text: 'Heading' }],
      },
      {
        type: 'quote',
        children: [{ type: 'text', text: 'Quoted line' }],
      },
      {
        type: 'list',
        listType: 'number',
        children: [
          { type: 'listitem', children: [{ type: 'text', text: 'first' }] },
          { type: 'listitem', children: [{ type: 'text', text: 'second' }] },
        ],
      },
      {
        type: 'link',
        fields: { url: 'https://example.com', newTab: true },
        children: [{ type: 'text', text: 'external' }],
      },
    ],
  },
}

describe('RichText', () => {
  it('renders nothing for an empty document', () => {
    const { container } = render(<RichText data={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders paragraphs, headings, quotes, lists and links', () => {
    render(<RichText data={doc as never} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Heading' })).toBeInTheDocument()
    expect(screen.getByText('bold').tagName).toBe('STRONG')
    expect(screen.getByText('Quoted line').closest('blockquote')).not.toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    const link = screen.getByRole('link', { name: 'external' })
    expect(link).toHaveAttribute('href', 'https://example.com')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('puts the vermilion rule on the blockquote only', () => {
    const { container } = render(<RichText data={doc as never} />)
    const quote = container.querySelector('blockquote')
    expect(quote?.className).toContain('border-vermilion')
  })

  it('renders inline code on a light chip with ink text, not a dark block', () => {
    const inlineDoc = {
      root: {
        type: 'root',
        children: [
          {
            type: 'paragraph',
            children: [{ type: 'text', text: 'dashoffset', format: 16 }],
          },
        ],
      },
    }
    const { container } = render(<RichText data={inlineDoc as never} />)
    const code = container.querySelector('p code')
    expect(code).not.toBeNull()
    expect(code?.className).toContain('bg-border-on-light')
    expect(code?.className).toContain('text-sumi-text')
    expect(code?.className).not.toContain('bg-sumi-800')
  })

  it('renders code blocks as pre > code, keeping lines and indentation', () => {
    const codeDoc = {
      root: {
        type: 'root',
        children: [
          {
            type: 'code',
            language: 'glsl',
            children: [{ type: 'text', text: 'float r = 0.2;\n  return r;' }],
          },
        ],
      },
    }
    const { container } = render(<RichText data={codeDoc as never} />)
    const pre = container.querySelector('pre')
    expect(pre).not.toBeNull()
    expect(pre?.className).toContain('bg-sumi-900')
    expect(pre?.className).toContain('overflow-x-auto')
    const code = pre?.querySelector('code')
    expect(code?.className).toContain('whitespace-pre')
    expect(code?.textContent).toBe('float r = 0.2;\n  return r;')
  })

  it('assigns heading ids that match the extracted outline', () => {
    const { container } = render(<RichText data={doc as never} />)
    expect(container.querySelector('h2')?.id).toBe('heading')
    expect(extractHeadings(doc as never)[0]?.id).toBe('heading')
  })

  it('renders a codeSample block with its filename caption', () => {
    const sampleDoc = {
      root: {
        type: 'root',
        children: [
          {
            type: 'block',
            fields: {
              blockType: 'codeSample',
              language: 'ts',
              filename: 'ring.ts',
              code: 'const a = 1',
            },
          },
        ],
      },
    }
    const { container } = render(<RichText data={sampleDoc as never} />)
    expect(container.querySelector('figcaption')?.textContent).toBe('ring.ts')
    expect(container.querySelector('pre code')?.textContent).toBe('const a = 1')
  })

  it('hands a demoStage block to the result stage with its fields', () => {
    const demoDoc = {
      root: {
        type: 'root',
        children: [
          {
            type: 'block',
            fields: {
              blockType: 'demoStage',
              mode: 'inline',
              inlineKey: 'ring-to-ink',
              caption: 'Hover the rings.',
              code: 'const t = 1',
            },
          },
        ],
      },
    }
    const { container } = render(<RichText data={demoDoc as never} />)
    expect(container.querySelector('section')).toBeInTheDocument()
    expect(screen.getByText('Hover the rings.')).toBeInTheDocument()
  })

  it('skips demoStage blocks when renderStages is false, keeping code samples', () => {
    const mixedDoc = {
      root: {
        type: 'root',
        children: [
          {
            type: 'block',
            fields: { blockType: 'demoStage', mode: 'inline', inlineKey: 'ring-to-ink', caption: 'Stage caption.' },
          },
          {
            type: 'block',
            fields: { blockType: 'codeSample', filename: 'stack.ts', code: 'const b = 2' },
          },
        ],
      },
    }
    const { container } = render(<RichText data={mixedDoc as never} renderStages={false} />)
    expect(container.querySelector('section')).toBeNull()
    expect(screen.queryByText('Stage caption.')).toBeNull()
    expect(container.querySelector('pre code')?.textContent).toBe('const b = 2')
  })
})

describe('lexicalToPlainText', () => {
  it('flattens the tree to text', () => {
    const text = lexicalToPlainText(doc as never)
    expect(text).toContain('Plain bold')
    expect(text).toContain('Heading')
    expect(text).toContain('Quoted line')
    expect(text).toContain('first')
  })

  it('returns an empty string for no document', () => {
    expect(lexicalToPlainText(undefined)).toBe('')
  })
})

describe('slugifyHeading', () => {
  it('keeps unicode letters so Chinese headings get a usable id', () => {
    expect(slugifyHeading('The scene')).toBe('the-scene')
    expect(slugifyHeading('墨暈場景')).toBe('墨暈場景')
    expect(slugifyHeading('Clean up on unmount!')).toBe('clean-up-on-unmount')
  })
})

describe('extractHeadings', () => {
  const outline = {
    root: {
      type: 'root',
      children: [
        { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'The scene' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'body' }] },
        { type: 'heading', tag: 'h3', children: [{ type: 'text', text: 'Nested' }] },
        { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'The scene' }] },
        { type: 'heading', tag: 'h4', children: [{ type: 'text', text: 'Too deep' }] },
      ],
    },
  }

  it('collects h2 and h3 only, in document order', () => {
    const headings = extractHeadings(outline as never)
    expect(headings.map((heading) => heading.text)).toEqual(['The scene', 'Nested', 'The scene'])
    expect(headings.map((heading) => heading.level)).toEqual([2, 3, 2])
  })

  it('de-duplicates repeated headings so ids stay unique', () => {
    expect(extractHeadings(outline as never).map((heading) => heading.id)).toEqual(['the-scene', 'nested', 'the-scene-1'])
  })

  it('returns an empty list for an empty document', () => {
    expect(extractHeadings(null)).toEqual([])
  })
})
