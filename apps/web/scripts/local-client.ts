/**
 * Local API equivalent of sync-core's REST client.
 *
 * Used by standalone Node seed scripts with real D1 / R2 bindings from
 * getPlatformProxy(). No HTTP, no JWT, no webpack dev compiler.
 *
 * The repo content (content/posts, content/projects, content/inspirations,
 * content/media) is the source of truth. Documents are matched by slug and
 * media by filename, so re-running is always safe.
 */
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'

import { markdownToLexical } from '../lib/lexical-from-markdown.ts'
import { loadInspirations, loadPosts, loadProjects, loadTags } from './content-loader.ts'
import { ROOT, token } from './sync-core.ts'

export type Json = Record<string, unknown>

/** Minimal structural type of the Payload Local API used by this client. */
export interface LocalPayload {
  find: (args: {
    collection: string
    where?: Record<string, unknown>
    limit?: number
    depth?: number
  }) => Promise<{ docs: Record<string, unknown>[] }>
  create: (args: { collection: string; data: Json; file?: LocalFile }) => Promise<{ id: number }>
  update: (args: {
    collection: string
    id: number
    data: Json
    file?: LocalFile
    overwriteExistingFiles?: boolean
    locale?: string
    fallbackLocale?: false
  }) => Promise<{ id: number }>
  delete: (args: { collection: string; id: number }) => Promise<unknown>
  updateGlobal: (args: {
    slug: string
    data: Json
    locale?: string
    fallbackLocale?: false
  }) => Promise<unknown>
}

export interface LocalFile {
  name: string
  data: Buffer
  mimetype: string
  size: number
}

const MIME: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

export function createLocalClient(payload: LocalPayload, root: string = ROOT) {
  /**
   * Find by slug (any status), else by a legacy slug, else create.
   *
   * A renamed slug must update the existing document, not create a second
   * one: the projects collection has no unique constraint on slug, so an
   * upsert that only looks at the new slug leaves the old row behind and the
   * list shows the same work twice. When several rows match (the duplicate a
   * previous rename already produced), keep the lowest id — the original with
   * its version history — and delete the rest.
   */
  async function upsert(
    collection: string,
    slug: string,
    data: Json,
    options: { legacySlugs?: string[] } = {},
  ): Promise<number> {
    const legacy = (options.legacySlugs ?? []).filter((value) => value && value !== slug)
    const find = (value: string) =>
      payload.find({
        collection,
        where: { slug: { equals: value } },
        limit: 1,
        depth: 0,
      })

    const byId = new Map<number, Record<string, unknown>>()
    const collect = async (value: string) => {
      const found = await find(value)
      for (const doc of found.docs) byId.set(doc.id as number, doc)
    }
    await collect(slug)
    for (const value of legacy) await collect(value)

    if (byId.size === 0) {
      const created = await payload.create({ collection, data: { ...data, slug } })
      return created.id
    }

    const sorted = [...byId.values()].sort((a, b) => (a.id as number) - (b.id as number))
    const keep = sorted[0].id as number
    await payload.update({ collection, id: keep, data: { ...data, slug } })
    for (const extra of sorted.slice(1)) {
      await payload.delete({ collection, id: extra.id as number })
    }
    return keep
  }

  /** Write the zh-TW translation of a document (localized fields only). */
  async function translate(collection: string, id: number, data: Json) {
    await payload.update({
      collection,
      id,
      locale: 'zh-TW',
      fallbackLocale: false,
      data,
    })
  }

  /** Write the zh-TW translation of a global. */
  async function translateGlobal(slug: string, data: Json) {
    await payload.updateGlobal({
      slug,
      locale: 'zh-TW',
      fallbackLocale: false,
      data,
    })
  }

  async function updateGlobal(slug: string, data: Json) {
    await payload.updateGlobal({ slug, data })
  }

  function slugify(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  }

  async function tagId(title: string): Promise<number> {
    const entry = loadTags(root).find(
      (tag) => tag.slug === title || tag.title.toLowerCase() === title.toLowerCase(),
    )
    if (!entry) {
      throw new Error(`Tag "${title}" is missing from content/tags.md`)
    }
    return stackId(entry.slug)
  }

  /** content/tags.md is the tag dictionary: create every tag (parents first), then PATCH parent. */
  async function syncTags(): Promise<number> {
    const entries = loadTags(root)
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
      await payload.update({ collection: 'tags', id, data: { parent } })
    }
    return entries.length
  }

  /** Delete tags that are no longer in content/tags.md. */
  async function pruneTags(keepSlugs?: string[]): Promise<number> {
    const keep = new Set(keepSlugs ?? loadTags(root).map((entry) => entry.slug))
    if (keep.size === 0) return 0
    const existing = await payload.find({ collection: 'tags', limit: 500, depth: 0 })
    let removed = 0
    for (const tag of existing.docs) {
      if (keep.has(tag.slug as string)) continue
      await payload.delete({ collection: 'tags', id: tag.id as number })
      removed++
    }
    return removed
  }

  async function stackId(slug: string): Promise<number> {
    const entry = loadTags(root).find((tag) => tag.slug === slug)
    return upsert('tags', slug, { title: entry?.title ?? slug, slug })
  }

  async function categoryId(title: string): Promise<number> {
    return upsert('categories', slugify(title), { title, slug: slugify(title) })
  }

  /** Frontmatter `sourceProject` holds a project slug; an unknown slug is an authoring error. */
  async function projectId(slug: string): Promise<number> {
    const found = await payload.find({
      collection: 'projects',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
    const id = found.docs[0]?.id
    if (id === undefined) {
      throw new Error(`sourceProject "${slug}" matches no document in projects`)
    }
    return id as number
  }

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

  function mediaFile(filename: string, label: string): { file: LocalFile; name: string } {
    const path = join(root, 'content', 'media', filename)
    const ext = extname(filename).toLowerCase()
    const data = existsSync(path) ? readFileSync(path) : placeholderSvg(label, token('--sumi-800'))
    return {
      name: filename,
      file: {
        name: filename,
        data,
        mimetype: MIME[ext] ?? 'image/svg+xml',
        size: data.length,
      },
    }
  }

  /** Upload a file from content/media, or an SVG placeholder when it is absent. */
  async function media(filename: string | undefined, label: string, alt?: string): Promise<number> {
    const name = filename ?? `${slugify(label)}.svg`
    const found = await payload.find({
      collection: 'media',
      where: { filename: { equals: name } },
      limit: 1,
      depth: 0,
    })
    const { file } = mediaFile(name, label)
    const data = { alt: alt ?? `${label} cover` }

    // Re-upload existing media instead of skipping it: regenerating a cover
    // changes both its bytes and its alt text.
    if (found.docs.length > 0) {
      const id = found.docs[0].id as number
      await payload.update({
        collection: 'media',
        id,
        data,
        file,
        overwriteExistingFiles: true,
      })
      return id
    }

    const created = await payload.create({ collection: 'media', data, file })
    return created.id
  }

  async function syncPosts(): Promise<number> {
    const posts = loadPosts(root)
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
    const projects = loadProjects(root)
    for (const project of projects) {
      const cover = await media(project.cover, project.title)
      const cardVideo = project.cardVideo
        ? await media(project.cardVideo, project.title, `${project.title} preview`)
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

  async function upsertInspirationRef(slug: string): Promise<number | null> {
    const found = await payload.find({
      collection: 'inspirations',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
    return (found.docs[0]?.id as number | undefined) ?? null
  }

  async function syncInspirations(): Promise<number> {
    const only = process.env.SYNC_ONLY_INSPIRATION
    const entries = loadInspirations(root).filter((entry) => !only || entry.slug === only)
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

  async function syncContent(): Promise<{ posts: number; projects: number; inspirations: number }> {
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
    // field, so upload it explicitly when the media section is enabled.
    if (sections.has('media')) {
      await media('maker-portrait.mp4', 'Maker portrait', 'Portrait of the maker flashing a peace sign')
      await media('maker-portrait.webp', 'Maker portrait poster', 'Portrait of the maker flashing a peace sign')
    }
    if (sections.has('tags') && sections.has('inspirations')) await pruneTags()
    return { posts, projects, inspirations }
  }

  return {
    upsert,
    translate,
    translateGlobal,
    updateGlobal,
    media,
    syncTags,
    pruneTags,
    syncPosts,
    syncProjects,
    syncInspirations,
    syncContent,
  }
}

export type LocalClient = ReturnType<typeof createLocalClient>
