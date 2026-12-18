import type { MetadataRoute } from 'next'

import { LOCALES } from '@/lib/i18n'
import { localePath, siteUrl } from '@/lib/seo'

/**
 * Sitemap (decideLogs/07): every static route in both locales, each URL
 * carrying xhtml:link alternates to the other locale.
 *
 * Dynamic entries (projects, posts) are added once the content is seeded;
 * the collections are read here at request time on the Worker.
 */
const STATIC_PATHS = ['/', '/works', '/blog', '/about', '/contact']

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl() ?? 'https://aura-flowing.example'
  const now = new Date()

  return STATIC_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${base}${localePath(locale, path)}`,
      lastModified: now,
      changeFrequency: path === '/' ? ('weekly' as const) : ('monthly' as const),
      priority: path === '/' ? 1 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          LOCALES.map((other) => [other, `${base}${localePath(other, path)}`]),
        ),
      },
    })),
  )
}
