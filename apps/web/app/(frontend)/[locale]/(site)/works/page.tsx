import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { getProjects } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { collectionPageJsonLd, itemListJsonLd } from '@/lib/jsonld'

import { JsonLd } from '@/components/seo/JsonLd'

import { VerticalLabel } from '@/components/ui/VerticalLabel'
import { FilterBar } from '@/components/ui/FilterBar'
import { ProjectCard } from '@/components/ui/ProjectCard'

/**
 * /works list (design-system/pages/works.md).
 *
 * The industry filter is a URL parameter (`?industry=saas`) rather than
 * client state: shareable, back-button friendly and crawlable. The values
 * are stable slugs; only the labels are localized.
 */
const INDUSTRIES = ['portfolio', 'architecture', 'coffee', 'saas', 'skincare'] as const

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'works' })
  return { title: t('title'), description: t('lead'), alternates: alternates(locale as Locale, '/works') }
}

export default async function WorksPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ industry?: string }>
}) {
  const [{ locale }, { industry }] = await Promise.all([params, searchParams])
  setRequestLocale(locale as Locale)

  const t = await getTranslations('works')
  const selected = industry && INDUSTRIES.includes(industry as (typeof INDUSTRIES)[number]) ? industry : null
  const projects = await getProjects(locale as Locale, { industry: selected })

  const options = [
    { value: 'all', label: t('filterAll') },
    ...INDUSTRIES.map((value) => ({ value, label: t(`industry.${value}`) })),
  ]

  return (
    <section className="px-4 pb-24 pt-16 md:px-12">
      <JsonLd data={collectionPageJsonLd(locale as Locale, '/works', t('title'))} />
      <JsonLd
        data={itemListJsonLd(
          locale as Locale,
          projects.map((project) => ({ name: project.title, path: `/works/${project.slug}` })),
        )}
      />
      <div className="mx-auto max-w-[1440px]">
        <VerticalLabel index="01" text={t('title')} />
        <h1 className="mt-6 font-serif text-[length:var(--type-h1)] leading-[1.05] tracking-[-0.02em] text-ink-100">
          {t('title')}
        </h1>
        <p className="mt-4 max-w-[52ch] text-[length:var(--type-lead)] text-ink-300">{t('lead')}</p>

        <div className="mt-12 border-y border-sumi-600 py-4">
          <FilterBar options={options} selected={selected} basePath="/works" />
        </div>

        {projects.length === 0 ? (
          <p className="mt-16 text-ink-500">{t('empty')}</p>
        ) : (
          <ul data-motion="permeate" className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-12">
            {projects.map((project, i) => (
              <li
                key={project.id}
                className={[
                  'md:col-span-6',
                  // Staggered grid: odd rows shift one column right.
                  i % 4 === 2 ? 'md:col-start-2' : '',
                  i % 4 === 3 ? 'md:col-start-8' : '',
                ].join(' ')}
              >
                <ProjectCard project={project} priority={i < 2} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
