import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { getSettings } from '@/lib/queries'
import { alternates } from '@/lib/seo'
import { whatsappHref } from '@/lib/whatsapp'

import { Button } from '@/components/ui/Button'
import { VerticalLabel } from '@/components/ui/VerticalLabel'

/**
 * /contact (design-system/pages/contact.md).
 *
 * No form, by decision: clients reach out through messaging apps and email.
 * WhatsApp is the only call to action; email is plain text that gains an
 * underline on hover. Payment details never appear on the frontend.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'contact' })
  return { title: t('label'), description: t('lead'), alternates: alternates(locale as Locale, '/contact') }
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)

  const t = await getTranslations('contact')
  const settings = await getSettings(locale as Locale)
  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber, settings.tagline)
    : null

  return (
    <section className="px-4 pb-32 pt-16 md:px-12 md:pt-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-7">
            <VerticalLabel index="04" text={t('label')} />
            <h1 className="mt-8 max-w-[16ch] font-serif text-[length:var(--type-display)] leading-[0.95] tracking-[-0.03em] text-ink-100">
              {t('title')}
            </h1>
            <p className="mt-8 max-w-[52ch] text-[length:var(--type-lead)] leading-relaxed text-ink-300">
              {t('lead')}
            </p>

            <div className="mt-12 flex flex-col items-start gap-6">
              {whatsapp ? (
                <Button
                  variant="primary"
                  surface="dark"
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-8"
                >
                  {t('whatsapp')}
                </Button>
              ) : null}

              {settings.email ? (
                <a
                  href={`mailto:${settings.email}`}
                  className="font-mono text-[0.9375rem] text-ink-300 underline-offset-4 transition-colors duration-200 hover:text-ink-100 hover:underline hover:decoration-indigo-300"
                >
                  {settings.email}
                </a>
              ) : null}
            </div>
          </div>

          <div className="hidden md:col-span-5 md:block" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
