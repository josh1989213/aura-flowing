import type { ReactNode } from 'react'

/**
 * Lexical rich text renderer (Payload 3.x default editor).
 *
 * Payload stores Lexical as JSON. Rather than pulling in the whole editor
 * on the server, this walks the document and renders the node types our
 * content actually uses. Unknown nodes are skipped, not crashed on.
 *
 * Blockquote uses a 2px vermilion rule on the left: that is whitelist item
 * 3 in MASTER.md 3.4 (the only other place vermilion may appear besides the
 * seal, hover sweep, demo loader and locale hint).
 */
type LexicalNode = {
  type: string
  tag?: string
  format?: number | string
  text?: string
  url?: string
  fields?: { url?: string; newTab?: boolean }
  listType?: string
  children?: LexicalNode[]
  [key: string]: unknown
}

type RichTextDoc = { root?: LexicalNode } | null | undefined

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 2
const FORMAT_STRIKETHROUGH = 4
const FORMAT_UNDERLINE = 8
const FORMAT_CODE = 16

function renderText(node: LexicalNode, key: number): ReactNode {
  const format = typeof node.format === 'number' ? node.format : 0
  let el: ReactNode = node.text ?? ''
  if (format & FORMAT_CODE)
    el = (
      <code className="bg-border-on-light px-1 py-0.5 font-mono text-[0.9em] text-sumi-text">
        {el}
      </code>
    )
  if (format & FORMAT_BOLD) el = <strong>{el}</strong>
  if (format & FORMAT_ITALIC) el = <em>{el}</em>
  if (format & FORMAT_UNDERLINE) el = <u>{el}</u>
  if (format & FORMAT_STRIKETHROUGH) el = <s>{el}</s>
  return <Fragment key={key}>{el}</Fragment>
}

function Fragment({ children }: { children: ReactNode }) {
  return <>{children}</>
}

function renderChildren(children: LexicalNode[] | undefined, ctx: RenderContext): ReactNode[] {
  return (children ?? []).map((child, i) => renderNode(child, i, ctx))
}

type RenderContext = { nextHeadingId: () => string | undefined }

/** Plain text of a node subtree, for heading ids and TOC labels. */
function nodeText(node: LexicalNode | undefined): string {
  if (!node) return ''
  if (node.type === 'text') return node.text ?? ''
  return (node.children ?? []).map(nodeText).join('')
}

/**
 * Heading anchor id. Unicode letters are kept so a Chinese heading gets a
 * readable, stable id (`墨暈場景`) instead of an empty string.
 */
export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export type Heading = { id: string; text: string; level: number }

/** H2/H3 outline of a Lexical document, for the article table of contents. */
export function extractHeadings(data: RichTextDoc): Heading[] {
  const headings: Heading[] = []
  const seen = new Map<string, number>()
  const walk = (node: LexicalNode | undefined) => {
    if (!node) return
    if (node.type === 'heading' && (node.tag === 'h2' || node.tag === 'h3')) {
      const text = nodeText(node)
      const base = slugifyHeading(text)
      if (base) {
        const count = seen.get(base) ?? 0
        seen.set(base, count + 1)
        headings.push({
          id: count === 0 ? base : `${base}-${count}`,
          text,
          level: node.tag === 'h2' ? 2 : 3,
        })
      }
    }
    for (const child of node.children ?? []) walk(child)
  }
  walk(data?.root)
  return headings
}

function renderNode(node: LexicalNode, key: number, ctx: RenderContext): ReactNode {
  switch (node.type) {
    case 'text':
      return renderText(node, key)
    case 'linebreak':
      return <br key={key} />
    case 'paragraph':
      return (
        <p key={key} className="my-4">
          {renderChildren(node.children, ctx)}
        </p>
      )
    case 'heading': {
      const Tag = (node.tag ?? 'h2') as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
      const size =
        Tag === 'h2' ? 'text-[clamp(1.5rem,3vw,2.25rem)]' : Tag === 'h3' ? 'text-[1.25rem]' : 'text-[1.125rem]'
      // The id comes from the same outline extractHeadings builds, consumed in
      // document order, so the TOC links and the rendered anchors always agree.
      const id = ctx.nextHeadingId()
      return (
        <Tag
          key={key}
          id={id}
          className={`mt-12 mb-4 scroll-mt-24 font-serif leading-[1.15] ${size}`}
        >
          {renderChildren(node.children, ctx)}
        </Tag>
      )
    }
    case 'quote':
      return (
        <blockquote
          key={key}
          className="my-8 border-l-2 border-vermilion pl-6 font-serif italic text-[1.125rem]"
        >
          {renderChildren(node.children, ctx)}
        </blockquote>
      )
    case 'list': {
      const Tag = node.listType === 'number' ? 'ol' : 'ul'
      return (
        <Tag
          key={key}
          className={`my-4 pl-6 ${node.listType === 'number' ? 'list-decimal' : 'list-disc'}`}
        >
          {renderChildren(node.children, ctx)}
        </Tag>
      )
    }
    case 'listitem':
      return (
        <li key={key} className="my-1">
          {renderChildren(node.children, ctx)}
        </li>
      )
    case 'link': {
      const href = node.fields?.url ?? node.url ?? '#'
      return (
        <a
          key={key}
          href={href}
          target={node.fields?.newTab ? '_blank' : undefined}
          rel={node.fields?.newTab ? 'noopener noreferrer' : undefined}
          className="text-indigo-800 underline underline-offset-2"
        >
          {renderChildren(node.children, ctx)}
        </a>
      )
    }
    case 'horizontalrule':
      return <hr key={key} className="my-8 border-border-on-light" />
    case 'code':
      // Fenced code block from the markdown pipeline (lexical-from-markdown
      // emits type 'code' with a `language`). Dark surface on the light
      // article page, horizontal scroll, never wrap (blog.md).
      return (
        <pre
          key={key}
          className="my-8 overflow-x-auto bg-sumi-900 p-6 font-mono text-[0.875rem] leading-relaxed text-ink-300"
        >
          <code className="whitespace-pre">{renderChildren(node.children, ctx)}</code>
        </pre>
      )
    default:
      // Unknown block: still render its children so text is never lost.
      return node.children ? <div key={key}>{renderChildren(node.children, ctx)}</div> : null
  }
}

export function RichText({ data }: { data: RichTextDoc }) {
  if (!data?.root) return null
  const ids = extractHeadings(data).map((heading) => heading.id)
  let cursor = 0
  const ctx: RenderContext = { nextHeadingId: () => ids[cursor++] }
  return <div className="rich-text">{renderNode(data.root, 0, ctx)}</div>
}

/** Flatten a Lexical document to plain text (used for reading time). */
export function lexicalToPlainText(data: RichTextDoc): string {
  const BLOCK = new Set(['paragraph', 'heading', 'quote', 'listitem', 'list'])
  const walk = (node: LexicalNode | undefined): string => {
    if (!node) return ''
    if (node.type === 'text') return node.text ?? ''
    const inner = (node.children ?? []).map(walk).join('')
    return BLOCK.has(node.type) ? `${inner}\n` : inner
  }
  return walk(data?.root)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
}
