import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { getFeaturedProjects, getPosts, getSettings } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { whatsappHref } from '@/lib/whatsapp'

import { Button } from '@/components/ui/Button'
import { VerticalLabel } from '@/components/ui/VerticalLabel'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { PostCard } from '@/components/ui/PostCard'
import { ProcessSteps } from '@/components/home/ProcessSteps'
import { Capabilities } from '@/components/home/Capabilities'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return { alternates: alternates(locale as Locale, '/') }
}

/**
 * Home page, six sections (design-system/pages/home.md):
 * 01 Hero, 02 featured works, 03 capabilities, 04 process,
 * 05 latest posts (the site's only light block), 06 CTA inverted.
 *
 * The three.js ink scene is P4; the hero keeps its right five columns for
 * the static ink-wash placeholder so the layout does not move when it
 * arrives.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)

  const t = await getTranslations('home')
  const [settings, projects, posts] = await Promise.all([
    getSettings(locale as Locale),
    getFeaturedProjects(locale as Locale, 3),
    getPosts(locale as Locale, { limit: 3 }),
  ])

  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber, settings.tagline)
    : undefined

  return (
    <>
      {/* 01 Hero */}
      <section className="relative overflow-hidden px-4 pb-24 pt-16 md:px-12 md:pb-32 md:pt-24">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-7">
            <VerticalLabel index="00" text={t('heroLabel')} />
            <h1 className="mt-8 font-serif text-[length:var(--type-display)] leading-[0.95] tracking-[-0.03em] text-ink-100">
              {settings.tagline || t('heroTitle')}
            </h1>
            <p className="mt-8 max-w-[65ch] text-[length:var(--type-lead)] leading-relaxed text-ink-300">
              {t('heroLead')}
            </p>
            <p className="mt-6 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
              {t('heroLocation')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/works">
                <Button variant="primary" surface="dark" tabIndex={-1}>
                  {t('heroCta')}
                </Button>
              </Link>
              {whatsapp ? (
                <Button
                  variant="secondary"
                  surface="dark"
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('heroWhatsapp')}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Right five columns: reserved for the ink scene (P4). */}
          <div className="relative hidden md:col-span-5 md:block" aria-hidden="true">
            <InkWash />
          </div>
        </div>
      </section>

      {/* 02 Featured works */}
      <section className="border-t border-sumi-600 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex items-end justify-between gap-6">
            <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
              <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
                01 /
              </span>
              {t('works')}
            </h2>
            <Link
              href="/works"
              className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-300 hover:text-indigo-300"
            >
              {t('worksAll')} →
            </Link>
          </div>

          {projects.length === 0 ? (
            <p className="mt-12 text-ink-500">{t('worksAll')}</p>
          ) : (
            <ul className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-12">
              {projects.map((project, i) => (
                <li
                  key={project.id}
                  className={
                    i < 2
                      ? 'md:col-span-6'
                      : 'md:col-span-8 md:col-start-5'
                  }
                >
                  <ProjectCard project={project} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 03 Capabilities */}
      <section className="border-t border-sumi-600 bg-sumi-800 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
            <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
              02 /
            </span>
            {t('capabilities')}
          </h2>
          <Capabilities />
        </div>
      </section>

      {/* 04 Process */}
      <section className="border-t border-sumi-600 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
            <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
              03 /
            </span>
            {t('process')}
          </h2>
          <ProcessSteps steps={settings.processSteps ?? []} />
        </div>
      </section>

      {/* 05 Latest posts: the only light block on the home page */}
      <section data-surface="light" className="px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15]">
            <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
              04 /
            </span>
            {t('journal')}
          </h2>
          {posts.length === 0 ? (
            <p className="mt-12 text-sumi-secondary">Journal</p>
          ) : (
            <ul className="mt-12 grid grid-cols-1 gap-0 border-t border-border-on-light md:grid-cols-3">
              {posts.map((post) => (
                <li key={post.id} className="border-b border-border-on-light md:border-r md:last:border-r-0">
                  <PostCard post={post} locale={locale as Locale} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 06 CTA: inverted, ink-100 background with sumi-900 text */}
      <section className="bg-ink-100 px-4 py-24 text-sumi-900 md:px-12">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <h2 className="max-w-[20ch] font-serif text-[length:var(--type-h1)] leading-[1.05] tracking-[-0.02em]">
              {t('ctaTitle')}
            </h2>
            <p className="mt-6 max-w-[52ch] text-[1.125rem] leading-relaxed text-sumi-secondary">
              {t('ctaBody')}
            </p>
          </div>
          <div className="flex flex-col items-start gap-3">
            {whatsapp ? (
              <Button
                variant="primary"
                surface="light"
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('ctaButton')}
              </Button>
            ) : null}
            {settings.email ? (
              <a
                href={`mailto:${settings.email}`}
                className="font-mono text-[0.8125rem] text-indigo-800 underline underline-offset-4"
              >
                {settings.email}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  )
}

/**
 * Static ink-wash placeholder for the hero's right columns.
 *
 * Concentric ink rings fading out, drawn with the token palette. It sits
 * exactly where the three.js scene will be so the hero does not reflow in P4.
 */
function InkWash() {
  return (
    <div className="flex h-full min-h-[320px] items-center justify-center">
      <svg viewBox="0 0 400 400" className="h-auto w-full max-w-[420px]" role="presentation">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle
            key={i}
            cx="200"
            cy="200"
            r={40 + i * 34}
            fill="none"
            stroke="var(--indigo-300)"
            strokeWidth={i === 0 ? 1.5 : 0.75}
            opacity={0.55 - i * 0.1}
          />
        ))}
        <circle cx="200" cy="200" r="3" fill="var(--indigo-200)" opacity="0.9" />
      </svg>
    </div>
  )
}
