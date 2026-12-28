import type { Locale } from '@/i18n/routing'
import { localePath, siteUrl } from '@/lib/seo'
import type { Inspiration, Media, Post, Project } from '@/payload-types'

/**
 * JSON-LD builders (decideLogs/09-seo.md).
 *
 * Every builder returns a plain object or null when the site URL is unknown:
 * structured data with relative or example URLs is worse than none, because
 * validators accept it and search engines then attribute it to the wrong
 * origin.
 */
type JsonLd = Record<string, unknown> & { '@context': string; '@type': string }

const SITE_NAME = 'AURA FLOWING'
const PERSON_NAME = 'AURA FLOWING'
const GITHUB_URL = 'https://github.com/josh1989213'

/**
 * Resolve a relationship field that may be a bare id or a populated doc.
 * Kept local so this module stays importable without the Payload runtime
 * (lib/payload.ts pulls in `@payload-config`), which the unit tests rely on.
 */
function populated<T extends { id: number }>(value: T | number | null | undefined): T | null {
  return typeof value === 'object' && value !== null ? value : null
}

function absolute(url: string | null | undefined, base: string): string | undefined {
  if (!url) return undefined
  return /^https?:\/\//.test(url) ? url : new URL(url, base).toString()
}

/** Link an article to the project it demonstrates (without replacing isPartOf). */
function sourceProjectAbout(
  value: Project | number | null | undefined,
  locale: Locale,
  base: string,
): Record<string, string> | undefined {
  const project = populated<Project>(value)
  if (!project) return undefined
  const url = `${base}${localePath(locale, `/works/${project.slug}`)}`
  return {
    '@type': 'CreativeWork',
    '@id': `${url}#project`,
    url,
    name: project.title,
  }
}

/**
 * Word count from a Lexical document without importing the renderer:
 * CJK characters count as one word each, runs of Latin script as one.
 */
function countWords(node: unknown): number {
  if (!node || typeof node !== 'object') return 0
  const record = node as { type?: string; text?: string; children?: unknown[] }
  if (record.type === 'text' && record.text) {
    const cjk = (record.text.match(/[\u3040-\u30ff\u3400-\u9fff]/g) ?? []).length
    const latin = (record.text.replace(/[\u3040-\u30ff\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) ?? []).length
    return cjk + latin
  }
  return (record.children ?? []).reduce((sum: number, child) => sum + countWords(child), 0)
}

export function websiteJsonLd(): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    name: SITE_NAME,
    url: base,
    inLanguage: ['en', 'zh-TW'],
  }
}

export function personJsonLd(): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${base}/#person`,
    name: PERSON_NAME,
    url: base,
    sameAs: [GITHUB_URL],
    jobTitle: 'Freelance web developer',
    knowsAbout: ['GSAP', 'three.js', 'WebGL', 'React', 'Next.js', 'Payload CMS', 'TypeScript'],
  }
}

export function blogPostingJsonLd(post: Post, locale: Locale): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  const url = `${base}${localePath(locale, `/blog/${post.slug}`)}`
  const cover = populated<Media>(post.cover)
  const og = populated<Media>(post.ogImage)
  const images = [absolute(cover?.url, base), absolute(og?.url, base)].filter(
    (image): image is string => Boolean(image),
  )
  const category = populated<{ id: number; title: string }>(post.category)
  const tagTitles = (post.tags ?? [])
    .map((tag) => (typeof tag === 'object' ? tag.title : null))
    .filter((title): title is string => Boolean(title))
  const words = countWords((post.content as { root?: unknown } | null)?.root)
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    inLanguage: locale,
    mainEntityOfPage: url,
    isPartOf: { '@type': 'WebSite', '@id': `${base}/#website`, name: SITE_NAME, url: base },
    ...(sourceProjectAbout(post.sourceProject, locale, base)
      ? { about: sourceProjectAbout(post.sourceProject, locale, base) }
      : {}),
    ...(images.length > 0 ? { image: images } : {}),
    ...(category ? { articleSection: category.title } : {}),
    ...(tagTitles.length > 0 ? { keywords: tagTitles.join(', ') } : {}),
    ...(words > 0 ? { wordCount: words } : {}),
    author: { '@type': 'Person', '@id': `${base}/#person`, name: PERSON_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: base },
  }
}

export function collectionPageJsonLd(locale: Locale, path: string, name: string): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  const url = `${base}${localePath(locale, path)}`
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#collection`,
    name,
    url,
    inLanguage: locale,
    isPartOf: { '@type': 'WebSite', '@id': `${base}/#website`, name: SITE_NAME, url: base },
  }
}

export function itemListJsonLd(
  locale: Locale,
  items: { name: string; path: string }[],
): JsonLd | null {
  const base = siteUrl()
  if (!base || items.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: `${base}${localePath(locale, item.path)}`,
    })),
  }
}

export function creativeWorkJsonLd(project: Project, locale: Locale): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  const url = `${base}${localePath(locale, `/works/${project.slug}`)}`
  const hero = populated<Media>(project.heroMedia)
  const image = absolute(hero?.url, base)
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${url}#project`,
    name: project.title,
    description: project.summary,
    dateModified: project.updatedAt,
    inLanguage: locale,
    url,
    creator: { '@type': 'Person', '@id': `${base}/#person`, name: PERSON_NAME },
    ...(image ? { image: [image] } : {}),
  }
}

export function breadcrumbJsonLd(
  locale: Locale,
  trail: { name: string; path: string }[],
): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${base}${localePath(locale, item.path)}`,
    })),
  }
}

/**
 * TechArticle for an inspiration note (design-system/pages/inspiration.md).
 * `proficiencyLevel` is always "Beginner" onward, never a claim of expertise:
 * the note shows one technique, it does not certify anything.
 */
export function techArticleJsonLd(doc: Inspiration, locale: Locale): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  const url = `${base}${localePath(locale, `/inspiration/${doc.slug}`)}`
  const cover = populated<Media>(doc.cover)
  const og = populated<Media>(doc.ogImage)
  const images = [absolute(cover?.url, base), absolute(og?.url, base)].filter(
    (image): image is string => Boolean(image),
  )
  const keywords = (doc.stack ?? [])
    .map((tag) => (typeof tag === 'object' ? tag.title : null))
    .filter((title): title is string => Boolean(title))
  const words = countWords((doc.content as { root?: unknown } | null)?.root)
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    headline: doc.title,
    description: doc.excerpt,
    datePublished: doc.publishedAt,
    dateModified: doc.updatedAt,
    inLanguage: locale,
    mainEntityOfPage: url,
    url,
    isPartOf: { '@type': 'WebSite', '@id': `${base}/#website`, name: SITE_NAME, url: base },
    ...(images.length > 0 ? { image: images } : {}),
    ...(keywords.length > 0 ? { keywords: keywords.join(', ') } : {}),
    ...(sourceProjectAbout(doc.sourceProject, locale, base)
      ? { about: sourceProjectAbout(doc.sourceProject, locale, base) }
      : keywords.length > 0
        ? { about: keywords }
        : {}),
    ...(words > 0 ? { wordCount: words, timeRequired: `PT${Math.max(1, Math.round(words / 200))}M` } : {}),
    proficiencyLevel: 'Beginner',
    dependencies: 'A modern browser',
    author: { '@type': 'Person', '@id': `${base}/#person`, name: PERSON_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: base },
  }
}

/**
 * HowTo for one demo stage. The stage caption is the step text, because the
 * reader's task on the live result is exactly what the caption describes.
 * Returns null for a stage without steps: an empty HowTo is invalid.
 */
export function howToJsonLd(
  input: { title: string; steps: string[] },
  locale: Locale,
  path: string,
): JsonLd | null {
  const base = siteUrl()
  const steps = input.steps.filter((step) => step.trim().length > 0)
  if (!base || steps.length === 0) return null
  const url = `${base}${localePath(locale, path)}`
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    '@id': `${url}#howto-${steps.length}`,
    name: input.title,
    inLanguage: locale,
    step: steps.map((text, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      text,
    })),
  }
}

/** FAQPage; null when the document has no FAQ pairs (an empty FAQ is invalid). */
export function faqJsonLd(pairs: { question: string; answer: string }[]): JsonLd | null {
  const valid = pairs.filter((pair) => pair.question.trim() && pair.answer.trim())
  if (valid.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((pair) => ({
      '@type': 'Question',
      name: pair.question,
      acceptedAnswer: { '@type': 'Answer', text: pair.answer },
    })),
  }
}
