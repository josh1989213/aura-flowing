'use client'

import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { demoFromContent } from '@/lib/inspiration'
import { populated } from '@/lib/relationship'
import type { Media } from '@/payload-types'

import { FilterBar } from '@/components/ui/FilterBar'

import { PreviewCard } from './PreviewCard'
import { PreviewProvider } from './PreviewContext'

/**
 * The wall (/inspiration). Dark grid, one 16:10 cover per card, a mono
 * tech-stack line, and at most one live preview at a time (PreviewContext).
 */
type WallItem = {
  id: number
  title: string
  slug: string
  excerpt: string
  cover: Media | number | null
  stack: { id: number; title: string; slug: string }[]
  publishedAt: string
  content: unknown
}

export function WallGrid({ items, locale }: { items: WallItem[]; locale: string }) {
  const t = useTranslations('inspiration')

  return (
    <PreviewProvider>
      <ul className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const cover = populated<Media>(item.cover)
          const demo = demoFromContent(item.content)
          return (
            <li key={item.id} className="border-b border-sumi-600 pb-6">
              <PreviewCard
                id={String(item.id)}
                inlineKey={demo?.mode === 'inline' ? demo.inlineKey : null}
                posterUrl={cover?.url}
                posterAlt={cover?.alt ?? item.title}
              >
                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-500">
                  <span className="text-indigo-300">
                    {item.stack.map((tag) => tag.title).join(' · ')}
                  </span>
                  <time dateTime={item.publishedAt}>
                    {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
                      new Date(item.publishedAt),
                    )}
                  </time>
                </div>
                <h2 className="mt-2 font-serif text-[1.375rem] leading-snug text-ink-100">
                  <Link href={`/inspiration/${item.slug}`} className="hover:text-indigo-300">
                    {item.title}
                  </Link>
                </h2>
                <p className="mt-2 line-clamp-2 text-[0.9375rem] leading-[1.7] text-ink-300">
                  {item.excerpt}
                </p>
                <span className="sr-only">{t('previewHint')}</span>
              </PreviewCard>
            </li>
          )
        })}
      </ul>
    </PreviewProvider>
  )
}

/** Stack filter chips for the wall; the selected value lives in the URL. */
export function WallFilter({
  options,
  selected,
}: {
  options: { value: string; label: string }[]
  selected: string | null
}) {
  const t = useTranslations('inspiration')
  return (
    <FilterBar
      options={[{ value: '', label: t('all') }, ...options]}
      selected={selected}
      basePath="/inspiration"
      param="stack"
      label={t('filterLabel')}
    />
  )
}
