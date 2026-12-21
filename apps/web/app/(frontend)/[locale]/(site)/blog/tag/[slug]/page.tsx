import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { getPostsByTag, getTagBySlug } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { collectionPageJsonLd, itemListJsonLd } from '@/lib/jsonld'

import { PostCard } from '@/components/ui/PostCard'
import { JsonLd } from '@/components/seo/JsonLd'

/**
 * /blog/tag/[slug] (design-system/pages/blog.md).
 *
 * The cluster page behind every `#tag` on an article: tags were plain spans,
 * so articles had no hub to link through. Tags are not localized, so the same
 * slug works for both locales.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const tag = await getTagBySlug(decodeURIComponent(slug))
  if (!tag) return {}
  return {
    title: `#${tag.title}`,
    description: `Posts tagged ${tag.title}`,
    alternates: alternates(locale as Locale, `/blog/tag/${tag.slug}`),
  }
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale as Locale)

  const tag = await getTagBySlug(decodeURIComponent(slug))
  if (!tag) notFound()

  const [t, posts] = await Promise.all([
    getTranslations('blog'),
    getPostsByTag(locale as Locale, tag.id),
  ])

  const items = posts.map((post) => ({
    name: post.title,
    path: `/blog/${post.slug}`,
  }))

  return (
    <section data-surface="light" className="px-4 pb-24 pt-16 md:px-12">
      <JsonLd data={collectionPageJsonLd(locale as Locale, `/blog/tag/${tag.slug}`, `#${tag.title}`)} />
      <JsonLd data={itemListJsonLd(locale as Locale, items)} />
      <div className="mx-auto max-w-[1440px]">
        <Link
          href="/blog"
          className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-sumi-secondary hover:text-indigo-800"
        >
          ← {t('back')}
        </Link>
        <h1 className="mt-6 font-serif text-[clamp(2rem,3vw,3rem)] leading-[1.15] text-sumi-text">
          #{tag.title}
        </h1>
        {posts.length === 0 ? (
          <p className="mt-16 text-sumi-secondary">{t('empty')}</p>
        ) : (
          <ul className="mt-12 grid grid-cols-1 border-t border-border-on-light md:grid-cols-2">
            {posts.map((post) => (
              <li
                key={post.id}
                className="border-b border-border-on-light md:odd:border-r md:odd:pr-8 md:even:pl-8"
              >
                <PostCard post={post} locale={locale as Locale} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
