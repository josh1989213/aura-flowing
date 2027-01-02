/**
 * Pure helpers for the inspiration library (design-system/pages/inspiration.md).
 *
 * The wall and the article page both need these, and both are server
 * components, so they live outside React and are unit tested directly.
 */

/** The subset of an `Inspiration` these helpers need; keeps tests free of Payload. */
export type InspirationLike = {
  id: number
  title: string
  slug: string
  stack?: ({ id: number; slug: string } | number)[] | null
  publishedAt?: string | null
  content?: unknown
}

export type DemoFromContent = {
  mode: 'inline' | 'iframe'
  inlineKey: string | null
  demoPath: string | null
}

type LexicalNode = {
  type?: string
  fields?: Record<string, unknown> | null
  children?: LexicalNode[]
  [key: string]: unknown
}

/** Newest first. Returns a copy: callers pass D1 docs around freely. */
export function sortByPublishedAt<T extends InspirationLike>(docs: T[]): T[] {
  return [...docs].sort((a, b) => {
    const left = a.publishedAt ? Date.parse(a.publishedAt) : 0
    const right = b.publishedAt ? Date.parse(b.publishedAt) : 0
    return right - left
  })
}

/**
 * Keep docs carrying a stack tag. `stack` may come back populated (depth 1)
 * or as bare ids (depth 0): a populated entry matches by slug, a bare id
 * matches when it is in `stackIds`.
 *
 * `stackIds` is the selected tag's whole subtree (lib/tag-tree.ts
 * `descendantIds`), so selecting GSAP also keeps ScrollTrigger docs.
 */
export function filterByStack<T extends InspirationLike>(
  docs: T[],
  stackSlug: string | null,
  stackIds?: ReadonlySet<number> | null,
): T[] {
  if (!stackSlug && !stackIds) return docs
  return docs.filter((doc) =>
    (doc.stack ?? []).some((entry) =>
      typeof entry === 'object' && entry !== null
        ? entry.slug === stackSlug
        : stackIds != null && stackIds.has(entry),
    ),
  )
}

/**
 * First `demoStage` block in document order, used by the wall preview.
 * Walks nested children because a block can sit inside a list item.
 */
export function demoFromContent(content: unknown): DemoFromContent | null {
  const root = (content as { root?: LexicalNode } | null)?.root
  let found: DemoFromContent | null = null

  const walk = (node: LexicalNode | undefined) => {
    if (!node || found) return
    if (node.type === 'block' && node.fields?.blockType === 'demoStage') {
      const fields = node.fields
      const mode = fields.mode === 'iframe' ? 'iframe' : 'inline'
      found = {
        mode,
        inlineKey: typeof fields.inlineKey === 'string' && fields.inlineKey ? fields.inlineKey : null,
        demoPath: typeof fields.demoPath === 'string' && fields.demoPath ? fields.demoPath : null,
      }
      return
    }
    for (const child of node.children ?? []) walk(child)
  }

  walk(root)
  return found
}

/**
 * Every demoStage in document order, with the fields DemoStage renders.
 * The article page moves these into the sticky side column, so RichText
 * renders the prose with `renderStages={false}` and the stage is mounted
 * exactly once.
 */
export type StageFields = DemoFromContent & { caption: string | null; code: string | null }

export function stagesFromContent(content: unknown): StageFields[] {
  const root = (content as { root?: LexicalNode } | null)?.root
  const stages: StageFields[] = []

  const walk = (node: LexicalNode | undefined) => {
    if (!node) return
    if (node.type === 'block' && node.fields?.blockType === 'demoStage') {
      const fields = node.fields
      stages.push({
        mode: fields.mode === 'iframe' ? 'iframe' : 'inline',
        inlineKey: typeof fields.inlineKey === 'string' && fields.inlineKey ? fields.inlineKey : null,
        demoPath: typeof fields.demoPath === 'string' && fields.demoPath ? fields.demoPath : null,
        caption: typeof fields.caption === 'string' && fields.caption ? fields.caption : null,
        code: typeof fields.code === 'string' && fields.code ? fields.code : null,
      })
    }
    for (const child of node.children ?? []) walk(child)
  }

  walk(root)
  return stages
}

/**
 * The article's demo stages in document order, for the HowTo JSON-LD.
 * Each stage contributes its caption as the step text: the caption is where
 * the author writes what the reader does on the live result.
 */
export function demoSteps(content: unknown): { title: string; steps: string[] }[] {
  const root = (content as { root?: LexicalNode } | null)?.root
  const stages: { title: string; steps: string[] }[] = []

  const walk = (node: LexicalNode | undefined) => {
    if (!node) return
    if (node.type === 'block' && node.fields?.blockType === 'demoStage') {
      const caption = typeof node.fields.caption === 'string' ? node.fields.caption : ''
      if (caption) stages.push({ title: 'Demo', steps: [caption] })
    }
    for (const child of node.children ?? []) walk(child)
  }
  walk(root)
  return stages
}

/**
 * FAQ pairs from the document: a heading matching `heading` opens the FAQ,
 * and every later sub-heading is the next question. Only paragraph and list
 * item text is collected as an answer, so a FAQ section made of prose yields
 * nothing rather than a malformed entry.
 */
export function faqFromContent(
  content: unknown,
  heading: RegExp,
): { question: string; answer: string }[] {
  const root = (content as { root?: LexicalNode } | null)?.root
  const flat: LexicalNode[] = []
  const walk = (node: LexicalNode | undefined) => {
    if (!node) return
    flat.push(node)
    for (const child of node.children ?? []) walk(child)
  }
  walk(root)

  const text = (node: LexicalNode): string =>
    node.type === 'text' ? ((node.text as string) ?? '') : (node.children ?? []).map(text).join('')

  const pairs: { question: string; answer: string }[] = []
  let inFaq = false
  // Level of the heading that opened the FAQ; a heading at this level or
  // shallower closes the section again.
  let faqLevel = 0
  let question: string | null = null
  let answer: string[] = []

  const level = (node: LexicalNode): number => {
    const tag = typeof node.tag === 'string' ? node.tag : 'h2'
    const parsed = Number.parseInt(tag.replace(/\D/g, ''), 10)
    return Number.isNaN(parsed) ? 2 : parsed
  }

  const flush = () => {
    if (question && answer.length > 0) pairs.push({ question, answer: answer.join(' ').trim() })
    question = null
    answer = []
  }

  for (const node of flat) {
    if (node.type === 'heading') {
      const label = text(node)
      const nodeLevel = level(node)
      if (heading.test(label)) {
        flush()
        inFaq = true
        faqLevel = nodeLevel
        continue
      }
      if (inFaq) {
        if (nodeLevel <= faqLevel) {
          // Back at the FAQ's own level: the section is over.
          flush()
          inFaq = false
          continue
        }
        flush()
        question = label
        continue
      }
    }
    if (!inFaq) continue
    if (node.type === 'paragraph' || node.type === 'listitem') {
      const value = text(node).trim()
      if (value && question) answer.push(value)
    }
  }
  flush()
  return pairs
}

/**
 * Inline demo keys the front end can actually mount. Kept here (not in the
 * component registry) so the server, the tests and the Payload admin all use
 * one list without importing any client code.
 */
export const DEMO_KEYS = [
  'hover-ink',
  'ink-particles',
  'ring-to-ink',
  'card-stack',
  'daylight-sections',
  'tower-shadow',
  'dusk-visibility',
  'coffee-cup-slosh',
  'dual-damping-progress',
] as const
export type DemoKey = (typeof DEMO_KEYS)[number]

const DEMO_BASE = '/inspiration-demos/'

export type DemoTarget =
  | { kind: 'inline'; key: string }
  | { kind: 'iframe'; src: string }
  | { kind: 'unavailable' }

/**
 * Decide what a demoStage actually renders.
 *
 * The iframe path comes from the CMS, so it is treated as untrusted: only a
 * same-origin path under /inspiration-demos/ is allowed. Anything absolute,
 * protocol-relative, with `..` segments or outside the base folder falls back
 * to the unavailable state rather than loading an arbitrary page into the
 * sandbox.
 */
export function resolveDemoTarget(
  demo: DemoFromContent | null,
  registry: ReadonlySet<string>,
): DemoTarget {
  if (!demo) return { kind: 'unavailable' }

  if (demo.mode === 'inline') {
    return demo.inlineKey && registry.has(demo.inlineKey)
      ? { kind: 'inline', key: demo.inlineKey }
      : { kind: 'unavailable' }
  }

  const path = demo.demoPath ?? ''
  if (!path.startsWith(DEMO_BASE)) return { kind: 'unavailable' }
  if (path.includes('..') || path.includes('\\')) return { kind: 'unavailable' }
  if (path.startsWith('//') || /^[a-z]+:/i.test(path)) return { kind: 'unavailable' }
  return { kind: 'iframe', src: path }
}
