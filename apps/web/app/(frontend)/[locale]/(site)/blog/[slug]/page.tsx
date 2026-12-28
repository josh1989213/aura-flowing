import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { getAdjacentPosts, getPostBySlug, getRelatedPosts, getSettings, resolveLocalizedSlug } from '@/lib/queries'
import { alternates, siteUrl } from '@/lib/seo'
import { inspirationOriginHref } from '@/lib/origin'
import { blogPostingJsonLd, breadcrumbJsonLd } from '@/lib/jsonld'
import { populated } from '@/lib/payload'
import { whatsappHref } from '@/lib/whatsapp'
import type { Category, Media, Post, Tag as TagDoc } from '@/payload-types'

import { RichText, extractHeadings } from '@/components/blog/RichText'
import { JsonLd } from '@/components/seo/JsonLd'
import { OriginCallout } from '@/components/ui/OriginCallout'
import { ReadingTime } from '@/components/ui/ReadingTime'
import { Seal } from '@/components/ui/Seal'

/**
 * /blog/[slug] (design-system/pages/blog.md).
 *
 * --washi background: softer than the list's --paper, better for long reads.
 * Body measure is capped at 40ch for CJK; 1.85 leading comes from
 * :lang(zh-TW) in globals.css. No drop cap, no layout motion.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const post = await getPostBySlug(locale as Locale, decodeURIComponent(slug))
  if (!post) return {}
  // og:image falls back to the cover: the cover is required, the social card
  // is optional. Crawlers need an absolute URL, so a relative media path is
  // only emitted when the site host is known; otherwise the tag is omitted
  // rather than pointing at localhost.
  const og = populated<Media>(post.ogImage) ?? populated<Media>(post.cover)
  const isOgImage = Boolean(populated<Media>(post.ogImage))
  const base = siteUrl()
  const ogUrl = og?.url
    ? /^https?:\/\//.test(og.url)
      ? og.url
      : base
        ? new URL(og.url, base).toString()
        : undefined
    : undefined
  return {
    title: post.title,
    description: post.excerpt,
    alternates: alternates(locale as Locale, `/blog/${post.slug}`),
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      siteName: 'AURA FLOWING',
      locale: locale === 'zh-TW' ? 'zh_TW' : 'en_US',
      alternateLocale: locale === 'zh-TW' ? 'en_US' : 'zh_TW',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      section: populated<Category>(post.category)?.title ?? undefined,
      tags: (post.tags ?? [])
        .map((tag) => (typeof tag === 'object' ? (tag as TagDoc).title : null))
        .filter((tag): tag is string => Boolean(tag)),
      // og:image dimensions are only claimed when the dedicated 1200x630 card
      // is actually used; the 21:9 cover fallback has a different ratio.
      ...(ogUrl
        ? {
            images: [
              {
                url: ogUrl,
                alt: og?.alt ?? post.title,
                ...(isOgImage ? { width: 1200, height: 630 } : {}),
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      ...(ogUrl ? { images: [ogUrl] } : {}),
    },
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale as Locale)

  // Slug is localized: after a locale switch (or an old shared link) the URL
  // may carry the other locale's slug. resolveLocalizedSlug redirects to this
  // locale's slug for the same document, or renders when it already matches.
  const resolved = await resolveLocalizedSlug(
    'posts',
    locale as Locale,
    '/blog',
    decodeURIComponent(slug),
  )
  if (!resolved) notFound()
  if (resolved.kind === 'redirect') redirect(resolved.href)
  const post = resolved.doc as Post

  const [t, { prev, next }, settings, related] = await Promise.all([
    getTranslations('blog'),
    getAdjacentPosts(locale as Locale, post.publishedAt),
    getSettings(locale as Locale),
    getRelatedPosts(locale as Locale, post),
  ])

  const headings = extractHeadings(post.content)

  const cover = populated<Media>(post.cover)
  const category = populated<Category>(post.category)
  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber, post.title)
    : null
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
    new Date(post.publishedAt),
  )

  return (
    <article data-surface="washi" className="px-4 pb-24 pt-12 md:px-12">
      <JsonLd data={blogPostingJsonLd(post, locale as Locale)} />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: 'Home', path: '/' },
          { name: t('back'), path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <div className="mx-auto max-w-[1440px]">
        <Link
          href="/blog"
          className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-sumi-secondary hover:text-indigo-800"
        >
          ← {t('back')}
        </Link>

        <header className="mt-8">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[0.75rem] text-sumi-secondary">
            {category ? <span className="text-indigo-800">{category.title}</span> : null}
            <time dateTime={post.publishedAt}>{date}</time>
            <span aria-hidden="true">·</span>
            <ReadingTime content={post.content} template={(m) => t('minRead', { minutes: m })} />
          </div>
          <h1 className="mt-4 max-w-[52rem] font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] tracking-[-0.01em] text-sumi-text">
            {post.title}
          </h1>
          <p className="mt-4 max-w-[65ch] text-[1.125rem] leading-[1.85] text-sumi-secondary">{post.excerpt}</p>
        </header>

        <OriginCallout
          locale={locale as Locale}
          sourceProject={post.sourceProject}
          sourcePath={post.sourcePath}
          inspirationHref={inspirationOriginHref('posts', post.slug, locale)}
        />

        {cover?.url ? (
          <figure className="mt-12">
            <div className="aspect-[21/9] overflow-hidden border border-border-on-light">
              {/* eslint-disable-next-line @next/next/no-img-element -- Payload media on R2 */}
              <img src={cover.url} alt={cover.alt} className="h-full w-full object-cover" />
            </div>
            {cover.caption ? (
              <figcaption className="mt-2 font-mono text-[0.6875rem] text-sumi-secondary">
                {cover.caption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        {headings.length >= 3 ? (
          <nav
            aria-label="Table of contents"
            className="mt-12 max-w-[65ch] border-y border-border-on-light py-6"
          >
            <p className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-sumi-secondary">
              {t('toc')}
            </p>
            <ol className="mt-3 space-y-2">
              {headings.map((heading) => (
                <li key={heading.id} className={heading.level === 3 ? 'pl-6' : ''}>
                  <a
                    href={`#${heading.id}`}
                    className="text-[0.9375rem] text-sumi-text underline-offset-4 hover:text-indigo-800 hover:underline"
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className="mt-12 max-w-[65ch] text-[1rem] leading-[1.85] text-sumi-text">
          <RichText data={post.content} />
        </div>

        {post.tags && post.tags.length > 0 ? (
          <ul className="mt-12 flex max-w-[65ch] flex-wrap gap-x-4 gap-y-2 border-t border-border-on-light pt-6">
            {post.tags.map((tag) =>
              typeof tag === 'object' ? (
                <li key={(tag as TagDoc).id}>
                  <Link
                    href={`/blog/tag/${(tag as TagDoc).slug}`}
                    className="font-mono text-[0.75rem] text-indigo-800 hover:underline"
                  >
                    #{(tag as TagDoc).title}
                  </Link>
                </li>
              ) : null,
            )}
          </ul>
        ) : null}

        {whatsapp ? (
          <div className="mt-12 max-w-[65ch] border border-border-on-light bg-paper p-6">
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 text-[0.9375rem] text-sumi-text"
            >
              {t('whatsapp')}
              <span aria-hidden="true" className="text-indigo-800">
                →
              </span>
            </a>
          </div>
        ) : null}

        {related.length > 0 ? (
          <section className="mt-12 max-w-[65ch] border-t border-border-on-light pt-8">
            <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-sumi-secondary">
              {t('related')}
            </h2>
            <ul className="mt-4 space-y-3">
              {related.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/blog/${item.slug}`}
                    className="font-serif text-[1.125rem] text-sumi-text underline-offset-4 hover:text-indigo-800 hover:underline"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-12 flex max-w-[65ch] items-end justify-between border-t border-border-on-light pt-8">
          <nav aria-label="Adjacent articles" className="flex flex-1 justify-between gap-4">
            {prev ? (
              <Link
                href={`/blog/${prev.slug}`}
                className="border border-border-on-light px-4 py-3 font-mono text-[0.75rem] text-sumi-secondary hover:border-indigo-800 hover:text-indigo-800"
              >
                ← {t('prev')}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/blog/${next.slug}`}
                className="border border-border-on-light px-4 py-3 font-mono text-[0.75rem] text-sumi-secondary hover:border-indigo-800 hover:text-indigo-800"
              >
                {t('next')} →
              </Link>
            ) : null}
          </nav>
          <div className="ml-6 shrink-0">
            <Seal size={52} />
          </div>
        </div>
      </div>
    </article>
  )
}
