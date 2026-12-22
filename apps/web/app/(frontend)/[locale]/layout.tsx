import type { Metadata } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { routing, type Locale } from '@/i18n/routing'
import { personJsonLd, websiteJsonLd } from '@/lib/jsonld'

import { ConsentBanner } from '@/components/layout/ConsentBanner'
import { GoogleTagManager } from '@/components/analytics/GoogleTagManager'
import { JsonLd } from '@/components/seo/JsonLd'

/**
 * Locale segment layout.
 *
 * next-intl's middleware rewrites every request to an internal path that
 * carries the locale (/about -> /en/about), so [locale] is always present
 * here. Invalid locales 404 instead of silently falling back.
 *
 * `setRequestLocale` opts the whole subtree into static rendering, which is
 * what lets the SSG pages (home, works, about, contact) pre-render for both
 * locales at build time.
 *
 * Chrome is not part of this layout: the (site) group renders Nav and
 * Footer, while (immersive) is the fullscreen demo page with no chrome at
 * all (design-system/pages/demo.md).
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'home' })
  return {
    title: { default: 'AURA FLOWING', template: '%s — AURA' },
    description: t('heroLead'),
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  setRequestLocale(locale)

  return (
    <NextIntlClientProvider>
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={personJsonLd()} />
      {children}
      <ConsentBanner />
      <GoogleTagManager containerId={process.env.NEXT_PUBLIC_GTM_ID} />
    </NextIntlClientProvider>
  )
}
