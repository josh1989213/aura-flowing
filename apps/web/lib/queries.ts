import type { Locale } from '@/i18n/routing'

import { getPayloadClient } from './payload'

/**
 * Common reads, all through the Local API.
 *
 * Access control is NOT applied by the Local API (it defaults to
 * overrideAccess), so "published only" is an explicit `where` here rather
 * than something inherited from the collection config.
 */
const PUBLISHED = { _status: { equals: 'published' } } as const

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
    where: { and: [PUBLISHED, { featured: { equals: true } }] },
  })
  return result.docs
}

export async function getProjects(
  locale: Locale,
  options: { industry?: string | null; limit?: number } = {},
) {
  const payload = await getPayloadClient()
  const { industry = null, limit = 24 } = options

  const where = industry ? { and: [PUBLISHED, { industry: { equals: industry } }] } : PUBLISHED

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
    where: { and: [PUBLISHED, { slug: { equals: slug } }] },
  })
  return result.docs[0] ?? null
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
    locale,
    depth: 1,
    limit,
    sort: '-publishedAt',
    where: PUBLISHED,
  })
  return result.docs
}

export async function getPostBySlug(locale: Locale, slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'posts',
    locale,
    depth: 2,
    limit: 1,
    where: { and: [PUBLISHED, { slug: { equals: slug } }] },
  })
  return result.docs[0] ?? null
}

/** Neighbouring posts by publish date, for the article footer. */
export async function getAdjacentPosts(locale: Locale, publishedAt: string) {
  const payload = await getPayloadClient()
  const [older, newer] = await Promise.all([
    payload.find({
      collection: 'posts',
      locale,
      depth: 0,
      limit: 1,
      sort: '-publishedAt',
      where: { and: [PUBLISHED, { publishedAt: { less_than: publishedAt } }] },
    }),
    payload.find({
      collection: 'posts',
      locale,
      depth: 0,
      limit: 1,
      sort: 'publishedAt',
      where: { and: [PUBLISHED, { publishedAt: { greater_than: publishedAt } }] },
    }),
  ])
  return { prev: older.docs[0] ?? null, next: newer.docs[0] ?? null }
}
