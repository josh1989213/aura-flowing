import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { collectionPageJsonLd, itemListJsonLd } from '@/lib/jsonld'
import { filterByStack } from '@/lib/inspiration'
import { getInspirations, getTags } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { descendantIds, topLevelTags } from '@/lib/tag-tree'
import type { Media, Tag as TagDoc } from '@/payload-types'

import { JsonLd } from '@/components/seo/JsonLd'
import { VerticalLabel } from '@/components/ui/VerticalLabel'
import { WallFilter, WallGrid } from '@/components/inspiration/WallGrid'

/**
 * /inspiration list (design-system/pages/inspiration.md).
 *
 * The dark wall: --sumi-900 background, a 16:10 cover per card, and one live
 * preview at most (PreviewContext). The filter is a URL value so the state is
 * shareable and every filtered view has a real address.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'inspiration' })
  return {
    title: t('title'),
    description: t('lead'),
    alternates: alternates(locale as Locale, '/inspiration'),
    openGraph: {
      title: t('title'),
      description: t('lead'),
      type: 'website',
      siteName: 'AURA FLOWING',
    },
    twitter: { card: 'summary', title: t('title'), description: t('lead') },
  }
}

export default async function InspirationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ stack?: string }>
}) {
  const { locale } = await params
  const { stack } = await searchParams
  setRequestLocale(locale as Locale)

  const t = await getTranslations('inspiration')
  const [all, tags] = await Promise.all([getInspirations(locale as Locale), getTags()])
  const selected = stack ?? null
  const selectedTag = selected ? tags.find((tag) => tag.slug === selected) : null
  const items = filterByStack(
    all,
    selected,
    selectedTag ? descendantIds(tags, selectedTag.id) : null,
  )
  // Chips only list top-level tags: children stay reachable through their parent.
  const chips = topLevelTags(tags)

  const wallItems = items.map((item) => ({
    id: item.id,
    title: item.title,
    slug: item.slug,
    excerpt: item.excerpt,
    cover: item.cover as Media | number | null,
    stack: (item.stack ?? [])
      .filter((tag): tag is TagDoc => typeof tag === 'object' && tag !== null)
      .map((tag) => ({ id: tag.id, title: tag.title, slug: tag.slug })),
    publishedAt: item.publishedAt,
    content: item.content,
  }))

  return (
    <section data-surface="dark" className="bg-sumi-900 px-4 pb-24 pt-16 md:px-12">
      <JsonLd data={collectionPageJsonLd(locale as Locale, '/inspiration', t('title'))} />
      <JsonLd
        data={itemListJsonLd(
          locale as Locale,
          wallItems.map((item) => ({ name: item.title, path: `/inspiration/${item.slug}` })),
        )}
      />
      <div className="mx-auto max-w-[1440px]">
        <VerticalLabel index="03" text={t('title')} />
        <h1 className="mt-6 max-w-[34ch] font-serif text-[clamp(2rem,3vw,3rem)] leading-[1.15] text-ink-100">
          {t('lead')}
        </h1>

        <div className="mt-10">
          <WallFilter
            selected={selected}
            options={chips.map((tag) => ({ value: tag.slug, label: tag.title }))}
          />
        </div>

        {wallItems.length === 0 ? (
          <p className="mt-16 text-ink-300">{t('empty')}</p>
        ) : (
          <div className="mt-10">
            <WallGrid items={wallItems} locale={locale} />
          </div>
        )}
      </div>
    </section>
  )
}
