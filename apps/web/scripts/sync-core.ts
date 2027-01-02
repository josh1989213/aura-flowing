/**
 * Shared REST client + content sync used by scripts/sync-content.ts and
 * scripts/seed.ts.
 *
 * The repo content (content/posts, content/projects, content/media) is the
 * source of truth. Documents are matched by slug and patched, media by
 * filename, so re-running is always safe.
 */
import { existsSync, readFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { markdownToLexical } from '../lib/lexical-from-markdown.ts'
import { loadInspirations, loadPosts, loadProjects, loadTags } from './content-loader.ts'

export type Json = Record<string, unknown>

function fileUrlToPathIfFile(url: string): string | undefined {
  return url.startsWith('file:') ? fileURLToPath(url) : undefined
}

export const ROOT =
  fileUrlToPathIfFile(new URL('../../..', import.meta.url).href) ??
  resolve(process.cwd(), '../..')

const TOKENS_CSS =
  fileUrlToPathIfFile(new URL('../app/tokens.css', import.meta.url).href) ??
  resolve(ROOT, 'apps/web/app/tokens.css')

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
  const css = readFileSync(TOKENS_CSS, 'utf8')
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

  /**
   * Pause between write requests. The production Worker runs on a small CPU
   * budget, so a tight loop of document writes trips "Worker exceeded
   * resource limits" (503). Syncing a batch of docs is not latency-sensitive,
   * so we space writes out and retry transient failures instead.
   */
  const THROTTLE_MS = Number(process.env.SYNC_THROTTLE_MS ?? 400)
  const MAX_RETRIES = Number(process.env.SYNC_MAX_RETRIES ?? 6)

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  function setToken(token: string) {
    authToken = token
  }

  async function api(path: string, init: RequestInit = {}): Promise<Response> {
    const url = `${base}${path}`
    const headers = {
      ...(init.headers as Record<string, string>),
      ...(authToken ? { Authorization: `JWT ${authToken}` } : {}),
    }
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(url, { ...init, headers })
      // 503 / 429 are the Worker's overload signal, and an empty JSON body is a
      // truncated response: both are retried rather than failing the sync.
      const retryable = res.status === 503 || res.status === 429
      if (!retryable || attempt >= MAX_RETRIES) return res
      await sleep(THROTTLE_MS * attempt)
    }
  }

  async function jsonApi<T = Json>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await api(path, init)
    const text = await res.text()
    let body: T
    try {
      body = JSON.parse(text) as T
    } catch {
      throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: empty or non-JSON body`)
    }
    if (!res.ok) {
      throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${JSON.stringify(body)}`)
    }
    // Space out writes (and any explicit throttle) so the Worker is not
    // hammered by a back-to-back batch of upserts.
    if (!['GET', 'HEAD'].includes(init.method ?? 'GET')) await sleep(THROTTLE_MS)
    return body
  }

  /**
   * Find by slug (any status), else by a legacy slug, else create. Same
   * contract as the local client: a rename updates the existing document
   * instead of adding a second one, and duplicates left by an earlier rename
   * collapse to the lowest id.
   */
  async function upsert(
    collection: string,
    slug: string,
    data: Json,
    options: { legacySlugs?: string[] } = {},
  ): Promise<number> {
    const legacy = (options.legacySlugs ?? []).filter((value) => value && value !== slug)
    const find = (value: string) =>
      jsonApi<{ docs: { id: number }[] }>(
        `/api/${collection}?where[slug][equals]=${encodeURIComponent(value)}&limit=1&depth=0`,
      )

    const byId = new Map<number, { id: number }>()
    const collect = async (value: string) => {
      const found = await find(value)
      for (const doc of found.docs) byId.set(doc.id, doc)
    }
    await collect(slug)
    for (const value of legacy) await collect(value)

    if (byId.size === 0) {
      const created = await jsonApi<{ doc: { id: number } }>(`/api/${collection}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      return created.doc.id
    }

    const sorted = [...byId.values()].sort((a, b) => a.id - b.id)
    const keep = sorted[0].id
    await jsonApi(`/api/${collection}/${keep}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    for (const extra of sorted.slice(1)) {
      await jsonApi(`/api/${collection}/${extra.id}`, { method: 'DELETE' })
    }
    return keep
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
    // The shared dictionary is authoritative: an unknown tag is an authoring
    // mistake, not something to invent a slug for (slugify gives `three-js`).
    const entry = loadTags(ROOT).find(
      (tag) => tag.slug === title || tag.title.toLowerCase() === title.toLowerCase(),
    )
    if (!entry) {
      throw new Error(`Tag "${title}" is missing from content/tags.md`)
    }
    return stackId(entry.slug)
  }

  /**
   * content/tags.md is the tag dictionary: create every tag (parents first),
   * then PATCH each child's `parent`, then delete tags no longer listed.
   * Tag slugs in the file are authoritative, so `three.js` stays `three.js`
   * instead of being re-slugified to `three-js`.
   */
  async function syncTags(): Promise<number> {
    const entries = loadTags(ROOT)
    if (entries.length === 0) return 0
    const ids = new Map<string, number>()
    for (const entry of entries) {
      ids.set(entry.slug, await upsert('tags', entry.slug, { title: entry.title, slug: entry.slug }))
    }
    for (const entry of entries) {
      if (!entry.parent) continue
      const parent = ids.get(entry.parent)
      if (parent === undefined) {
        throw new Error(`content/tags.md: "${entry.slug}" has unknown parent "${entry.parent}"`)
      }
      const id = ids.get(entry.slug)
      if (id === undefined) continue
      await jsonApi(`/api/tags/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parent }),
      })
    }
    // Prune is a separate step, run after content sync (see syncContent):
    // a tag still referenced by a doc must surface as an error there first.
    return entries.length
  }

  /** Delete tags that are no longer in content/tags.md. */
  async function pruneTags(): Promise<number> {
    const entries = loadTags(ROOT)
    if (entries.length === 0) return 0
    const keep = new Set(entries.map((entry) => entry.slug))
    const existing = await jsonApi<{ docs: { id: number; slug: string }[] }>(
      '/api/tags?limit=500&depth=0',
    )
    let removed = 0
    for (const tag of existing.docs) {
      if (keep.has(tag.slug)) continue
      await jsonApi(`/api/tags/${tag.id}`, { method: 'DELETE' })
      removed++
    }
    return removed
  }

  /** Stack slugs are resolved through content/tags.md first, then created. */
  async function stackId(slug: string): Promise<number> {
    const entry = loadTags(ROOT).find((tag) => tag.slug === slug)
    return upsert('tags', slug, { title: entry?.title ?? slug, slug })
  }

  async function categoryId(title: string): Promise<number> {
    return upsert('categories', slugify(title), { title, slug: slugify(title) })
  }

  /** Frontmatter `sourceProject` holds a project slug; an unknown slug is an authoring error. */
  async function projectId(slug: string): Promise<number> {
    const found = await jsonApi<{ docs: { id: number }[] }>(
      `/api/projects?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`,
    )
    const id = found.docs[0]?.id
    if (id === undefined) {
      throw new Error(`sourceProject "${slug}" matches no document in projects`)
    }
    return id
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
  async function media(
    filename: string | undefined,
    label: string,
    alt?: string,
    options: { replace?: boolean; overwrite?: boolean } = {},
  ): Promise<number> {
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
    // Payload 3.96 strips `filename` from req.data, so this alone cannot stop
    // getSafeFileName() from suffixing a PATCH upload; POST keeps it for parity
    // with the local client and never collides when no doc with `name` exists.
    form.append('filename', name)
    form.append('_payload', JSON.stringify({ alt: alt ?? `${label} cover` }))

    const assertFilename = (doc: { id: number; filename?: string }) => {
      if (doc.filename && doc.filename !== name) {
        throw new Error(
          `Media filename drift: expected "${name}", received "${doc.filename}" (id ${doc.id})`,
        )
      }
      return doc.id
    }

    // Payload REST PATCH defaults overwriteExistingFiles = false, so sending a
    // `file` part for an existing filename makes getSafeFileName() increment it
    // (-1, -2, -3...) and deletes the old R2 object. That breaks hardcoded
    // frontend URLs such as /api/media/file/maker-portrait.mp4.
    //
    // For normal (referenced) media, patch metadata only via JSON: no `file`
    // part means Payload never calls getSafeFileName(), and numeric document
    // IDs referenced by posts/projects/inspirations stay intact. For media
    // whose bytes genuinely change (e.g. a replaced card preview), callers
    // pass `overwrite: true` to DELETE the doc (cloud storage removes its R2
    // object) then POST fresh bytes under the exact same filename — keeping the
    // filename stable without relying on Payload's unsupported REST overwrite
    // flag. Only the explicitly unreferenced maker portrait uses `replace`.
    if (found.docs.length > 0) {
      const id = found.docs[0].id
      if (options.replace || options.overwrite) {
        await jsonApi(`/api/media/${id}`, { method: 'DELETE' })
        const created = await jsonApi<{ doc: { id: number; filename?: string } }>('/api/media', {
          method: 'POST',
          body: form,
        })
        return assertFilename(created.doc)
      }
      const patched = await jsonApi<{ doc: { id: number; filename?: string } }>(
        `/api/media/${id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ alt: alt ?? `${label} cover` }),
        },
      )
      return assertFilename(patched.doc)
    }

    const created = await jsonApi<{ doc: { id: number; filename?: string } }>('/api/media', {
      method: 'POST',
      body: form,
    })
    return assertFilename(created.doc)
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
      const sourceProject = post.sourceProject ? await projectId(post.sourceProject) : undefined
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
        ...(sourceProject !== undefined ? { sourceProject } : {}),
        ...(post.sourcePath ? { sourcePath: post.sourcePath } : {}),
        _status: post.status,
      })
      if (post.zhTitle || post.body.zh) {
        await translate('posts', id, {
          ...(post.zhTitle ? { title: post.zhTitle } : {}),
          ...(post.zhSlug ? { slug: post.zhSlug } : {}),
          ...(post.zhExcerpt ? { excerpt: post.zhExcerpt } : {}),
          ...(post.body.zh ? { content: markdownToLexical(post.body.zh) } : {}),
          ...(sourceProject !== undefined ? { sourceProject } : {}),
          ...(post.sourcePath ? { sourcePath: post.sourcePath } : {}),
        })
      }
    }
    return posts.length
  }

  async function syncProjects(): Promise<number> {
    const projects = loadProjects(ROOT)
    for (const project of projects) {
      // The SaaS card preview and its 1s WebP poster are regenerated from the
      // client's capture; force REST bytes to match content/media before the
      // project relationship is patched.
      const saasBytes = project.slug === 'saas-dashboard'
      const cover = await media(project.cover, project.title, undefined, {
        overwrite: saasBytes,
      })
      const cardVideo = project.cardVideo
        ? await media(project.cardVideo, project.title, `${project.title} preview`, {
            overwrite: saasBytes,
          })
        : undefined
      const techTags = await Promise.all(project.tags.map(tagId))
      const id = await upsert(
        'projects',
        project.slug,
        {
          title: project.title,
          slug: project.slug,
          summary: project.summary,
          designConcept: project.designConcept,
          industry: project.industry,
          description: markdownToLexical(project.body.en),
          thumbnail: cover,
          cardPoster: cover,
          heroMedia: cover,
          ...(cardVideo ? { cardVideo } : {}),
          techTags,
          interactionNotes: project.interactions,
          techBreakdown: project.tech.map((item) => ({ item })),
          demoSlug: project.demoSlug ?? null,
          demoKind: project.demoKind,
          featured: project.featured,
          ...(project.order === undefined ? {} : { order: project.order }),
          _status: project.status,
        },
        { legacySlugs: project.legacySlugs },
      )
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

  async function syncInspirations(): Promise<number> {
    // SYNC_ONLY_INSPIRATION=<slug> pushes one article at a time, which keeps
    // each run well under the Worker's CPU budget on the production site.
    const only = process.env.SYNC_ONLY_INSPIRATION
    const entries = loadInspirations(ROOT).filter((entry) => !only || entry.slug === only)
    if (only && entries.length === 0) {
      throw new Error(`SYNC_ONLY_INSPIRATION="${only}" matches no file in content/inspirations`)
    }
    for (const entry of entries) {
      const cover = entry.cover
        ? await media(entry.cover, entry.title, entry.coverAlt ?? entry.title)
        : undefined
      const ogImage = entry.ogImage
        ? await media(entry.ogImage, entry.title, `${entry.title} (social card)`)
        : undefined
      const stack = await Promise.all(entry.stack.map(stackId))
      const related = (await Promise.all(entry.related.map(upsertInspirationRef))).filter(
        (id): id is number => id !== null,
      )
      const sourceProject = entry.sourceProject ? await projectId(entry.sourceProject) : undefined
      const id = await upsert('inspirations', entry.slug, {
        title: entry.title,
        slug: entry.slug,
        excerpt: entry.excerpt,
        ...(cover ? { cover } : {}),
        ...(ogImage ? { ogImage } : {}),
        content: markdownToLexical(entry.body.en),
        stack,
        ...(related.length > 0 ? { related } : {}),
        publishedAt: entry.publishedAt,
        ...(sourceProject !== undefined ? { sourceProject } : {}),
        ...(entry.sourcePath ? { sourcePath: entry.sourcePath } : {}),
        _status: entry.status,
      })
      if (entry.zhTitle || entry.body.zh) {
        await translate('inspirations', id, {
          ...(entry.zhTitle ? { title: entry.zhTitle } : {}),
          ...(entry.zhSlug ? { slug: entry.zhSlug } : {}),
          ...(entry.zhExcerpt ? { excerpt: entry.zhExcerpt } : {}),
          ...(entry.body.zh ? { content: markdownToLexical(entry.body.zh) } : {}),
          ...(sourceProject !== undefined ? { sourceProject } : {}),
          ...(entry.sourcePath ? { sourcePath: entry.sourcePath } : {}),
        })
      }
    }
    return entries.length
  }

  /** `related:` is a list of inspiration slugs; a missing target is skipped. */
  async function upsertInspirationRef(slug: string): Promise<number | null> {
    const found = await jsonApi<{ docs: { id: number }[] }>(
      `/api/inspirations?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`,
    )
    return found.docs[0]?.id ?? null
  }

  async function syncContent(): Promise<{ posts: number; projects: number; inspirations: number }> {
    // SYNC_SECTIONS=tags,posts,projects,inspirations,media narrows a run. Pushing
    // every section at once is what trips the Worker's CPU limit, so a
    // targeted run (e.g. inspirations only) is the safe way to publish.
    const sections = new Set(
      (process.env.SYNC_SECTIONS ?? 'tags,posts,projects,inspirations,media')
        .split(',')
        .map((section) => section.trim())
        .filter(Boolean),
    )
    if (sections.has('tags')) await syncTags()
    const posts = sections.has('posts') ? await syncPosts() : 0
    const projects = sections.has('projects') ? await syncProjects() : 0
    const inspirations = sections.has('inspirations') ? await syncInspirations() : 0
    // Maker signature media (home.md 02) is not referenced by any collection
    // field, so upload it explicitly when the media section is enabled. Both
    // URLs are hardcoded in MakerSignature.tsx, so their bytes must be
    // replaceable without ever letting Payload suffix the filename.
    if (sections.has('media')) {
      await media('maker-portrait.mp4', 'Maker portrait', 'Portrait of the maker flashing a peace sign', {
        replace: true,
      })
      await media(
        'maker-portrait.webp',
        'Maker portrait poster',
        'Portrait of the maker flashing a peace sign',
        { replace: true },
      )
    }
    // Only after every doc is written: a tag still referenced would fail the
    // delete here, which is the signal that content/tags.md is out of date.
    if (sections.has('tags') && sections.has('inspirations')) await pruneTags()
    return { posts, projects, inspirations }
  }

  return { api, jsonApi, setToken, upsert, translate, translateGlobal, media, syncContent }
}

export type PayloadClient = ReturnType<typeof createClient>
