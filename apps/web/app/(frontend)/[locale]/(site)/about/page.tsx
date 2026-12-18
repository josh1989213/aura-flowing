import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { getSettings } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { whatsappHref } from '@/lib/whatsapp'

import { RichText } from '@/components/blog/RichText'
import { Seal } from '@/components/ui/Seal'
import { VerticalLabel } from '@/components/ui/VerticalLabel'

/**
 * /about (design-system/pages/about.md).
 *
 * Entirely light: --paper for intro and skills, --washi for the
 * collaboration block (the colour step itself separates sections, no extra
 * surfaces). Skills are a definition list with 1px level lines, not stars or
 * numbers: a number invites comparison, a line only signals familiarity.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'about' })
  return { title: t('label'), alternates: alternates(locale as Locale, '/about') }
}

const COLLABORATION = ['fullSite', 'motionModule', 'consulting', 'retainer'] as const

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)

  const t = await getTranslations('about')
  const settings = await getSettings(locale as Locale)
  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber, settings.tagline)
    : null

  return (
    <>
      <section data-surface="light" className="px-4 pb-24 pt-16 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
            <div className="md:col-span-7">
              <VerticalLabel
                index="03"
                text={t('label')}
                className="[&_.index]:text-indigo-800 [&_span]:text-sumi-secondary"
              />
              <h1 className="mt-6 font-serif text-[length:var(--type-display)] leading-[0.95] tracking-[-0.03em] text-sumi-text">
                {settings.siteName || 'AURA FLOWING'}
              </h1>
              <div className="mt-8 text-[1rem] leading-[1.85] text-sumi-text">
                <RichText data={settings.aboutIntro} />
              </div>
            </div>
            <div className="flex items-start justify-end md:col-span-5">
              <Seal size={44} />
            </div>
          </div>

          <h2 className="mt-24 font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
            {t('skills')}
          </h2>
          <dl className="mt-6 border-t border-border-on-light">
            {(settings.skills ?? []).map((skill, i) => (
              <div
                key={skill.id ?? i}
                className="grid grid-cols-1 gap-2 border-b border-border-on-light py-4 md:grid-cols-12 md:items-baseline md:gap-6"
              >
                <dt className="font-serif text-[1.125rem] text-sumi-text md:col-span-4">
                  {skill.name}
                </dt>
                <dd className="text-[0.9375rem] leading-[1.7] text-sumi-secondary md:col-span-6">
                  {skill.note}
                </dd>
                <dd className="md:col-span-2" aria-label={`${skill.level}%`}>
                  {/* 1px line: sumi-900 filled portion over border-on-light track */}
                  <div className="relative h-px w-full bg-border-on-light">
                    <div
                      className="absolute inset-y-0 left-0 bg-sumi-900"
                      style={{ width: `${Math.min(100, Math.max(0, skill.level))}%` }}
                    />
                  </div>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section data-surface="washi" className="px-4 py-24 md:px-12">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
            {t('collaboration')}
          </h2>
          <ul className="mt-6 border-t border-border-on-light">
            {COLLABORATION.map((key) => (
              <li key={key} className="border-b border-border-on-light py-8">
                <h3 className="font-serif text-[1.25rem] text-sumi-text">
                  {t(`collaborationItems.${key}.title`)}
                </h3>
                <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-[1.7] text-sumi-secondary">
                  {t(`collaborationItems.${key}.note`)}
                </p>
              </li>
            ))}
          </ul>

          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-block font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-800 underline underline-offset-4"
            >
              {t('whatsapp')} →
            </a>
          ) : null}
        </div>
      </section>
    </>
  )
}
