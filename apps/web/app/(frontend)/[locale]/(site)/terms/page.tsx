import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { formatLegalDate, LEGAL_UPDATED_AT, TERMS_SECTIONS } from '@/lib/legal'
import { getSettings } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { whatsappHref } from '@/lib/whatsapp'

import { LegalDocument } from '@/components/legal/LegalDocument'

/**
 * /terms (design-system/pages/terms.md).
 *
 * Static text from the message files, not Payload: legal copy changes
 * rarely and a deploy is already the right review step for it. Only the
 * contact details come from Settings, so they stay in one place.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'legal.terms' })
  return {
    title: t('label'),
    description: t('intro'),
    alternates: alternates(locale as Locale, '/terms'),
  }
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)

  const t = await getTranslations('legal')
  const settings = await getSettings(locale as Locale)
  const whatsapp = settings.whatsappNumber ? whatsappHref(settings.whatsappNumber) : null

  const linkClass = 'text-indigo-800 underline underline-offset-4'

  return (
    <LegalDocument
      eyebrow={`${t('eyebrow')} / ${t('terms.label')}`}
      title={t('terms.title')}
      updated={t('updated', { date: formatLegalDate(locale, LEGAL_UPDATED_AT) })}
      intro={t('terms.intro')}
      sections={TERMS_SECTIONS.map((key) => ({
        key,
        title: t(`terms.sections.${key}.title`),
        body: t.rich(`terms.sections.${key}.body`, {
          email: settings.email ?? '',
          emailLink: (chunks) =>
            settings.email ? (
              <a href={`mailto:${settings.email}`} className={linkClass}>
                {chunks}
              </a>
            ) : (
              chunks
            ),
          waLink: (chunks) =>
            whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {chunks}
              </a>
            ) : (
              chunks
            ),
        }),
      }))}
    />
  )
}
