import { NextResponse } from 'next/server'

import { getPosts } from '@/lib/queries'
import { localePath, siteUrl } from '@/lib/seo'
import type { Locale } from '@/i18n/routing'

/**
 * llms.txt (decideLogs/09-seo.md, AEO section).
 *
 * A plain-markdown map of the site for AI assistants: what this is, where the
 * real pages are, and the blog index. It is a convenience, not an access
 * control: robots.txt still decides who may crawl.
 *
 * Lives at the app root rather than under [locale]: the middleware matcher
 * skips paths containing a dot, so /llms.txt is served as-is.
 *
 * Without a site URL (preview, local) every link would be wrong, so the route
 * answers 404 rather than emitting example URLs (same rule as sitemap / feed).
 */
// Reads posts from D1, which is only bound at request time on the Worker.
export const dynamic = 'force-dynamic'

const PAGES = ['/', '/works', '/inspiration', '/blog', '/about', '/contact'] as const

const LOCALE_LABELS: Record<Locale, string> = { en: 'English', 'zh-TW': '中文' }

export async function GET() {
  const base = siteUrl()
  if (!base) return new NextResponse('Not found', { status: 404 })

  const [enPosts, zhPosts] = await Promise.all([
    getPosts('en', { limit: 50 }),
    getPosts('zh-TW', { limit: 50 }),
  ])

  const pageLines = PAGES.flatMap((path) =>
    (['en', 'zh-TW'] as const).map(
      (locale) => `- [${path === '/' ? 'Home' : path} (${LOCALE_LABELS[locale]})](${base}${localePath(locale, path)})`,
    ),
  )

  const postLines = (locale: Locale, posts: Awaited<ReturnType<typeof getPosts>>) =>
    posts.map(
      (post) =>
        `- [${post.title}](${base}${localePath(locale, `/blog/${encodeURIComponent(post.slug)}`)}): ${post.excerpt}`,
    )

  const body = [
    '# AURA FLOWING',
    '',
    '> Interactive portfolio of a freelance web developer in Taipei: GSAP and three.js motion engineering, built with Next.js and Payload CMS.',
    '',
    '## Pages',
    '',
    ...pageLines,
    '',
    '## Blog (English)',
    '',
    ...postLines('en', enPosts),
    '',
    '## Blog (中文)',
    '',
    ...postLines('zh-TW', zhPosts),
    '',
    '## Optional',
    '',
    `- [RSS feed (English)](${base}/feed.xml)`,
    `- [RSS feed (中文)](${base}/feed.xml?locale=zh-TW)`,
    `- [Sitemap](${base}/sitemap.xml)`,
    '',
  ].join('\n')

  return new NextResponse(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=3600',
    },
  })
}
