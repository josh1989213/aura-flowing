import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'
import { createLocalClient, type LocalPayload } from './local-client.ts'

type AnyDoc = Record<string, unknown>

function makePayload(overrides: Partial<LocalPayload> = {}) {
  const docs = new Map<string, AnyDoc[]>()
  const payload = {
    find: vi.fn(async ({ collection, where }: { collection: string; where?: AnyDoc }) => {
      const list = docs.get(collection) ?? []
      if (!where) return { docs: list }
      const slug = (where.slug as AnyDoc)?.equals
      const filename = (where.filename as AnyDoc)?.equals
      return {
        docs: list.filter(
          (doc) =>
            (slug !== undefined && doc.slug === slug) ||
            (filename !== undefined && doc.filename === filename),
        ),
      }
    }),
    create: vi.fn(async ({ collection, data }: { collection: string; data: AnyDoc }) => {
      const list = docs.get(collection) ?? []
      const doc = { id: list.length + 1, ...data }
      docs.set(collection, [...list, doc])
      return doc
    }),
    update: vi.fn(async ({ collection, id, data }: { collection: string; id: number; data: AnyDoc }) => {
      const list = docs.get(collection) ?? []
      const index = list.findIndex((doc) => doc.id === id)
      if (index < 0) throw new Error(`Missing ${collection}:${id}`)
      const doc = { ...list[index], ...data }
      list[index] = doc
      return doc
    }),
    delete: vi.fn(async ({ collection, id }: { collection: string; id: number }) => {
      const list = docs.get(collection) ?? []
      docs.set(
        collection,
        list.filter((doc) => doc.id !== id),
      )
      return {}
    }),
    updateGlobal: vi.fn(async () => ({})),
    ...overrides,
  } as unknown as LocalPayload
  return { payload, docs }
}

describe('createLocalClient', () => {
  it('upserts by slug without duplicating documents', async () => {
    const { payload } = makePayload()
    const client = createLocalClient(payload)

    const first = await client.upsert('posts', 'hello', { title: 'Hello' })
    const second = await client.upsert('posts', 'hello', { title: 'Hello v2' })

    expect(first).toBe(1)
    expect(second).toBe(first)
    expect(payload.find).toHaveBeenCalledWith({
      collection: 'posts',
      where: { slug: { equals: 'hello' } },
      limit: 1,
      depth: 0,
    })
    expect(payload.update).toHaveBeenCalledWith({
      collection: 'posts',
      id: first,
      data: { title: 'Hello v2', slug: 'hello' },
    })
  })

  it('writes zh-TW with fallbackLocale false', async () => {
    const { payload } = makePayload()
    const client = createLocalClient(payload)
    const id = await client.upsert('projects', 'arch', { title: 'Arch' })

    await client.translate('projects', id, { title: '建築' })

    expect(payload.update).toHaveBeenLastCalledWith({
      collection: 'projects',
      id,
      locale: 'zh-TW',
      fallbackLocale: false,
      data: { title: '建築' },
    })
  })

  it('updates globals for the zh-TW locale', async () => {
    const { payload } = makePayload()
    const client = createLocalClient(payload)

    await client.translateGlobal('settings', { siteName: '光流' })

    expect(payload.updateGlobal).toHaveBeenCalledWith({
      slug: 'settings',
      locale: 'zh-TW',
      fallbackLocale: false,
      data: { siteName: '光流' },
    })
  })

  it('passes a Buffer-backed file object to payload.create for media', async () => {
    const { payload } = makePayload()
    const client = createLocalClient(payload)

    const id = await client.media('card.svg', 'Demo', 'Demo cover')

    expect(payload.create).toHaveBeenCalledTimes(1)
    const call = vi.mocked(payload.create).mock.calls[0][0] as AnyDoc
    expect(call.collection).toBe('media')
    expect(call.data).toEqual({ alt: 'Demo cover' })
    expect(call.file).toMatchObject({ name: 'card.svg', mimetype: 'image/svg+xml', size: expect.any(Number) })
    expect(Buffer.isBuffer((call.file as AnyDoc).data)).toBe(true)
    expect(id).toBe(1)
  })

  it('re-uploads existing media to replace bytes and alt', async () => {
    const { payload, docs } = makePayload()
    docs.set('media', [{ id: 9, filename: 'card.svg', alt: 'Old' }])
    const client = createLocalClient(payload)

    const id = await client.media('card.svg', 'Demo', 'New cover')

    expect(id).toBe(9)
    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'media',
        id: 9,
        data: { alt: 'New cover' },
        overwriteExistingFiles: true,
      }),
    )
  })

  it('deletes tags no longer present in the dictionary', async () => {
    const { payload, docs } = makePayload()
    docs.set('tags', [
      { id: 1, slug: 'gsap' },
      { id: 2, slug: 'old-tag' },
    ])
    const client = createLocalClient(payload)

    const removed = await client.pruneTags(['gsap'])

    expect(removed).toBe(1)
    expect(payload.delete).toHaveBeenCalledWith({ collection: 'tags', id: 2 })
  })

  it('updates the original document when the slug was renamed via legacySlugs', async () => {
    const { payload, docs } = makePayload()
    docs.set('projects', [{ id: 2, slug: 'aura-portfolio', title: 'AURA FLOWING' }])
    const client = createLocalClient(payload)

    const id = await client.upsert('projects', 'aura-flowing', { title: 'AURA FLOWING' }, {
      legacySlugs: ['aura-portfolio'],
    })

    expect(id).toBe(2)
    expect(docs.get('projects')).toEqual([{ id: 2, slug: 'aura-flowing', title: 'AURA FLOWING' }])
    expect(payload.create).not.toHaveBeenCalled()
    expect(payload.delete).not.toHaveBeenCalled()
  })

  it('collapses a duplicate left by an earlier rename to the lowest id', async () => {
    const { payload, docs } = makePayload()
    docs.set('projects', [
      { id: 2, slug: 'aura-portfolio', title: 'AURA FLOWING' },
      { id: 6, slug: 'aura-flowing', title: 'AURA FLOWING' },
    ])
    const client = createLocalClient(payload)

    const id = await client.upsert('projects', 'aura-flowing', { title: 'AURA FLOWING' }, {
      legacySlugs: ['aura-portfolio'],
    })

    expect(id).toBe(2)
    expect(docs.get('projects')).toEqual([{ id: 2, slug: 'aura-flowing', title: 'AURA FLOWING' }])
    expect(payload.delete).toHaveBeenCalledWith({ collection: 'projects', id: 6 })
  })

  it('clears demoSlug to null when a project no longer has a demo', async () => {
    const root = mkdtempSync(join(tmpdir(), 'aura-local-'))
    mkdirSync(join(root, 'content', 'projects'), { recursive: true })
    writeFileSync(
      join(root, 'content', 'tags.md'),
      'gsap | GSAP |\nthree.js | three.js |\n',
      'utf8',
    )
    writeFileSync(
      join(root, 'content', 'projects', 'coffee.md'),
      [
        '---',
        'title: Coffee Brand',
        'slug: coffee-brand',
        'industry: coffee',
        'demoKind: embedded',
        'tags: [gsap, three.js]',
        'status: published',
        '---',
        '',
        'Body.',
      ].join('\n'),
      'utf8',
    )

    const { payload, docs } = makePayload()
    docs.set('projects', [
      { id: 3, slug: 'coffee-brand', title: 'Coffee Brand', demoSlug: 'coffee-brand' },
    ])
    const client = createLocalClient(payload, root)

    await client.syncProjects()

    expect(docs.get('projects')?.[0]).toMatchObject({ id: 3, demoSlug: null })
  })
})
