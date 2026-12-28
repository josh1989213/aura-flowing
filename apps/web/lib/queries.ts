import type { Locale } from '@/i18n/routing'

import { LOCALES, otherLocale, localeHref } from './i18n'
import { getPayloadClient } from './payload'
import type { Inspiration, Post, Project } from '@/payload-types'

/**
 * Common reads, all through the Local API.
 *
 * Access control is NOT applied by the Local API (it defaults to
 * overrideAccess), so "published only" is an explicit `where` here rather
 * than something inherited from the collection config.
 */
const PUBLISHED = { _status: { equals: 'published' } } as const
/**
 * D1 writes are non-transactional on Workers, so an interrupted seed can leave
 * a published parent row with no locale row (undefined slug/title/excerpt).
 * Every localized read must require a localized slug to exist.
 */
const PUBLISHED_LOCALIZED = { and: [PUBLISHED, { slug: { exists: true } }] }

/**
 * Frontend select clauses: `sourcePath` is internal provenance (admin / content
 * only) and must never enter the RSC payload sent to the browser.
 */
const POST_PUBLIC_SELECT = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  content: true,
  cover: true,
  ogImage: true,
  category: true,
  tags: true,
  publishedAt: true,
  sourceProject: true,
  updatedAt: true,
  createdAt: true,
  _status: true,
} as const

const INSPIRATION_PUBLIC_SELECT = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  content: true,
  cover: true,
  ogImage: true,
  stack: true,
  related: true,
  publishedAt: true,
  sourceProject: true,
  updatedAt: true,
  createdAt: true,
  _status: true,
} as const

export async function getSettings(locale: Locale) {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 1 })
}

export async function getFeaturedProjects(locale: Locale, limit = 3) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'projects',
    locale,
    depth: 1,
    limit,
    sort: 'order',
    where: { and: [PUBLISHED_LOCALIZED, { featured: { equals: true } }] },
  })
  return result.docs
}

export async function getProjects(
  locale: Locale,
  options: { industry?: string | null; limit?: number } = {},
) {
  const payload = await getPayloadClient()
  const { industry = null, limit = 24 } = options

  const where = industry ? { and: [PUBLISHED_LOCALIZED, { industry: { equals: industry } }] } : PUBLISHED_LOCALIZED

  const result = await payload.find({
    collection: 'projects',
    locale,
    depth: 1,
    limit,
    sort: 'order',
    where,
  })
  return result.docs
}

export async function getProjectBySlug(locale: Locale, slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'projects',
    locale,
    depth: 2,
    limit: 1,
    where: { and: [PUBLISHED_LOCALIZED, { slug: { equals: slug } }] },
  })
  return result.docs[0] ?? null
}

/**
 * Slug is a localized field (decideLogs/07): `/blog/ink-ring-to-seal` and
 * `/zh-TW/blog/同心圓到朱印` are the same document with different slugs.
 * A locale switch only swaps the prefix, so the URL may carry the other
 * locale's slug. Look in the requested locale first, then the other one.
 *
 * A match in the other locale does NOT mean "render the other locale": the
 * visitor asked for `locale`, and bouncing them back is what the first
 * version did wrong. Re-read the same document in the requested locale
 * (`findByID`) and redirect to its slug there. When that slug falls back to
 * the one already in the URL (an untranslated post), render instead of
 * redirecting, otherwise the redirect would loop on the same URL.
 */
export type SlugResolution<T> =
  | { kind: 'render'; doc: T }
  | { kind: 'redirect'; href: string }
  | null

export async function resolveLocalizedSlug(
  collection: 'posts' | 'projects' | 'inspirations',
  locale: Locale,
  basePath: string,
  slug: string,
): Promise<SlugResolution<Post | Project | Inspiration>> {
  const payload = await getPayloadClient()

  const findIn = async (candidate: Locale) => {
    // `sourcePath` is internal provenance; never let it enter the RSC payload.
    // Payload's `select` inference cannot correlate a union `collection` with
    // its matching select clause, so branch on the literal collection.
    if (collection === 'posts') {
      const result = await payload.find({
        collection: 'posts',
        select: POST_PUBLIC_SELECT,
        locale: candidate,
        depth: 2,
        limit: 1,
        where: { and: [PUBLISHED_LOCALIZED, { slug: { equals: slug } }] },
      })
      return result.docs[0] as unknown as Post
    }
    if (collection === 'inspirations') {
      const result = await payload.find({
        collection: 'inspirations',
        select: INSPIRATION_PUBLIC_SELECT,
        locale: candidate,
        depth: 2,
        limit: 1,
        where: { and: [PUBLISHED_LOCALIZED, { slug: { equals: slug } }] },
      })
      return result.docs[0] as unknown as Inspiration
    }
    const result = await payload.find({
      collection: 'projects',
      locale: candidate,
      depth: 2,
      limit: 1,
      where: { and: [PUBLISHED_LOCALIZED, { slug: { equals: slug } }] },
    })
    return result.docs[0]
  }

  const direct = await findIn(locale)
  if (direct) return { kind: 'render', doc: direct }

  const fallback = await findIn(otherLocale(locale))
  if (!fallback) return null

  let target: { slug?: string | null }
  if (collection === 'posts') {
    const result = await payload.findByID({
      collection: 'posts',
      select: POST_PUBLIC_SELECT,
      id: fallback.id,
      locale,
      depth: 2,
    })
    target = result as unknown as Post
  } else if (collection === 'inspirations') {
    const result = await payload.findByID({
      collection: 'inspirations',
      select: INSPIRATION_PUBLIC_SELECT,
      id: fallback.id,
      locale,
      depth: 2,
    })
    target = result as unknown as Inspiration
  } else {
    target = await payload.findByID({
      collection: 'projects',
      id: fallback.id,
      locale,
      depth: 2,
    })
  }
  if (target.slug === slug) return { kind: 'render', doc: target as Post | Project | Inspiration }

  const targetSlug = target.slug
  if (!targetSlug) return null
  return {
    kind: 'redirect',
    href: localeHref(locale, `${basePath}/${encodeURIComponent(targetSlug)}`),
  }
}

/** The project that follows `order` in the list (wraps to the first). */
export async function getNextProject(locale: Locale, currentOrder: number | null | undefined) {
  const projects = await getProjects(locale)
  if (projects.length === 0) return null
  if (projects.length === 1) return null
  const index = projects.findIndex((p) => p.order === currentOrder)
  return projects[(index + 1) % projects.length] ?? projects[0]
}

export async function getPosts(locale: Locale, options: { limit?: number } = {}) {
  const payload = await getPayloadClient()
  const { limit = 24 } = options
  const result = await payload.find({
    collection: 'posts',
    select: POST_PUBLIC_SELECT,
    locale,
    depth: 1,
    limit,
    sort: '-publishedAt',
    where: PUBLISHED_LOCALIZED,
  })
  return result.docs
}

export async function getPostBySlug(locale: Locale, slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'posts',
    select: POST_PUBLIC_SELECT,
    locale,
    depth: 2,
    limit: 1,
    where: { and: [PUBLISHED_LOCALIZED, { slug: { equals: slug } }] },
  })
  return result.docs[0] ?? null
}

/**
 * Every published document of a collection, paired across locales by id.
 *
 * Slugs are localized (decideLogs/07), so the same post is `/blog/scroll-driven-motion`
 * in English and `/zh-TW/blog/滾動動效` in Chinese. A sitemap that emits both
 * URLs must declare exactly those two as each other's hreflang alternate;
 * recomputing the alternate from one locale's slug produces a URL that does not
 * exist, and Google drops the whole hreflang group when it is inconsistent.
 */
export async function getLocalizedEntries(collection: 'posts' | 'projects' | 'inspirations') {
  const payload = await getPayloadClient()

  const perLocale = await Promise.all(
    LOCALES.map(async (locale) => {
      if (collection === 'posts') {
        const result = await payload.find({
          collection: 'posts',
          select: POST_PUBLIC_SELECT,
          locale,
          depth: 0,
          limit: 200,
          pagination: false,
          where: PUBLISHED_LOCALIZED,
        })
        return [locale, result.docs] as const
      }
      if (collection === 'inspirations') {
        const result = await payload.find({
          collection: 'inspirations',
          select: INSPIRATION_PUBLIC_SELECT,
          locale,
          depth: 0,
          limit: 200,
          pagination: false,
          where: PUBLISHED_LOCALIZED,
        })
        return [locale, result.docs] as const
      }
      const result = await payload.find({
        collection: 'projects',
        locale,
        depth: 0,
        limit: 200,
        pagination: false,
        where: PUBLISHED_LOCALIZED,
      })
      return [locale, result.docs] as const
    }),
  )

  const byId = new Map<number, { id: number; updatedAt: string; slugs: Partial<Record<Locale, string>> }>()
  for (const [locale, docs] of perLocale) {
    for (const doc of docs) {
      const entry = byId.get(doc.id) ?? { id: doc.id, updatedAt: doc.updatedAt, slugs: {} }
      entry.slugs[locale] = doc.slug
      byId.set(doc.id, entry)
    }
  }
  return [...byId.values()]
}

export async function getTags() {
  const payload = await getPayloadClient()
  const result = await payload.find({ collection: 'tags', depth: 0, limit: 100, pagination: false })
  return result.docs
}

export async function getCategories(locale: Locale) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'categories',
    locale,
    depth: 0,
    limit: 100,
    pagination: false,
  })
  return result.docs
}

export async function getTagBySlug(slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'tags',
    depth: 0,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  return result.docs[0] ?? null
}

export async function getCategoryBySlug(locale: Locale, slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'categories',
    locale,
    depth: 0,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  return result.docs[0] ?? null
}

export async function getPostsByTag(locale: Locale, tagId: number) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'posts',
    select: POST_PUBLIC_SELECT,
    locale,
    depth: 1,
    limit: 24,
    sort: '-publishedAt',
    where: { and: [PUBLISHED_LOCALIZED, { tags: { in: [tagId] } }] },
  })
  return result.docs
}

export async function getPostsByCategory(locale: Locale, categoryId: number) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'posts',
    select: POST_PUBLIC_SELECT,
    locale,
    depth: 1,
    limit: 24,
    sort: '-publishedAt',
    where: { and: [PUBLISHED_LOCALIZED, { category: { equals: categoryId } }] },
  })
  return result.docs
}

/** Related posts for the article footer: same category, newest first. */
export async function getRelatedPosts(locale: Locale, post: Post, limit = 2) {
  const categoryId = typeof post.category === 'object' ? post.category.id : post.category
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'posts',
    select: POST_PUBLIC_SELECT,
    locale,
    depth: 1,
    limit,
    sort: '-publishedAt',
    where: {
      and: [PUBLISHED_LOCALIZED, { category: { equals: categoryId } }, { id: { not_equals: post.id } }],
    },
  })
  return result.docs
}

/** Neighbouring posts by publish date, for the article footer. */
export async function getAdjacentPosts(locale: Locale, publishedAt: string) {
  const payload = await getPayloadClient()
  const [older, newer] = await Promise.all([
    payload.find({
      collection: 'posts',
    select: POST_PUBLIC_SELECT,
      locale,
      depth: 0,
      limit: 1,
      sort: '-publishedAt',
      where: { and: [PUBLISHED_LOCALIZED, { publishedAt: { less_than: publishedAt } }] },
    }),
    payload.find({
      collection: 'posts',
    select: POST_PUBLIC_SELECT,
      locale,
      depth: 0,
      limit: 1,
      sort: 'publishedAt',
      where: { and: [PUBLISHED_LOCALIZED, { publishedAt: { greater_than: publishedAt } }] },
    }),
  ])
  return { prev: older.docs[0] ?? null, next: newer.docs[0] ?? null }
}

/* ---------------------------------------------------------------- inspiration */

export async function getInspirations(locale: Locale, options: { limit?: number } = {}) {
  const payload = await getPayloadClient()
  const { limit = 60 } = options
  const result = await payload.find({
    collection: 'inspirations',
    select: INSPIRATION_PUBLIC_SELECT,
    locale,
    depth: 1,
    limit,
    sort: '-publishedAt',
    where: PUBLISHED_LOCALIZED,
  })
  return result.docs
}

export async function getInspirationBySlug(locale: Locale, slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'inspirations',
    select: INSPIRATION_PUBLIC_SELECT,
    locale,
    depth: 2,
    limit: 1,
    where: { and: [PUBLISHED_LOCALIZED, { slug: { equals: slug } }] },
  })
  return result.docs[0] ?? null
}

/**
 * Related notes: the manual `related` list when the author set one, else the
 * notes sharing the most stack tags, newest first, excluding this one.
 */
export async function getRelatedInspirations(locale: Locale, doc: Inspiration, limit = 3) {
  const payload = await getPayloadClient()
  const manual = (doc.related ?? []).map((entry) => (typeof entry === 'object' ? entry.id : entry))
  if (manual.length > 0) {
    const result = await payload.find({
      collection: 'inspirations',
    select: INSPIRATION_PUBLIC_SELECT,
      locale,
      depth: 0,
      limit,
      where: { and: [PUBLISHED_LOCALIZED, { id: { in: manual } }] },
    })
    return result.docs
  }

  const stack = (doc.stack ?? []).map((entry) => (typeof entry === 'object' ? entry.id : entry))
  const result = await payload.find({
    collection: 'inspirations',
    select: INSPIRATION_PUBLIC_SELECT,
    locale,
    depth: 0,
    limit,
    sort: '-publishedAt',
    where: {
      and: [
        PUBLISHED_LOCALIZED,
        { id: { not_equals: doc.id } },
        ...(stack.length > 0 ? [{ stack: { in: stack } }] : []),
      ],
    },
  })
  return result.docs
}

/** Neighbouring notes by publish date, for the article footer. */
export async function getAdjacentInspirations(locale: Locale, publishedAt: string) {
  const payload = await getPayloadClient()
  const [older, newer] = await Promise.all([
    payload.find({
      collection: 'inspirations',
    select: INSPIRATION_PUBLIC_SELECT,
      locale,
      depth: 0,
      limit: 1,
      sort: '-publishedAt',
      where: { and: [PUBLISHED_LOCALIZED, { publishedAt: { less_than: publishedAt } }] },
    }),
    payload.find({
      collection: 'inspirations',
    select: INSPIRATION_PUBLIC_SELECT,
      locale,
      depth: 0,
      limit: 1,
      sort: 'publishedAt',
      where: { and: [PUBLISHED_LOCALIZED, { publishedAt: { greater_than: publishedAt } }] },
    }),
  ])
  return { prev: older.docs[0] ?? null, next: newer.docs[0] ?? null }
}
