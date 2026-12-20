import type { MetadataRoute } from 'next'

import { LOCALES } from '@/lib/i18n'
import { getPosts, getProjects } from '@/lib/queries'
import { localePath, siteUrl } from '@/lib/seo'

/**
 * Sitemap (decideLogs/07, decideLogs/09-seo.md): every public route in both
 * locales, each URL carrying alternates to the other locale.
 *
 * Dynamic entries come from the published posts and projects. When the site
 * URL is unknown (preview, local) nothing is emitted: a sitemap full of
 * example URLs is worse than no sitemap, and robots.txt already blocks the
 * whole site in that case.
 */
const STATIC_PATHS = ['/', '/works', '/blog', '/about', '/contact']

function alternatesFor(base: string, path: string) {
  return {
    languages: Object.fromEntries(
      LOCALES.map((locale) => [locale, `${base}${localePath(locale, path)}`]),
    ),
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  if (!base) return []

  const now = new Date()

  const staticEntries = STATIC_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${base}${localePath(locale, path)}`,
      lastModified: now,
      changeFrequency: path === '/' ? ('weekly' as const) : ('monthly' as const),
      priority: path === '/' ? 1 : 0.7,
      alternates: alternatesFor(base, path),
    })),
  )

  // Slugs are localized, so each locale's list is read in its own locale and
  // the same document may appear under two different slugs.
  const dynamicEntries = await Promise.all(
    LOCALES.map(async (locale) => {
      const [posts, projects] = await Promise.all([getPosts(locale), getProjects(locale)])
      const docs = [
        ...posts.map((post) => ({
          path: `/blog/${post.slug}`,
          lastModified: new Date(post.updatedAt),
          priority: 0.8,
        })),
        ...projects.map((project) => ({
          path: `/works/${project.slug}`,
          lastModified: new Date(project.updatedAt),
          priority: 0.8,
        })),
      ]
      return docs.map((doc) => ({
        url: `${base}${localePath(locale, doc.path)}`,
        lastModified: doc.lastModified,
        changeFrequency: 'monthly' as const,
        priority: doc.priority,
        alternates: alternatesFor(base, doc.path),
      }))
    }),
  )

  return [...staticEntries, ...dynamicEntries.flat()]
}
