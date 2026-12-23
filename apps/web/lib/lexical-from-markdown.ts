/**
 * Markdown subset -> Lexical JSON (Payload's default editor format).
 *
 * Only the blocks our content actually uses are supported: paragraphs,
 * h2/h3, blockquotes, bullet and numbered lists, fenced code blocks and
 * horizontal rules. Inline formatting is intentionally not parsed: keep
 * content plain and let the renderer (components/blog/RichText.tsx) style
 * the blocks. Unknown syntax stays in the paragraph text rather than being
 * dropped.
 */

export type LexicalTextFormat = {
  bold?: boolean
  italic?: boolean
  code?: boolean
  underline?: boolean
  strikethrough?: boolean
}

type TextNode = {
  type: 'text'
  text: string
  format: number
  style: string
  mode: 'normal'
  detail: 0
  version: 1
}

type LinkNode = {
  type: 'link'
  fields: { url: string; newTab: boolean; linkType: 'custom' }
  version: 3
  children: TextNode[]
}

type BlockNode = {
  type: string
  version: 1
  format: ''
  indent: 0
  direction: 'ltr'
  children: (TextNode | LinkNode)[]
  [key: string]: unknown
}

export type LexicalDoc = {
  root: {
    type: 'root'
    format: ''
    indent: 0
    version: 1
    direction: 'ltr'
    children: BlockNode[]
  }
}

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 2
const FORMAT_STRIKETHROUGH = 4
const FORMAT_UNDERLINE = 8
const FORMAT_CODE = 16

function formatValue(format: LexicalTextFormat): number {
  let value = 0
  if (format.bold) value |= FORMAT_BOLD
  if (format.italic) value |= FORMAT_ITALIC
  if (format.strikethrough) value |= FORMAT_STRIKETHROUGH
  if (format.underline) value |= FORMAT_UNDERLINE
  if (format.code) value |= FORMAT_CODE
  return value
}

function text(value: string, format: LexicalTextFormat = {}): TextNode {
  return {
    type: 'text',
    text: value,
    format: formatValue(format),
    style: '',
    mode: 'normal',
    detail: 0,
    version: 1,
  }
}

function block(
  type: string,
  children: (TextNode | LinkNode)[],
  extra: Record<string, unknown> = {},
): BlockNode {
  return { type, version: 1, format: '', indent: 0, direction: 'ltr', children, ...extra }
}

function link(url: string, label: string): LinkNode {
  return {
    type: 'link',
    fields: { url, newTab: false, linkType: 'custom' },
    version: 3,
    children: [text(label)],
  }
}

/**
 * Parses inline markdown markers into a single text node per run.
 * Supports `code`, **bold**, *italic* / _italic_, ~~strike~~ and
 * [label](url) links (internal links between posts depend on the last one).
 */
function inline(source: string): (TextNode | LinkNode)[] {
  const nodes: (TextNode | LinkNode)[] = []
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\[[^\]]+\]\([^)\s]+\)|\*[^*]+\*|_[^_]+_)/g
  let last = 0
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) nodes.push(text(source.slice(last, index)))
    const token = match[0]
    if (token.startsWith('`')) nodes.push(text(token.slice(1, -1), { code: true }))
    else if (token.startsWith('[')) {
      const parsed = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token)
      if (parsed) nodes.push(link(parsed[2], parsed[1]))
    } else if (token.startsWith('**')) nodes.push(text(token.slice(2, -2), { bold: true }))
    else if (token.startsWith('~~')) nodes.push(text(token.slice(2, -2), { strikethrough: true }))
    else nodes.push(text(token.slice(1, -1), { italic: true }))
    last = index + token.length
  }
  if (last < source.length) nodes.push(text(source.slice(last)))
  return nodes.length > 0 ? nodes : [text('')]
}

/**
 * Parses the body of a ```demo fence: `key: value` lines, plus a `code: |`
 * block whose following indented lines are kept verbatim.
 */
function parseDirective(source: string): Record<string, string> {
  const fields: Record<string, string> = {}
  let collecting: string | null = null
  const collected: string[] = []
  const flush = () => {
    if (collecting) fields[collecting] = collected.join('\n').replace(/\n+$/, '')
    collecting = null
    collected.length = 0
  }
  for (const line of source.split('\n')) {
    if (collecting && /^\s{2,}/.test(line)) {
      collected.push(line.replace(/^\s{2}/, ''))
      continue
    }
    if (collecting) flush()
    const pair = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line.trim())
    if (!pair) continue
    const [, key, raw] = pair
    if (raw === '|' || raw === '') {
      collecting = key
    } else {
      fields[key] = raw
    }
  }
  flush()
  return fields
}

export function markdownToLexical(markdown: string): LexicalDoc {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const children: BlockNode[] = []

  let paragraph: string[] = []
  let list: { type: 'bullet' | 'number'; items: string[] } | null = null
  let code: { language: string; meta: string; lines: string[] } | null = null

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    children.push(block('paragraph', inline(paragraph.join(' '))))
    paragraph = []
  }

  const flushList = () => {
    if (!list) return
    children.push(
      block(
        'list',
        [],
        {
          listType: list.type === 'number' ? 'number' : 'bullet',
          tag: list.type === 'number' ? 'ol' : 'ul',
          start: 1,
          children: list.items.map((item) => block('listitem', inline(item), { value: 1 })),
        },
      ),
    )
    list = null
  }

  const flushCode = () => {
    if (!code) return
    const source = code.lines.join('\n')

    // ```demo  -> demoStage block. ```ts filename=x -> codeSample block.
    if (code.language === 'demo') {
      const fields = parseDirective(source)
      children.push(
        block('block', [], {
          fields: {
            blockType: 'demoStage',
            mode: fields.mode === 'iframe' ? 'iframe' : 'inline',
            ...(fields.inlineKey ? { inlineKey: fields.inlineKey } : {}),
            ...(fields.demoPath ? { demoPath: fields.demoPath } : {}),
            ...(fields.caption ? { caption: fields.caption } : {}),
            ...(fields.code ? { code: fields.code } : {}),
          },
        }),
      )
    } else if (/filename=/.test(code.meta)) {
      const filename = /filename=(\S+)/.exec(code.meta)?.[1] ?? ''
      children.push(
        block('block', [], {
          fields: {
            blockType: 'codeSample',
            language: code.language || 'ts',
            filename,
            code: source,
          },
        }),
      )
    } else {
      children.push(
        block('code', [text(source)], {
          language: code.language || 'plaintext',
        }),
      )
    }
    code = null
  }

  for (const line of lines) {
    const fence = /^```([\w-]*)\s*(.*)$/.exec(line)
    if (code) {
      if (fence) flushCode()
      else code.lines.push(line)
      continue
    }
    if (fence) {
      flushParagraph()
      flushList()
      code = { language: fence[1], meta: fence[2], lines: [] }
      continue
    }

    if (line.trim() === '') {
      flushParagraph()
      flushList()
      continue
    }

    if (/^---+$/.test(line.trim())) {
      flushParagraph()
      flushList()
      children.push(block('horizontalrule', []))
      continue
    }

    const heading = /^(#{2,3})\s+(.*)$/.exec(line)
    if (heading) {
      flushParagraph()
      flushList()
      const tag = heading[1].length === 2 ? 'h2' : 'h3'
      children.push(block('heading', inline(heading[2]), { tag }))
      continue
    }

    if (line.startsWith('> ')) {
      flushParagraph()
      flushList()
      children.push(block('quote', inline(line.slice(2))))
      continue
    }

    const bullet = /^[-*]\s+(.*)$/.exec(line)
    if (bullet) {
      flushParagraph()
      if (!list || list.type !== 'bullet') {
        flushList()
        list = { type: 'bullet', items: [] }
      }
      list.items.push(bullet[1])
      continue
    }

    const numbered = /^\d+\.\s+(.*)$/.exec(line)
    if (numbered) {
      flushParagraph()
      if (!list || list.type !== 'number') {
        flushList()
        list = { type: 'number', items: [] }
      }
      list.items.push(numbered[1])
      continue
    }

    flushList()
    paragraph.push(line.trim())
  }

  flushCode()
  flushParagraph()
  flushList()

  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children,
    },
  }
}
