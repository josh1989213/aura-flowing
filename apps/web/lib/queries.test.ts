import { beforeEach, describe, expect, it, vi } from 'vitest'

const find = vi.fn()
const findByID = vi.fn()
vi.mock('./payload', () => ({
  getPayloadClient: () => Promise.resolve({ find, findByID }),
}))

import { getInspirations, getPosts, resolveLocalizedSlug } from './queries'

function hit(slug: string, id = 1) {
  return { docs: [{ id, slug }] }
}

const miss = { docs: [] }

function hasOmittedInternalField(args: { select?: unknown }): boolean {
  const select = args.select
  if (!select || typeof select !== 'object') return false
  const entries = Object.entries(select as Record<string, unknown>)
  return (
    entries.some(([key, value]) => key === 'sourcePath' && value === false) ||
    (entries.length > 0 && !entries.some(([key, value]) => key === 'sourcePath' && value === true))
  )
}

/** Matches Payload `slug: { exists: true }`, ignores the `_status` sibling clause. */
function whereRequiresSlug(where: unknown): boolean {
  if (!where || typeof where !== 'object') return false
  if ('slug' in where) {
    const slug = (where as { slug?: unknown }).slug
    return (
      slug === 'exists' ||
      (typeof slug === 'object' &&
        slug !== null &&
        'exists' in slug &&
        (slug as { exists: unknown }).exists === true)
    )
  }
  if ('and' in where && Array.isArray((where as { and: unknown[] }).and)) {
    return (where as { and: unknown[] }).and.some(whereRequiresSlug)
  }
  return false
}

describe('resolveLocalizedSlug', () => {
  beforeEach(() => {
    find.mockReset()
    findByID.mockReset()
  })

  it('renders in the current locale when the slug exists there', async () => {
    find.mockResolvedValueOnce(hit('ink-ring-to-seal'))

    const result = await resolveLocalizedSlug('posts', 'en', '/blog', 'ink-ring-to-seal')

    expect(result).toEqual({ kind: 'render', doc: { id: 1, slug: 'ink-ring-to-seal' } })
    expect(find).toHaveBeenCalledTimes(1)
    expect(find.mock.calls[0][0].locale).toBe('en')
    expect(whereRequiresSlug(find.mock.calls[0][0].where)).toBe(true)
    expect(findByID).not.toHaveBeenCalled()
  })

  it('redirects to the requested locale with its own slug when the other locale has it', async () => {
    find.mockResolvedValueOnce(miss).mockResolvedValueOnce(hit('合作流程的線', 6))
    findByID.mockResolvedValueOnce({ id: 6, slug: 'process-line-draw' })

    const result = await resolveLocalizedSlug('posts', 'en', '/blog', '合作流程的線')

    expect(result).toEqual({ kind: 'redirect', href: '/blog/process-line-draw' })
    expect(findByID).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'posts', id: 6, locale: 'en' }),
    )
  })

  it('adds the locale prefix for zh-TW redirects and keeps non-ASCII slugs encoded', async () => {
    find.mockResolvedValueOnce(miss).mockResolvedValueOnce(hit('process-line-draw', 6))
    findByID.mockResolvedValueOnce({ id: 6, slug: '合作流程的線' })

    const result = await resolveLocalizedSlug('posts', 'zh-TW', '/blog', 'process-line-draw')

    expect(result).toEqual({
      kind: 'redirect',
      href: `/zh-TW/blog/${encodeURIComponent('合作流程的線')}`,
    })
  })

  it('renders the target locale document when its slug falls back to the same value', async () => {
    find.mockResolvedValueOnce(miss).mockResolvedValueOnce(hit('payload-on-workers', 3))
    findByID.mockResolvedValueOnce({ id: 3, slug: 'payload-on-workers' })

    const result = await resolveLocalizedSlug('posts', 'zh-TW', '/blog', 'payload-on-workers')

    expect(result).toEqual({ kind: 'render', doc: { id: 3, slug: 'payload-on-workers' } })
  })

  it('returns null when neither locale has the slug', async () => {
    find.mockResolvedValue(miss)

    const result = await resolveLocalizedSlug('posts', 'zh-TW', '/blog', 'no-such-post')

    expect(result).toBeNull()
    expect(find).toHaveBeenCalledTimes(2)
    expect(findByID).not.toHaveBeenCalled()
  })
})

describe('locale-less shell guard and internal field isolation', () => {
  beforeEach(() => {
    find.mockReset()
    findByID.mockReset()
    find.mockResolvedValue({ docs: [] })
  })

  it('requires slug existence and omits sourcePath in getPosts', async () => {
    await getPosts('en')
    expect(whereRequiresSlug(find.mock.calls[0][0].where)).toBe(true)
    expect(find.mock.calls[0][0].where.and).toContainEqual(PUBLISHED_MATCH)
    expect(hasOmittedInternalField(find.mock.calls[0][0])).toBe(true)
  })

  it('requires slug existence and omits sourcePath in getInspirations', async () => {
    await getInspirations('en')
    expect(whereRequiresSlug(find.mock.calls[0][0].where)).toBe(true)
    expect(find.mock.calls[0][0].where.and).toContainEqual(PUBLISHED_MATCH)
    expect(hasOmittedInternalField(find.mock.calls[0][0])).toBe(true)
  })
})

const PUBLISHED_MATCH = { _status: { equals: 'published' } }
