import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { demoAction } from '@/lib/demo'
import { getNextProject, getProjectBySlug, getSettings, resolveLocalizedSlug } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { breadcrumbJsonLd, creativeWorkJsonLd } from '@/lib/jsonld'
import { populated } from '@/lib/payload'
import { whatsappHref } from '@/lib/whatsapp'
import type { Media, Project } from '@/payload-types'

import { Button } from '@/components/ui/Button'
import { Tag } from '@/components/ui/Tag'
import { RichText } from '@/components/blog/RichText'
import { JsonLd } from '@/components/seo/JsonLd'

/**
 * /works/[slug] (design-system/pages/works.md).
 *
 * Asymmetric two-column split 6 / 5 / (1 of margin), separated by a 1px rule
 * instead of card frames. The "try it" button is the page's only solid
 * indigo button, deliberately.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const project = await getProjectBySlug(locale as Locale, decodeURIComponent(slug))
  if (!project) return {}
  return {
    title: project.title,
    description: project.summary,
    alternates: alternates(locale as Locale, `/works/${project.slug}`),
    openGraph: {
      title: project.title,
      description: project.summary,
      type: 'article',
      siteName: 'AURA FLOWING',
      locale: locale === 'zh-TW' ? 'zh_TW' : 'en_US',
      alternateLocale: locale === 'zh-TW' ? 'en_US' : 'zh_TW',
    },
    twitter: {
      card: 'summary',
      title: project.title,
      description: project.summary,
    },
  }
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale as Locale)

  const resolved = await resolveLocalizedSlug(
    'projects',
    locale as Locale,
    '/works',
    decodeURIComponent(slug),
  )
  if (!resolved) notFound()
  if (resolved.kind === 'redirect') redirect(resolved.href)
  const project = resolved.doc as Project

  const [t, settings, next] = await Promise.all([
    getTranslations('works'),
    getSettings(locale as Locale),
    getNextProject(locale as Locale, project.order),
  ])

  const hero = populated<Media>(project.heroMedia)
  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber, project.title)
    : null
  const demoHref = project.demoKind === 'site' ? '/' : `/demo/${project.slug}`
  const action = demoAction(project)
  const demoCta =
    action === 'site' ? t('visitSite') : action === 'ready' ? t('tryIt') : t('comingSoon')

  return (
    <article className="px-4 pb-24 pt-16 md:px-12">
      <JsonLd data={creativeWorkJsonLd(project, locale as Locale)} />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: 'Home', path: '/' },
          { name: t('back'), path: '/works' },
          { name: project.title, path: `/works/${project.slug}` },
        ])}
      />
      <div className="mx-auto max-w-[1440px]">
        <Link
          href="/works"
          className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-300 hover:text-indigo-300"
        >
          ← {t('back')}
        </Link>

        <header className="mt-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-sumi-600 pb-8">
          <div>
            <h1 className="font-serif text-[length:var(--type-h1)] leading-[1.05] tracking-[-0.02em] text-ink-100">
              {project.title}
            </h1>
            <p className="mt-4 max-w-[40ch] font-serif text-[1.5rem] leading-snug text-ink-300">
              {project.summary}
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {project.techTags?.map((tag) =>
              typeof tag === 'object' ? (
                <li key={tag.id}>
                  <Tag>{tag.title}</Tag>
                </li>
              ) : null,
            )}
          </ul>
        </header>

        {hero?.url ? (
          <figure className="mt-8 border border-sumi-600">
            <div className="aspect-[16/9] overflow-hidden bg-sumi-800">
              {/* eslint-disable-next-line @next/next/no-img-element -- Payload media on R2 */}
              <img src={hero.url} alt={hero.alt} className="h-full w-full object-cover" />
            </div>
            {hero.caption ? (
              <figcaption className="border-t border-sumi-600 px-4 py-2 font-mono text-[0.6875rem] text-ink-500">
                {hero.caption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="mt-16 grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <h2 className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
              {t('whatIsIt')}
            </h2>
            <div className="mt-6 text-[1rem] leading-[1.85] text-ink-300">
              <RichText data={project.description} />
            </div>

            <h2 className="mt-16 border-t border-sumi-600 pt-8 font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
              {t('experience')}
            </h2>
            <ul className="mt-6 divide-y divide-sumi-600 border-y border-sumi-600">
              {project.interactionNotes?.map((note, i) => (
                <li
                  key={note.id ?? i}
                  className="flex min-h-[48px] items-center gap-4 py-3 text-[0.9375rem]"
                >
                  <span className="w-[7rem] shrink-0 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500">
                    {note.action}
                  </span>
                  <span aria-hidden="true" className="text-indigo-300">
                    →
                  </span>
                  <span className="text-ink-100">{note.result}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="border-t border-sumi-600 pt-8 md:col-span-5 md:col-start-8 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <h2 className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
              {t('techBreakdown')}
            </h2>
            {project.techBreakdown && project.techBreakdown.length > 0 ? (
              <ul className="mt-6 space-y-2 text-[0.9375rem] text-ink-300">
                {project.techBreakdown.map((row, i) => (
                  <li key={row.id ?? i} className="flex gap-3">
                    <span aria-hidden="true" className="text-ink-500">
                      •
                    </span>
                    {row.item}
                  </li>
                ))}
              </ul>
            ) : null}

            {project.results ? (
              <>
                <h2 className="mt-12 border-t border-sumi-600 pt-8 font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
                  {t('results')}
                </h2>
                <div className="mt-6 text-[0.9375rem] leading-[1.85] text-ink-300">
                  <RichText data={project.results} />
                </div>
              </>
            ) : null}
          </aside>
        </div>

        <div className="mt-16 border-t border-sumi-600 pt-12">
          <Link href={demoHref}>
            <Button variant="primary" surface="dark" className="w-full md:w-auto">
              {demoCta}
            </Button>
          </Link>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
            {next ? (
              <Link
                href={`/works/${next.slug}`}
                className="border border-sumi-600 px-6 py-3 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-300 hover:border-indigo-300 hover:text-indigo-300"
              >
                {t('next')} → {next.title}
              </Link>
            ) : (
              <span />
            )}
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-300 underline underline-offset-4"
              >
                {t('whatsapp')}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}
