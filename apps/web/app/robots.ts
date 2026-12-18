import type { MetadataRoute } from 'next'

import { siteUrl } from '@/lib/seo'

/**
 * robots.txt (decideLogs/03): keep crawlers out of the admin, the API, the
 * demo assets and the demo wrapper pages. Demo pages are noindex anyway;
 * blocking them here saves crawl budget.
 */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api', '/demo', '/demos'],
      },
    ],
    sitemap: base ? `${base}/sitemap.xml` : undefined,
  }
}
