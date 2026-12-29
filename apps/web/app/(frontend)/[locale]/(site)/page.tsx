import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { getFeaturedProjects, getPosts, getSettings } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { whatsappHref } from '@/lib/whatsapp'

import { Button } from '@/components/ui/Button'
import { SealStamp } from '@/components/ui/SealStamp'
import { VerticalLabel } from '@/components/ui/VerticalLabel'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { PostCard } from '@/components/ui/PostCard'
import { MotionAction } from '@/components/ui/MotionAction'
import { ProcessSteps } from '@/components/home/ProcessSteps'
import { Capabilities } from '@/components/home/Capabilities'
import { DesignPrinciple } from '@/components/home/DesignPrinciple'
import { MakerSection } from '@/components/home/MakerSection'
import { MaskHeading } from '@/components/hero/MaskHeading'
import { InkScene } from '@/components/hero/InkScene'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return { alternates: alternates(locale as Locale, '/') }
}

/**
 * Home page, eight sections (design-system/pages/home.md):
 * 01 Hero, 02 design principle, 03 five strokes + signature, 04 featured works,
 * 05 capabilities, 06 process, 07 latest posts (the site's only light block),
 * 08 CTA inverted.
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
            <MaskHeading
              text={settings.tagline || t('heroTitle')}
              className="mt-8 font-serif text-[length:var(--type-display)] leading-[0.95] tracking-[-0.03em] text-ink-100"
            />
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

          {/* Right five columns: the ink scene (three.js on wide screens,
              static SVG under reduced motion or on small ones). */}
          <div className="relative hidden md:col-span-5 md:block">
            <InkScene />
          </div>
        </div>
      </section>

      {/* 02 Design principle: the card stack owns its own motion (pin +
          scrub on desktop), so the section does not declare data-motion.
          An entrance animation would leave a transform on the section and
          break the fixed pin inside it. */}
      <section className="border-t border-sumi-600 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <DesignPrinciple />
        </div>
      </section>

      {/* 03 Five strokes + signature: the maker's story, then a one-time stamp. */}
      <MakerSection />

      {/* 04 Featured works */}
      <section data-motion="permeate" className="border-t border-sumi-600 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex items-end justify-between gap-6">
            <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
              <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
                03 /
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

          <div className="mt-16 flex justify-center md:justify-start">
            <MotionAction
              href="/works"
              label={t('worksAllButton')}
              scheme="sweep"
              surface="dark"
            />
          </div>
        </div>
      </section>

      {/* 05 Capabilities */}
      <section data-motion="permeate" className="border-t border-sumi-600 bg-sumi-800 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
              <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
                04 /
              </span>
            {t('capabilities')}
          </h2>
          <Capabilities />
        </div>
      </section>

      {/* 06 Process */}
      <section data-motion="permeate" className="border-t border-sumi-600 px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
            <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
              05 /
            </span>
            {t('process')}
          </h2>
          <ProcessSteps steps={settings.processSteps ?? []} />
        </div>
      </section>

      {/* 07 Latest posts: the only light block on the home page */}
      <section data-motion="permeate" data-surface="light" className="px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15]">
            <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
              06 /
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

      {/* 08 CTA: no background of its own, so the fixed ink layer shows
          through; the ink gathers around the seal above the WhatsApp button. */}
      <section id="cta" data-motion="permeate" className="scroll-mt-16 px-4 py-24 md:px-12">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-x-4 gap-y-8 md:grid-cols-12 md:gap-12">
          <h2 className="col-span-1 max-w-[20ch] font-serif text-[length:var(--type-h1)] leading-[1.05] tracking-[-0.02em] text-ink-100 md:col-span-7">
            {t('ctaTitle')}
          </h2>
          <p className="col-span-1 max-w-[52ch] text-[1.125rem] leading-relaxed text-ink-300 md:col-span-7 md:col-start-1">
            {t('ctaBody')}
          </p>
          <div className="col-span-1 flex flex-col items-center gap-3 md:col-span-4 md:col-start-9">
            {whatsapp ? (
              <SealStamp href={whatsapp} label={t('sealLink')} />
            ) : null}
            {whatsapp ? (
              <Button
                variant="primary"
                surface="dark"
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
                className="font-mono text-[0.8125rem] text-indigo-300 underline underline-offset-4"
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
