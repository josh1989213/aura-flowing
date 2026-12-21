import type { Metadata } from 'next'
import { JetBrains_Mono, Noto_Sans_JP, Noto_Serif_JP } from 'next/font/google'
import { getLocale } from 'next-intl/server'

import { siteUrl } from '@/lib/seo'

import './globals.css'

/*
 * Root layout for the public site: fonts, html/body, lang attribute.
 *
 * The locale comes from next-intl (resolved in i18n/request.ts from the URL
 * prefix or the NEXT_LOCALE cookie), so `lang` is correct on the server for
 * both /en and /zh-TW without a second dynamic segment here. The [locale]
 * layout below owns providers and chrome (Nav / Footer).
 *
 * Noto Serif/Sans JP cover zh-TW as well (MASTER.md 4.1), but CJK subsets are
 * huge. Google ships them as many unicode-range chunks, so we disable preload
 * and let the browser fetch only the chunks a page actually needs. Latin is
 * still the fast path for the default English locale.
 */
const serif = Noto_Serif_JP({
  weight: ['500', '600', '700'],
  preload: false,
  variable: '--font-noto-serif',
  display: 'swap',
})

const sans = Noto_Sans_JP({
  weight: ['300', '400', '500'],
  preload: false,
  variable: '--font-noto-sans',
  display: 'swap',
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  // metadataBase lets every relative OG/Twitter image resolve to the real
  // origin. Without a site URL (preview, local) Next warns on every relative
  // URL, so it is only set when the origin is actually known.
  ...(siteUrl() ? { metadataBase: new URL(siteUrl() as string) } : {}),
  title: 'AURA FLOWING',
  description: '互動展示專案為核心的接案作品集',
  openGraph: { siteName: 'AURA FLOWING', type: 'website' },
  twitter: { card: 'summary' },
  alternates: {
    types: {
      'application/rss+xml': [{ url: '/feed.xml', title: 'AURA FLOWING RSS' }],
    },
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${serif.variable} ${sans.variable} ${mono.variable} antialiased`}>
        {children}
      </body>
    </html>
  )
}
