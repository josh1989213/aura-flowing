import type { Locale } from '@/i18n/routing'
import { localePath, siteUrl } from '@/lib/seo'
import type { Media, Post, Project } from '@/payload-types'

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
    jobTitle: 'Freelance web developer',
    knowsAbout: ['GSAP', 'three.js', 'WebGL', 'React', 'Next.js', 'Payload CMS', 'TypeScript'],
  }
}

export function blogPostingJsonLd(post: Post, locale: Locale): JsonLd | null {
  const base = siteUrl()
  if (!base) return null
  const url = `${base}${localePath(locale, `/blog/${post.slug}`)}`
  const cover = populated<Media>(post.cover)
  const image = absolute(cover?.url, base)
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
    ...(image ? { image: [image] } : {}),
    author: { '@type': 'Person', '@id': `${base}/#person`, name: PERSON_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: base },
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
