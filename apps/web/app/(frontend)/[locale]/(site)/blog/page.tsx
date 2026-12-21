import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { getPosts } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { collectionPageJsonLd, itemListJsonLd } from '@/lib/jsonld'
import { populated } from '@/lib/payload'
import type { Category, Media } from '@/payload-types'

import { JsonLd } from '@/components/seo/JsonLd'

import { VerticalLabel } from '@/components/ui/VerticalLabel'
import { ReadingTime } from '@/components/ui/ReadingTime'
import { MotionAction } from '@/components/ui/MotionAction'
import { Link } from '@/i18n/navigation'

/**
 * /blog list (design-system/pages/blog.md).
 *
 * The site's light reading area: --paper background, indigo-800 for category
 * labels (10.79 on paper). First post is a wide card (cover left 7, text
 * right 5); the rest form a two-column grid divided by 1px rules, not cards.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'blog' })
  return {
    title: t('title'),
    description: t('lead'),
    alternates: alternates(locale as Locale, '/blog'),
    openGraph: { title: t('title'), description: t('lead'), type: 'website', siteName: 'AURA FLOWING' },
    twitter: { card: 'summary', title: t('title'), description: t('lead') },
  }
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)

  const t = await getTranslations('blog')
  const posts = await getPosts(locale as Locale)
  const [hero, ...rest] = posts

  return (
    <section data-surface="light" className="px-4 pb-24 pt-16 md:px-12">
      <JsonLd data={collectionPageJsonLd(locale as Locale, '/blog', t('title'))} />
      <JsonLd
        data={itemListJsonLd(
          locale as Locale,
          posts.map((post) => ({ name: post.title, path: `/blog/${post.slug}` })),
        )}
      />
      <div className="mx-auto max-w-[1440px]">
        <VerticalLabel
          index="02"
          text={t('title')}
          className="[&_.index]:text-indigo-800 [&_span]:text-sumi-secondary"
        />
        <h1 className="mt-6 max-w-[34ch] font-serif text-[clamp(2rem,3vw,3rem)] leading-[1.15] text-sumi-text">
          {t('lead')}
        </h1>

        {!hero ? (
          <p className="mt-16 text-sumi-secondary">{t('empty')}</p>
        ) : (
          <>
            <WideCard
              post={hero}
              locale={locale as Locale}
              dateLabel={(d) =>
                new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d)
              }
              readLabel={(m) => t('minRead', { minutes: m })}
              readAction={t('read')}
            />

            {rest.length > 0 ? (
              <ul className="mt-12 grid grid-cols-1 border-t border-border-on-light md:grid-cols-2">
                {rest.map((post) => (
                  <li
                    key={post.id}
                    className="border-b border-border-on-light md:odd:border-r md:odd:pr-8 md:even:pl-8"
                  >
                    <CompactCard
                      post={post}
                      locale={locale as Locale}
                      dateLabel={(d) =>
                        new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d)
                      }
                      readLabel={(m) => t('minRead', { minutes: m })}
                      readAction={t('read')}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </div>
    </section>
  )
}

type CardProps = {
  post: Awaited<ReturnType<typeof getPosts>>[number]
  locale: Locale
  dateLabel: (date: Date) => string
  readLabel: (minutes: number) => string
  readAction: string
}

function categoryName(category: CardProps['post']['category']): string | null {
  const doc = populated<Category>(category)
  return doc?.title ?? null
}

function WideCard({ post, dateLabel, readLabel, readAction }: CardProps) {
  const cover = populated<Media>(post.cover)
  return (
    <article className="mt-12 grid grid-cols-1 gap-8 border-y border-border-on-light py-8 md:grid-cols-12">
      <Link
        href={`/blog/${post.slug}`}
        className="block aspect-[16/10] overflow-hidden border border-border-on-light md:col-span-7"
        tabIndex={-1}
        aria-hidden="true"
      >
        {cover?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- Payload media on R2
          <img src={cover.url} alt="" className="h-full w-full object-cover" />
        ) : null}
      </Link>

      <div className="flex h-full flex-col md:col-span-5">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[0.75rem] text-sumi-secondary">
          {categoryName(post.category) ? (
            <span className="text-indigo-800">{categoryName(post.category)}</span>
          ) : null}
          <time dateTime={post.publishedAt}>{dateLabel(new Date(post.publishedAt))}</time>
          <span aria-hidden="true">·</span>
          <ReadingTime content={post.content} template={readLabel} />
        </div>
        <h2 className="mt-3 font-serif text-[1.75rem] leading-snug text-sumi-text">
          <Link href={`/blog/${post.slug}`} className="hover:text-indigo-800">
            {post.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-3 text-[1rem] leading-[1.85] text-sumi-secondary">
          {post.excerpt}
        </p>
        <div className="mt-auto flex justify-end pt-6">
          <MotionAction
            href={`/blog/${post.slug}`}
            label={readAction}
            aria-label={`${readAction}: ${post.title}`}
            scheme="underline"
            surface="light"
          />
        </div>
      </div>
    </article>
  )
}

function CompactCard({ post, dateLabel, readLabel, readAction }: CardProps) {
  const cover = populated<Media>(post.cover)
  return (
    <article className="flex h-full flex-col py-8">
      <div className="flex gap-6">
        {cover?.url ? (
          <Link
            href={`/blog/${post.slug}`}
            className="block aspect-[16/10] w-32 shrink-0 overflow-hidden border border-border-on-light"
            tabIndex={-1}
            aria-hidden="true"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Payload media on R2 */}
            <img src={cover.url} alt="" loading="lazy" className="h-full w-full object-cover" />
          </Link>
        ) : null}
        <div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[0.75rem] text-sumi-secondary">
            {categoryName(post.category) ? (
              <span className="text-indigo-800">{categoryName(post.category)}</span>
            ) : null}
            <time dateTime={post.publishedAt}>{dateLabel(new Date(post.publishedAt))}</time>
            <span aria-hidden="true">·</span>
            <ReadingTime content={post.content} template={readLabel} />
          </div>
          <h2 className="mt-2 font-serif text-[1.25rem] leading-snug text-sumi-text">
            <Link href={`/blog/${post.slug}`} className="hover:text-indigo-800">
              {post.title}
            </Link>
          </h2>
        </div>
      </div>
      <div className="mt-auto flex justify-end pt-4">
        <MotionAction
          href={`/blog/${post.slug}`}
          label={readAction}
          aria-label={`${readAction}: ${post.title}`}
          scheme="underline"
          surface="light"
        />
      </div>
    </article>
  )
}
