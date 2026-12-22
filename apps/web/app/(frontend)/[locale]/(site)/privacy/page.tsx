import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { formatLegalDate, LEGAL_UPDATED_AT, PRIVACY_SECTIONS } from '@/lib/legal'
import { getSettings } from '@/lib/queries'
import { alternates } from '@/lib/seo'

import { LegalDocument } from '@/components/legal/LegalDocument'

/**
 * /privacy (design-system/pages/privacy.md).
 *
 * Describes what the site actually does, not boilerplate: Cloudflare
 * hosting, NEXT_LOCALE only after consent, GTM/GA gated on the same
 * consent, the consent flag in localStorage, no forms and no accounts.
 * If any of that changes (a new tag, a new cookie), this page changes with
 * it in the same commit.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'legal.privacy' })
  return {
    title: t('label'),
    description: t('intro'),
    alternates: alternates(locale as Locale, '/privacy'),
  }
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)

  const t = await getTranslations('legal')
  const settings = await getSettings(locale as Locale)

  return (
    <LegalDocument
      eyebrow={`${t('eyebrow')} / ${t('privacy.label')}`}
      title={t('privacy.title')}
      updated={t('updated', { date: formatLegalDate(locale, LEGAL_UPDATED_AT) })}
      intro={t('privacy.intro')}
      sections={PRIVACY_SECTIONS.map((key) => ({
        key,
        title: t(`privacy.sections.${key}.title`),
        body: t.rich(`privacy.sections.${key}.body`, {
          email: settings.email ?? '',
          emailLink: (chunks) =>
            settings.email ? (
              <a
                href={`mailto:${settings.email}`}
                className="text-indigo-800 underline underline-offset-4"
              >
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
