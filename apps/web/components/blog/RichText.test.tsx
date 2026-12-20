import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RichText, lexicalToPlainText } from './RichText'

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
