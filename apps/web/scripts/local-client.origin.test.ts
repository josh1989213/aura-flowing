import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createLocalClient, type LocalPayload } from './local-client.ts'

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'aura-origin-'))
  for (const [path, contents] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, contents, 'utf8')
  }
  return root
}

function mockPayload(): {
  payload: LocalPayload
  updates: { collection: string; id: number; data: Record<string, unknown>; locale?: string }[]
} {
  const updates: { collection: string; id: number; data: Record<string, unknown>; locale?: string }[] = []
  const docs = [
    { id: 10, slug: 'architecture-studio' },
    { id: 11, slug: 'section-weighted-daylight' },
  ]
  const payload: LocalPayload = {
    find: async ({ collection, where }) => {
      if (collection === 'media') return { docs: [] }
      const slug = (where as { slug?: { equals?: string } } | undefined)?.slug?.equals
      return {
        docs: collection === 'projects'
          ? docs.filter((d) => d.slug === slug)
          : collection === 'posts'
            ? [{ id: 20 }, { id: 21 }]
            : [],
      }
    },
    create: async () => ({ id: 20 }),
    update: async ({ collection, id, data, locale }) => {
      if (collection === 'posts') updates.push({ collection, id, data, locale })
      return { id }
    },
    delete: async () => ({}),
    updateGlobal: async () => ({}),
  }
  return { payload, updates }
}

const POST_MD = [
  '---',
  'title: Daylight',
  'slug: section-weighted-daylight',
  'category: process',
  'publishedAt: 2026-12-28T10:00:00.000Z',
  'sourceProject: architecture-studio',
  'sourcePath: apps/demos/architecture-studio/src/scene/sun.ts',
  'status: published',
  '---',
  '',
  'English body.',
  '',
  '<!--:zh-TW-->',
  '',
  '中文正文。',
].join('\n')

describe('local-client sourceProject resolution', () => {
  it('writes resolved project id and sourcePath for both locales', async () => {
    const root = fixture({ 'content/posts/section-weighted-daylight.md': POST_MD })
    const { payload, updates } = mockPayload()
    await createLocalClient(payload, root).syncPosts()
    expect(updates).toHaveLength(2)
    expect(updates[0].data).toMatchObject({
      sourceProject: 10,
      sourcePath: 'apps/demos/architecture-studio/src/scene/sun.ts',
    })
    expect(updates[1].locale).toBe('zh-TW')
    expect(updates[1].data).toMatchObject({
      sourceProject: 10,
      sourcePath: 'apps/demos/architecture-studio/src/scene/sun.ts',
    })
  })

  it('throws when sourceProject slug does not exist in projects', async () => {
    const root = fixture({
      'content/posts/section-weighted-daylight.md': POST_MD.replace(
        'sourceProject: architecture-studio',
        'sourceProject: nonexistent-project-slug',
      ),
    })
    const { payload } = mockPayload()
    await expect(createLocalClient(payload, root).syncPosts()).rejects.toThrow(
      /sourceProject "nonexistent-project-slug" matches no document in projects/,
    )
  })
})
