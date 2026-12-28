import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

import { breadcrumbJsonLd, blogPostingJsonLd, collectionPageJsonLd, creativeWorkJsonLd, faqJsonLd, howToJsonLd, itemListJsonLd, personJsonLd, techArticleJsonLd, websiteJsonLd } from './jsonld'
import type { Inspiration, Post, Project } from '@/payload-types'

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

  it('links BlogPosting and TechArticle to their source project without replacing isPartOf', () => {
    const sourceProject = {
      id: 7,
      title: 'Architecture Studio',
      slug: 'architecture-studio',
      summary: 'A studio demo.',
      updatedAt: '2026-12-18T10:00:00.000Z',
    } as unknown as Project
    const withSource = { ...post, sourceProject } as unknown as Post
    const data = blogPostingJsonLd(withSource, 'en') as unknown as Record<string, unknown>
    expect(data.about).toEqual({
      '@type': 'CreativeWork',
      '@id': `${BASE}/works/architecture-studio#project`,
      url: `${BASE}/works/architecture-studio`,
      name: 'Architecture Studio',
    })
    expect(data.isPartOf).toMatchObject({ '@type': 'WebSite', '@id': `${BASE}/#website` })

    const note = {
      id: 9,
      title: 'Daylight',
      slug: 'daylight',
      excerpt: 'Daylight note.',
      publishedAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-21T10:00:00.000Z',
      sourceProject,
      stack: [{ id: 3, title: 'GSAP', slug: 'gsap' }],
    } as unknown as Inspiration
    const noteData = techArticleJsonLd(note, 'zh-TW') as unknown as Record<string, unknown>
    expect(noteData.about).toEqual({
      '@type': 'CreativeWork',
      '@id': `${BASE}/zh-TW/works/architecture-studio#project`,
      url: `${BASE}/zh-TW/works/architecture-studio`,
      name: 'Architecture Studio',
    })
    expect(noteData.isPartOf).toMatchObject({ '@type': 'WebSite', '@id': `${BASE}/#website` })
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

  describe('inspiration structured data', () => {
    const note = {
      id: 9,
      title: 'How to keep ScrollTrigger smooth',
      slug: 'smooth-scrolltrigger',
      excerpt: 'Pinning without jank.',
      cover: { id: 1, alt: 'ink', url: '/media/cover.webp' },
      stack: [{ id: 3, title: 'GSAP', slug: 'gsap' }],
      publishedAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-21T10:00:00.000Z',
      content: {
        root: {
          type: 'root',
          children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Words here' }] }],
        },
      },
    } as unknown as Inspiration

    it('builds a TechArticle with absolute canonical URL and stack keywords', () => {
      const data = techArticleJsonLd(note, 'en') as unknown as Record<string, unknown>
      expect(data['@type']).toBe('TechArticle')
      expect(data.url).toBe(`${BASE}/inspiration/smooth-scrolltrigger`)
      expect(data.keywords).toBe('GSAP')
      expect(data.image).toEqual([`${BASE}/media/cover.webp`])
      expect((data.author as { '@id': string })['@id']).toBe(`${BASE}/#person`)
    })

    it('returns null without a site URL', () => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
      expect(techArticleJsonLd(note, 'en')).toBeNull()
    })

    it('builds HowTo only when a stage has steps', () => {
      expect(howToJsonLd({ title: 'T', steps: [] }, 'en', '/inspiration/a')).toBeNull()
      const data = howToJsonLd(
        { title: 'T', steps: ['Hover the canvas', '  ', 'Click replay'] },
        'zh-TW',
        '/inspiration/a',
      ) as unknown as { step: { position: number; text: string }[] }
      expect(data.step.map((s) => s.text)).toEqual(['Hover the canvas', 'Click replay'])
      expect(data.step[1].position).toBe(2)
    })

    it('builds FAQPage only from complete question/answer pairs', () => {
      expect(faqJsonLd([])).toBeNull()
      expect(faqJsonLd([{ question: 'Q?', answer: ' ' }])).toBeNull()
      const data = faqJsonLd([
        { question: 'Q?', answer: 'A.' },
        { question: '', answer: 'orphan' },
      ]) as unknown as { mainEntity: { name: string }[] }
      expect(data.mainEntity).toHaveLength(1)
      expect(data.mainEntity[0].name).toBe('Q?')
    })
  })
})
