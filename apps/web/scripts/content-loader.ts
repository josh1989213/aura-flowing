/**
 * Loads the repo-first content files (content/posts, content/projects,
 * content/inspirations, content/tags.md).
 *
 * A file is markdown with a small frontmatter header (lib/frontmatter.ts).
 * The body may contain a `<!--:zh-TW-->` line: everything after it is the
 * Traditional Chinese body, everything before it is English.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

import {
  asBoolean,
  asList,
  asString,
  parseFrontmatter,
  type Frontmatter,
} from '../lib/frontmatter.ts'

export const ZH_BODY_MARKER = '<!--:zh-TW-->'

export function splitBody(body: string): { en: string; zh: string } {
  const index = body.indexOf(ZH_BODY_MARKER)
  if (index === -1) return { en: body.trim(), zh: '' }
  return {
    en: body.slice(0, index).trim(),
    zh: body.slice(index + ZH_BODY_MARKER.length).trim(),
  }
}

export type Pair = { en: string; zh: string }

export type PostEntry = {
  slug: string
  zhSlug?: string
  title: string
  zhTitle?: string
  excerpt: string
  zhExcerpt?: string
  publishedAt: string
  category: string
  tags: string[]
  cover?: string
  coverAlt?: string
  ogImage?: string
  sourceProject?: string
  sourcePath?: string
  status: 'published' | 'draft'
  body: Pair
}

export type ProjectEntry = {
  slug: string
  zhSlug?: string
  /** Slugs this document used to have; matched so a rename updates in place. */
  legacySlugs: string[]
  title: string
  zhTitle?: string
  industry: string
  order?: number
  featured: boolean
  demoSlug?: string
  demoKind: 'embedded' | 'site'
  summary: string
  zhSummary?: string
  designConcept: string
  zhDesignConcept?: string
  tags: string[]
  tech: string[]
  interactions: { action: string; result: string }[]
  zhInteractions: { action: string; result: string }[]
  cover?: string
  /** File name in content/media for the card preview video. */
  cardVideo?: string
  status: 'published' | 'draft'
  body: Pair
}

export type InspirationEntry = {
  slug: string
  zhSlug?: string
  title: string
  zhTitle?: string
  excerpt: string
  zhExcerpt?: string
  publishedAt: string
  stack: string[]
  related: string[]
  cover?: string
  coverAlt?: string
  ogImage?: string
  sourceProject?: string
  sourcePath?: string
  status: 'published' | 'draft'
  body: Pair
}

/** One row of content/tags.md: the shared tag dictionary, with an optional parent. */
export type TagEntry = {
  slug: string
  title: string
  parent?: string
}

function mdFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
}

function read(dir: string, file: string): { data: Frontmatter; body: Pair } {
  const { data, body } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'))
  return { data, body: splitBody(body) }
}

function status(data: Frontmatter): 'published' | 'draft' {
  return asString(data.status) === 'draft' ? 'draft' : 'published'
}

function pairs(value: string | string[] | undefined): { action: string; result: string }[] {
  return asList(value).map((line) => {
    const [action, ...rest] = line.split('=>')
    return { action: action.trim(), result: rest.join('=>').trim() }
  })
}

export function loadPosts(root: string): PostEntry[] {
  const dir = join(root, 'content', 'posts')
  return mdFiles(dir).map((file) => {
    const { data, body } = read(dir, file)
    const slug = asString(data.slug) ?? file.replace(/\.md$/, '')
    return {
      slug,
      zhSlug: asString(data.zhSlug),
      title: asString(data.title) ?? slug,
      zhTitle: asString(data.zhTitle),
      excerpt: asString(data.excerpt) ?? '',
      zhExcerpt: asString(data.zhExcerpt),
      publishedAt: asString(data.publishedAt) ?? new Date().toISOString(),
      category: asString(data.category) ?? 'notes',
      tags: asList(data.tags),
      cover: asString(data.cover),
      coverAlt: asString(data.coverAlt),
      ogImage: asString(data.ogImage),
      sourceProject: asString(data.sourceProject),
      sourcePath: asString(data.sourcePath),
      status: status(data),
      body,
    }
  })
}

export function loadProjects(root: string): ProjectEntry[] {
  const dir = join(root, 'content', 'projects')
  return mdFiles(dir).map((file) => {
    const { data, body } = read(dir, file)
    const slug = asString(data.slug) ?? file.replace(/\.md$/, '')
    const order = asString(data.order)
    return {
      slug,
      zhSlug: asString(data.zhSlug),
      legacySlugs: asList(data.legacySlugs).filter((value) => value !== slug),
      title: asString(data.title) ?? slug,
      zhTitle: asString(data.zhTitle),
      industry: asString(data.industry) ?? 'portfolio',
      order: order === undefined ? undefined : Number(order),
      featured: asBoolean(data.featured),
      demoSlug: asString(data.demoSlug),
      demoKind: asString(data.demoKind) === 'site' ? 'site' : 'embedded',
      summary: asString(data.summary) ?? '',
      zhSummary: asString(data.zhSummary),
      designConcept: asString(data.designConcept) ?? '',
      zhDesignConcept: asString(data.zhDesignConcept),
      tags: asList(data.tags),
      tech: asList(data.tech),
      interactions: pairs(data.interactions),
      zhInteractions: pairs(data.zhInteractions),
      cover: asString(data.cover),
      cardVideo: asString(data.cardVideo),
      status: status(data),
      body,
    }
  })
}

export function loadInspirations(root: string): InspirationEntry[] {
  const dir = join(root, 'content', 'inspirations')
  return mdFiles(dir).map((file) => {
    const { data, body } = read(dir, file)
    const slug = asString(data.slug) ?? file.replace(/\.md$/, '')
    return {
      slug,
      zhSlug: asString(data.zhSlug),
      title: asString(data.title) ?? slug,
      zhTitle: asString(data.zhTitle),
      excerpt: asString(data.excerpt) ?? '',
      zhExcerpt: asString(data.zhExcerpt),
      publishedAt: asString(data.publishedAt) ?? new Date().toISOString(),
      stack: asList(data.stack),
      related: asList(data.related),
      cover: asString(data.cover),
      coverAlt: asString(data.coverAlt),
      ogImage: asString(data.ogImage),
      sourceProject: asString(data.sourceProject),
      sourcePath: asString(data.sourcePath),
      status: status(data),
      body,
    }
  })
}

/**
 * content/tags.md: one tag per line, `slug | title | parent` (parent empty
 * for a top-level tag). Lines that do not have at least slug and title are
 * skipped, and `#` comments are ignored, so the file can carry notes.
 */
export function loadTags(root: string): TagEntry[] {
  const file = join(root, 'content', 'tags.md')
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split('|').map((part) => part.trim()))
    .filter((parts) => parts[0] && parts[1])
    .map(([slug, title, parent]) => (parent ? { slug, title, parent } : { slug, title }))
}
