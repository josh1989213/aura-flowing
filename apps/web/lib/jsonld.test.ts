import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

import { breadcrumbJsonLd, blogPostingJsonLd, collectionPageJsonLd, creativeWorkJsonLd, itemListJsonLd, personJsonLd, websiteJsonLd } from './jsonld'
import type { Post, Project } from '@/payload-types'

const BASE = 'https://aura-flowing.com'

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', BASE)
})
afterEach(() => {
  vi.unstubAllEnvs()
})

const post = {
  id: 1,
  title: 'Payload on Workers',
  slug: 'payload-on-workers',
  excerpt: 'Sharp edges.',
  cover: { id: 1, alt: 'ink', url: '/media/cover.webp', updatedAt: '', createdAt: '' },
  content: {},
  category: 1,
  publishedAt: '2026-12-16T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
} as unknown as Post

const project = {
  id: 2,
  title: 'Ink Studio',
  slug: 'ink-studio',
  summary: 'An architecture studio site.',
  heroMedia: { id: 2, alt: 'hero', url: 'https://media.aura-flowing.com/h.webp', updatedAt: '', createdAt: '' },
  updatedAt: '2026-12-18T10:00:00.000Z',
} as unknown as Project

describe('jsonld', () => {
  it('builds WebSite and Person with absolute ids', () => {
    expect(websiteJsonLd()).toMatchObject({ '@type': 'WebSite', url: BASE, '@id': `${BASE}/#website` })
    expect(personJsonLd()).toMatchObject({ '@type': 'Person', '@id': `${BASE}/#person` })
  })

  it('builds BlogPosting with per-locale URL and absolute image', () => {
    const en = blogPostingJsonLd(post, 'en')
    expect(en).toMatchObject({
      '@type': 'BlogPosting',
      mainEntityOfPage: `${BASE}/blog/payload-on-workers`,
      inLanguage: 'en',
      image: [`${BASE}/media/cover.webp`],
      datePublished: post.publishedAt,
    })
    const zh = blogPostingJsonLd(post, 'zh-TW')
    expect(zh).toMatchObject({ mainEntityOfPage: `${BASE}/zh-TW/blog/payload-on-workers` })
  })

  it('builds CreativeWork keeping an already-absolute image', () => {
    expect(creativeWorkJsonLd(project, 'en')).toMatchObject({
      '@type': 'CreativeWork',
      url: `${BASE}/works/ink-studio`,
      image: ['https://media.aura-flowing.com/h.webp'],
    })
  })

  it('numbers breadcrumb items from 1 and localizes paths', () => {
    const data = breadcrumbJsonLd('zh-TW', [
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog' },
    ]) as unknown as { itemListElement: { position: number; item: string }[] }
    expect(data.itemListElement).toHaveLength(2)
    expect(data.itemListElement[0]).toMatchObject({ position: 1, item: `${BASE}/zh-TW` })
    expect(data.itemListElement[1]).toMatchObject({ position: 2, item: `${BASE}/zh-TW/blog` })
  })

  it('returns null when the site URL is unknown', () => {
    vi.unstubAllEnvs()
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    expect(websiteJsonLd()).toBeNull()
    expect(blogPostingJsonLd(post, 'en')).toBeNull()
  })

  it('enriches BlogPosting with keywords, section, wordCount and isPartOf', () => {
    const data = blogPostingJsonLd(
      {
        ...post,
        category: { id: 1, title: 'Notes' },
        tags: [{ id: 1, title: 'GSAP' }, { id: 2, title: 'three.js' }],
        content: {
          root: {
            type: 'root',
            children: [
              {
                type: 'paragraph',
                children: [{ type: 'text', text: 'Hello 墨暈 scene with gsap' }],
              },
            ],
          },
        },
      } as unknown as Post,
      'en',
    )
    expect(data).toMatchObject({
      articleSection: 'Notes',
      keywords: 'GSAP, three.js',
      wordCount: 6,
      isPartOf: { '@type': 'WebSite', '@id': `${BASE}/#website` },
    })
  })

  it('builds CollectionPage and ItemList for listing pages', () => {
    expect(collectionPageJsonLd('zh-TW', '/blog/tag/gsap', '#GSAP')).toMatchObject({
      '@type': 'CollectionPage',
      '@id': `${BASE}/zh-TW/blog/tag/gsap#collection`,
      name: '#GSAP',
      inLanguage: 'zh-TW',
    })
    const list = itemListJsonLd('en', [
      { name: 'A', path: '/blog/a' },
      { name: 'B', path: '/blog/b' },
    ]) as unknown as { numberOfItems: number; itemListElement: { position: number }[] }
    expect(list.numberOfItems).toBe(2)
    expect(list.itemListElement[1]).toMatchObject({ position: 2 })
    expect(itemListJsonLd('en', [])).toBeNull()
  })
})
