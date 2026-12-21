import { NextResponse } from 'next/server'

import { getPosts } from '@/lib/queries'
import { localePath, siteUrl } from '@/lib/seo'
import { lexicalToPlainText } from '@/components/blog/RichText'
import type { Locale } from '@/i18n/routing'

/**
 * RSS 2.0 feed (decideLogs/09-seo.md).
 *
 * Lives at the app root rather than under [locale]: the middleware matcher
 * skips paths containing a dot, so /feed.xml would never be rewritten into a
 * locale segment. The locale comes from ?locale=zh-TW instead, defaulting to
 * English, and the English feed declares the Chinese one as an alternate.
 *
 * Without a site URL (preview, local) there is nothing worth syndicating and
 * every link would be wrong, so the route answers 404.
 */
export const revalidate = 3600
// Reads posts from D1, which is only bound at request time on the Worker.
export const dynamic = 'force-dynamic'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET(request: Request) {
  const base = siteUrl()
  if (!base) return new NextResponse('Not found', { status: 404 })

  const requested = new URL(request.url).searchParams.get('locale')
  const locale: Locale = requested === 'zh-TW' ? 'zh-TW' : 'en'
  const posts = await getPosts(locale, { limit: 20 })

  const blogUrl = `${base}${localePath(locale, '/blog')}`
  const selfUrl = `${base}/feed.xml${locale === 'en' ? '' : '?locale=zh-TW'}`
  const alternateUrl = `${base}/feed.xml${locale === 'en' ? '?locale=zh-TW' : ''}`

  const items = posts
    .map((post) => {
      const url = `${base}${localePath(locale, `/blog/${encodeURIComponent(post.slug)}`)}`
      const body = escapeXml(lexicalToPlainText(post.content))
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <description>${escapeXml(post.excerpt)}</description>`,
        `      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>`,
        `      <content:encoded><![CDATA[${body}]]></content:encoded>`,
        '    </item>',
      ].join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AURA FLOWING</title>
    <link>${escapeXml(blogUrl)}</link>
    <description>${escapeXml(locale === 'zh-TW' ? '互動網頁開發與動效筆記' : 'Notes on interactive web, motion and performance')}</description>
    <language>${locale}</language>
    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
    <atom:link href="${escapeXml(alternateUrl)}" rel="alternate" hreflang="${locale === 'en' ? 'zh-TW' : 'en'}" type="application/rss+xml" />
${items}
  </channel>
</rss>
`

  return new NextResponse(xml, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=3600',
    },
  })
}
