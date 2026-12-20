/**
 * Shared REST client + content sync used by scripts/sync-content.ts and
 * scripts/seed.ts.
 *
 * The repo content (content/posts, content/projects, content/media) is the
 * source of truth. Documents are matched by slug and patched, media by
 * filename, so re-running is always safe.
 */
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'

import { markdownToLexical } from '../lib/lexical-from-markdown.ts'
import { loadPosts, loadProjects } from './content-loader.ts'

export type Json = Record<string, unknown>

export const ROOT = new URL('../../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

const MIME: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

/**
 * Colors come from the design tokens, never from literals: the visual token
 * gate scans scripts too, and duplicating a hex would let it drift from
 * MASTER.md. tokens.css is the machine-readable mirror of the palette.
 */
export const TOKENS = (() => {
  const css = readFileSync(new URL('../app/tokens.css', import.meta.url), 'utf8')
  const map: Record<string, string> = {}
  for (const [, name, value] of css.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)) {
    map[name] = value
  }
  return map
})()

export function token(name: string): string {
  const value = TOKENS[name]
  if (!value) throw new Error(`Token ${name} is missing from tokens.css`)
  return value
}

export function createClient(base: string) {
  let authToken = ''

  function setToken(token: string) {
    authToken = token
  }

  async function api(path: string, init: RequestInit = {}): Promise<Response> {
    return fetch(`${base}${path}`, {
      ...init,
      headers: {
        ...(init.headers as Record<string, string>),
        ...(authToken ? { Authorization: `JWT ${authToken}` } : {}),
      },
    })
  }

  async function jsonApi<T = Json>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await api(path, init)
    const body = (await res.json()) as T
    if (!res.ok) {
      throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${JSON.stringify(body)}`)
    }
    return body
  }

  /** Find by slug (any status), else create. */
  async function upsert(collection: string, slug: string, data: Json): Promise<number> {
    const found = await jsonApi<{ docs: { id: number }[] }>(
      `/api/${collection}?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`,
    )
    if (found.docs.length > 0) {
      const id = found.docs[0].id
      await jsonApi(`/api/${collection}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      return id
    }
    const created = await jsonApi<{ doc: { id: number } }>(`/api/${collection}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return created.doc.id
  }

  /** Write the zh-TW translation of a document (localized fields only). */
  async function translate(collection: string, id: number, data: Json) {
    await jsonApi(`/api/${collection}/${id}?locale=zh-TW`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  }

  /** Write the zh-TW translation of a global (globals update with POST). */
  async function translateGlobal(slug: string, data: Json) {
    await jsonApi(`/api/globals/${slug}?locale=zh-TW`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  }

  function slugify(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  }

  async function tagId(title: string): Promise<number> {
    return upsert('tags', slugify(title), { title, slug: slugify(title) })
  }

  async function categoryId(title: string): Promise<number> {
    return upsert('categories', slugify(title), { title, slug: slugify(title) })
  }

  /** Minimal SVG placeholder as an image upload (no sharp in this process). */
  function placeholderSvg(label: string, tone: string): Buffer {
    return Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <rect width="1600" height="1000" fill="${tone}"/>
  <circle cx="1150" cy="420" r="230" fill="none" stroke="${token('--indigo-300')}" stroke-width="2" opacity="0.6"/>
  <circle cx="1150" cy="420" r="160" fill="none" stroke="${token('--indigo-300')}" stroke-width="1.5" opacity="0.45"/>
  <circle cx="1150" cy="420" r="90" fill="none" stroke="${token('--indigo-300')}" stroke-width="1" opacity="0.3"/>
  <text x="96" y="880" fill="${token('--paper')}" font-family="Georgia, serif" font-size="56">${label}</text>
</svg>`,
      'utf8',
    )
  }

  /** Upload a file from content/media, or an SVG placeholder when it is absent. */
  async function media(filename: string | undefined, label: string, alt?: string): Promise<number> {
    const name = filename ?? `${slugify(label)}.svg`
    const found = await jsonApi<{ docs: { id: number }[] }>(
      `/api/media?where[filename][equals]=${encodeURIComponent(name)}&limit=1&depth=0`,
    )

    const file = join(ROOT, 'content', 'media', name)
    const ext = extname(name).toLowerCase()
    const bytes = existsSync(file)
      ? readFileSync(file)
      : placeholderSvg(label, token('--sumi-800'))

    const form = new FormData()
    form.append(
      'file',
      new Blob([new Uint8Array(bytes)], { type: MIME[ext] ?? 'image/svg+xml' }),
      name,
    )
    form.append('_payload', JSON.stringify({ alt: alt ?? `${label} cover` }))

    // Re-upload existing media instead of skipping it: regenerating a cover
    // changes both its bytes and its alt text, and a seed that silently keeps
    // the old file makes the article look unchanged. PATCH replaces the file.
    if (found.docs.length > 0) {
      const id = found.docs[0].id
      await jsonApi(`/api/media/${id}`, { method: 'PATCH', body: form })
      return id
    }

    const created = await jsonApi<{ doc: { id: number } }>('/api/media', {
      method: 'POST',
      body: form,
    })
    return created.doc.id
  }

  async function syncPosts(): Promise<number> {
    const posts = loadPosts(ROOT)
    for (const post of posts) {
      const cover = await media(post.cover, post.title, post.coverAlt ?? post.title)
      const ogImage = post.ogImage
        ? await media(post.ogImage, post.title, `${post.title} (social card)`)
        : undefined
      const tags = await Promise.all(post.tags.map(tagId))
      const category = await categoryId(post.category)
      const id = await upsert('posts', post.slug, {
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        cover,
        ...(ogImage ? { ogImage } : {}),
        content: markdownToLexical(post.body.en),
        category,
        tags,
        publishedAt: post.publishedAt,
        _status: post.status,
      })
      if (post.zhTitle || post.body.zh) {
        await translate('posts', id, {
          ...(post.zhTitle ? { title: post.zhTitle } : {}),
          ...(post.zhSlug ? { slug: post.zhSlug } : {}),
          ...(post.zhExcerpt ? { excerpt: post.zhExcerpt } : {}),
          ...(post.body.zh ? { content: markdownToLexical(post.body.zh) } : {}),
        })
      }
    }
    return posts.length
  }

  async function syncProjects(): Promise<number> {
    const projects = loadProjects(ROOT)
    for (const project of projects) {
      const cover = await media(project.cover, project.title)
      const techTags = await Promise.all(project.tags.map(tagId))
      const id = await upsert('projects', project.slug, {
        title: project.title,
        slug: project.slug,
        summary: project.summary,
        designConcept: project.designConcept,
        industry: project.industry,
        description: markdownToLexical(project.body.en),
        thumbnail: cover,
        cardPoster: cover,
        heroMedia: cover,
        techTags,
        interactionNotes: project.interactions,
        techBreakdown: project.tech.map((item) => ({ item })),
        demoSlug: project.demoSlug,
        demoKind: project.demoKind,
        featured: project.featured,
        ...(project.order === undefined ? {} : { order: project.order }),
        _status: project.status,
      })
      await translate('projects', id, {
        ...(project.zhTitle ? { title: project.zhTitle } : {}),
        ...(project.zhSlug ? { slug: project.zhSlug } : {}),
        ...(project.zhSummary ? { summary: project.zhSummary } : {}),
        ...(project.zhDesignConcept ? { designConcept: project.zhDesignConcept } : {}),
        ...(project.body.zh ? { description: markdownToLexical(project.body.zh) } : {}),
        ...(project.zhInteractions.length > 0
          ? { interactionNotes: project.zhInteractions }
          : {}),
      })
    }
    return projects.length
  }

  async function syncContent(): Promise<{ posts: number; projects: number }> {
    const posts = await syncPosts()
    const projects = await syncProjects()
    return { posts, projects }
  }

  return { api, jsonApi, setToken, upsert, translate, translateGlobal, media, syncContent }
}

export type PayloadClient = ReturnType<typeof createClient>
