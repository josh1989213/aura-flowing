import type { MetadataRoute } from 'next'

import { LOCALES, type Locale } from '@/lib/i18n'
import { getCategories, getLocalizedEntries, getTags } from '@/lib/queries'
import { localePath, siteUrl } from '@/lib/seo'

/**
 * Sitemap (decideLogs/07, decideLogs/09-seo.md): every public route in both
 * locales, each URL carrying alternates to the other locale.
 *
 * Dynamic entries come from the published posts and projects. Slugs are
 * localized, so each document is emitted once per locale but all of its
 * entries share ONE alternate set built from the real slugs of every locale
 * (`getLocalizedEntries`). Recomputing the alternate from the current
 * locale's slug would point zh-TW at an English slug, which does not exist,
 * and Google discards an inconsistent hreflang group entirely.
 *
 * When the site URL is unknown (preview, local) nothing is emitted: a sitemap
 * full of example URLs is worse than no sitemap, and robots.txt already
 * blocks the whole site in that case.
 */
const STATIC_PATHS = ['/', '/works', '/blog', '/inspiration', '/about', '/contact', '/terms', '/privacy']

// Posts and projects are read from D1 through the Payload Local API, and the
// Worker binding only exists at request time (next build has no DB). Rendering
// on demand keeps the sitemap correct instead of failing the build; the
// response is cached by the Worker like any other route.
export const dynamic = 'force-dynamic'

function languagesFor(base: string, pathFor: (locale: Locale) => string) {
  const languages: Record<string, string> = {}
  for (const locale of LOCALES) languages[locale] = `${base}${pathFor(locale)}`
  languages['x-default'] = `${base}${pathFor('en')}`
  return { languages }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  if (!base) return []

  // Static pages carry no lastModified: "now" on every request is a fake
  // update time, and crawlers learn to ignore it. Only dynamic entries,
  // which have a real updatedAt from D1, declare one.
  const staticEntries = STATIC_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${base}${localePath(locale, path)}`,
      changeFrequency: path === '/' ? ('weekly' as const) : ('monthly' as const),
      priority: path === '/' ? 1 : 0.7,
      alternates: languagesFor(base, (l) => localePath(l, path)),
    })),
  )

  const collections = [
    { collection: 'posts' as const, basePath: '/blog', priority: 0.8 },
    { collection: 'projects' as const, basePath: '/works', priority: 0.8 },
    // Inspiration notes are technique references, not news: lower priority
    // than the posts that carry the journal, still fully alternate-linked.
    { collection: 'inspirations' as const, basePath: '/inspiration', priority: 0.7 },
  ]

  const dynamicEntries = await Promise.all(
    collections.map(async ({ collection, basePath, priority }) => {
      const entries = await getLocalizedEntries(collection)
      return entries.flatMap((entry) => {
        const alternates = languagesFor(base, (locale) => {
          const slug = entry.slugs[locale] ?? entry.slugs.en ?? entry.slugs['zh-TW'] ?? ''
          return localePath(locale, `${basePath}/${encodeURIComponent(slug)}`)
        })
        return LOCALES.flatMap((locale) => {
          const slug = entry.slugs[locale]
          if (!slug) return []
          return [
            {
              url: `${base}${localePath(locale, `${basePath}/${encodeURIComponent(slug)}`)}`,
              lastModified: new Date(entry.updatedAt),
              changeFrequency: 'monthly' as const,
              priority,
              alternates,
            },
          ]
        })
      })
    }),
  )

  const [tags, categories] = await Promise.all([getTags(), getCategories('en')])

  const now = new Date()

  const clusterEntries = [
    ...tags.map((tag) => ({ path: `/blog/tag/${tag.slug}`, lastModified: now })),
    ...categories.map((category) => ({ path: `/blog/category/${category.slug}`, lastModified: now })),
  ].flatMap((entry) =>
    LOCALES.map((locale) => ({
      url: `${base}${localePath(locale, entry.path)}`,
      lastModified: entry.lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
      alternates: languagesFor(base, (l) => localePath(l, entry.path)),
    })),
  )

  return [...staticEntries, ...dynamicEntries.flat(), ...clusterEntries]
}
