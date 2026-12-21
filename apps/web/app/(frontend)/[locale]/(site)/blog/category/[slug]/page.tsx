import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { getCategoryBySlug, getPostsByCategory } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { collectionPageJsonLd, itemListJsonLd } from '@/lib/jsonld'

import { PostCard } from '@/components/ui/PostCard'
import { JsonLd } from '@/components/seo/JsonLd'

/**
 * /blog/category/[slug] (design-system/pages/blog.md).
 *
 * Category titles are localized but the slug is shared, so both locales land
 * on the same document set with a translated heading.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const category = await getCategoryBySlug(locale as Locale, decodeURIComponent(slug))
  if (!category) return {}
  return {
    title: category.title,
    description: `Posts in ${category.title}`,
    alternates: alternates(locale as Locale, `/blog/category/${category.slug}`),
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale as Locale)

  const category = await getCategoryBySlug(locale as Locale, decodeURIComponent(slug))
  if (!category) notFound()

  const [t, posts] = await Promise.all([
    getTranslations('blog'),
    getPostsByCategory(locale as Locale, category.id),
  ])

  const items = posts.map((post) => ({
    name: post.title,
    path: `/blog/${post.slug}`,
  }))

  return (
    <section data-surface="light" className="px-4 pb-24 pt-16 md:px-12">
      <JsonLd
        data={collectionPageJsonLd(locale as Locale, `/blog/category/${category.slug}`, category.title)}
      />
      <JsonLd data={itemListJsonLd(locale as Locale, items)} />
      <div className="mx-auto max-w-[1440px]">
        <Link
          href="/blog"
          className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-sumi-secondary hover:text-indigo-800"
        >
          ← {t('back')}
        </Link>
        <h1 className="mt-6 font-serif text-[clamp(2rem,3vw,3rem)] leading-[1.15] text-sumi-text">
          {category.title}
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
