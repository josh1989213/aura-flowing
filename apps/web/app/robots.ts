import type { MetadataRoute } from 'next'

import { siteUrl } from '@/lib/seo'

/**
 * robots.txt (decideLogs/03, decideLogs/09-seo.md).
 *
 * Public pages are crawlable. /admin, /api and the static demo builds under
 * /demos are not. /demo/[slug] is deliberately NOT blocked here: that page
 * carries `noindex, nofollow` in its metadata, and a robots.txt block would
 * stop crawlers before they ever read it, so the URL could still be indexed
 * from links alone. For de-indexing, allow the crawl and use noindex.
 *
 * Without a site URL (preview deployments, local builds) the site is not the
 * production origin, so everything is blocked rather than letting a preview
 * compete with the real site in the index.
 */
const PRIVATE_PATHS = ['/admin', '/api', '/demos'] as const

/**
 * Crawlers that feed AI answers and training. Named so their access is
 * explicit: the search-time fetchers (OAI-SearchBot, ChatGPT-User,
 * Claude-SearchBot, Perplexity-User) decide whether the site can be cited in
 * an answer, not just whether it can be trained on.
 */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
] as const

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()

  if (!base) {
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }

  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: [...PRIVATE_PATHS] },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: [...PRIVATE_PATHS],
      })),
    ],
    sitemap: `${base}/sitemap.xml`,
  }
}
