import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound, redirect } from 'next/navigation'

import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { demoSteps, faqFromContent, stagesFromContent } from '@/lib/inspiration'
import { faqJsonLd, howToJsonLd, techArticleJsonLd } from '@/lib/jsonld'
import { populated } from '@/lib/relationship'
import {
  getAdjacentInspirations,
  getInspirationBySlug,
  getRelatedInspirations,
  getSettings,
  resolveLocalizedSlug,
} from '@/lib/queries'
import { alternates, siteUrl } from '@/lib/seo'
import { inspirationOriginHref } from '@/lib/origin'
import { whatsappHref } from '@/lib/whatsapp'
import type { Inspiration, Media, Tag as TagDoc } from '@/payload-types'

import { RichText, extractHeadings } from '@/components/blog/RichText'
import { DemoStage } from '@/components/inspiration/DemoStage'
import { JsonLd } from '@/components/seo/JsonLd'
import { OriginCallout } from '@/components/ui/OriginCallout'
import { ReadingTime } from '@/components/ui/ReadingTime'
import { Seal } from '@/components/ui/Seal'

/**
 * /inspiration/[slug] (design-system/pages/inspiration.md).
 *
 * The workshop: --washi reading column like a blog post, but the body can
 * carry full-bleed dark demo stages. Extra JSON-LD beyond the blog's:
 * TechArticle always, HowTo when a stage has a caption (the reader's steps),
 * FAQPage only when the document actually has a FAQ section.
 */
const FAQ_HEADING = /^(faq|常見問題|問與答)/i

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const doc = await getInspirationBySlug(locale as Locale, decodeURIComponent(slug))
  if (!doc) return {}
  const og = populated<Media>(doc.ogImage) ?? populated<Media>(doc.cover)
  const isOgImage = Boolean(populated<Media>(doc.ogImage))
  const base = siteUrl()
  const ogUrl = og?.url
    ? /^https?:\/\//.test(og.url)
      ? og.url
      : base
        ? new URL(og.url, base).toString()
        : undefined
    : undefined
  const stackTitles = (doc.stack ?? [])
    .map((tag) => (typeof tag === 'object' ? tag.title : null))
    .filter((tag): tag is string => Boolean(tag))
  return {
    title: doc.title,
    description: doc.excerpt,
    alternates: alternates(locale as Locale, `/inspiration/${doc.slug}`),
    openGraph: {
      title: doc.title,
      description: doc.excerpt,
      type: 'article',
      siteName: 'AURA FLOWING',
      locale: locale === 'zh-TW' ? 'zh_TW' : 'en_US',
      alternateLocale: locale === 'zh-TW' ? 'en_US' : 'zh_TW',
      publishedTime: doc.publishedAt,
      modifiedTime: doc.updatedAt,
      tags: stackTitles,
      ...(ogUrl
        ? {
            images: [
              {
                url: ogUrl,
                alt: og?.alt ?? doc.title,
                ...(isOgImage ? { width: 1200, height: 630 } : {}),
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: doc.title,
      description: doc.excerpt,
      ...(ogUrl ? { images: [ogUrl] } : {}),
    },
  }
}

export default async function InspirationArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale as Locale)

  const resolved = await resolveLocalizedSlug(
    'inspirations',
    locale as Locale,
    '/inspiration',
    decodeURIComponent(slug),
  )
  if (!resolved) notFound()
  if (resolved.kind === 'redirect') redirect(resolved.href)
  const doc = resolved.doc as Inspiration

  const [t, { prev, next }, settings, related] = await Promise.all([
    getTranslations('inspiration'),
    getAdjacentInspirations(locale as Locale, doc.publishedAt),
    getSettings(locale as Locale),
    getRelatedInspirations(locale as Locale, doc),
  ])

  const headings = extractHeadings(doc.content)
  const cover = populated<Media>(doc.cover)
  const stack = (doc.stack ?? []).filter(
    (tag): tag is TagDoc => typeof tag === 'object' && tag !== null,
  )
  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber, doc.title)
    : null
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
    new Date(doc.publishedAt),
  )

  const path = `/inspiration/${doc.slug}`
  const stages = demoSteps(doc.content)
  const stageBlocks = stagesFromContent(doc.content)
  const faq = faqFromContent(doc.content, FAQ_HEADING)

  return (
    <article data-surface="washi" className="px-4 pb-24 pt-12 md:px-12">
      <JsonLd data={techArticleJsonLd(doc, locale as Locale)} />
      {stages.map((stage, index) => (
        <JsonLd
          key={index}
          data={howToJsonLd({ title: doc.title, steps: stage.steps }, locale as Locale, path)}
        />
      ))}
      <JsonLd data={faqJsonLd(faq)} />
      <div className="mx-auto max-w-[1440px]">
        <Link
          href="/inspiration"
          className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-sumi-secondary hover:text-indigo-800"
        >
          ← {t('back')}
        </Link>

        <header className="mt-8">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[0.75rem] text-sumi-secondary">
            {stack.length > 0 ? (
              <span className="text-indigo-800">{stack.map((tag) => tag.title).join(' · ')}</span>
            ) : null}
            <time dateTime={doc.publishedAt}>{date}</time>
            <span aria-hidden="true">·</span>
            <ReadingTime content={doc.content} template={(m) => t('minRead', { minutes: m })} />
          </div>
          <h1 className="mt-4 max-w-[52rem] font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] tracking-[-0.01em] text-sumi-text">
            {doc.title}
          </h1>
          <p className="mt-4 max-w-[65ch] text-[1.125rem] leading-[1.85] text-sumi-secondary">
            {doc.excerpt}
          </p>
        </header>

        <OriginCallout
          locale={locale as Locale}
          sourceProject={doc.sourceProject}
          sourcePath={doc.sourcePath}
          inspirationHref={inspirationOriginHref('inspirations', doc.slug, locale)}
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

        <div className="mt-12 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-12">
          <div className="order-2 min-w-0 lg:order-1">
            {headings.length >= 3 ? (
              <nav
                aria-label={t('toc')}
                className="mb-12 max-w-[65ch] border-y border-border-on-light py-6"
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

            <div className="max-w-[65ch] text-[1rem] leading-[1.85] text-sumi-text">
              <RichText data={doc.content} renderStages={stageBlocks.length === 0} />
            </div>

            {stack.length > 0 ? (
              <ul className="mt-12 flex max-w-[65ch] flex-wrap gap-x-4 gap-y-2 border-t border-border-on-light pt-6">
                {stack.map((tag) => (
                  <li key={tag.id}>
                    <Link
                      href={`/inspiration?stack=${tag.slug}`}
                      className="font-mono text-[0.75rem] text-indigo-800 hover:underline"
                    >
                      #{tag.title}
                    </Link>
                  </li>
                ))}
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
                        href={`/inspiration/${item.slug}`}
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
              <nav
                aria-label={`${t('prev')} / ${t('next')}`}
                className="flex flex-1 justify-between gap-4"
              >
                {prev ? (
                  <Link
                    href={`/inspiration/${prev.slug}`}
                    className="border border-border-on-light px-4 py-3 font-mono text-[0.75rem] text-sumi-secondary hover:border-indigo-800 hover:text-indigo-800"
                  >
                    ← {t('prev')}
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link
                    href={`/inspiration/${next.slug}`}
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

          {stageBlocks.length > 0 ? (
            <aside
              aria-label={t('stageLabel')}
              className="order-1 mb-8 min-w-0 space-y-6 lg:order-2 lg:sticky lg:top-24 lg:mb-0 lg:self-start"
            >
              {stageBlocks.map((stage, index) => (
                <DemoStage
                  key={index}
                  demo={stage}
                  caption={stage.caption}
                  code={stage.code}
                  compact
                />
              ))}
            </aside>
          ) : null}
        </div>
      </div>
    </article>
  )
}
