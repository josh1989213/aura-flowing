import { getLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { getSettings } from '@/lib/queries'
import { whatsappHref } from '@/lib/whatsapp'

import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { MotionProvider } from '@/components/motion/MotionProvider'

/**
 * Site chrome: nav, main landmark and footer for every public page except
 * the immersive demo (which lives in the sibling (immersive) group).
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const locale = (await getLocale()) as Locale
  const settings = await getSettings(locale)
  const whatsapp = settings.whatsappNumber
    ? whatsappHref(settings.whatsappNumber)
    : undefined

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-overlay)] focus:bg-paper focus:px-4 focus:py-2 focus:text-sumi-text"
      >
        Skip to content
      </a>
      <Nav whatsappHref={whatsapp} />
      <MotionProvider>
        <main id="main" className="min-h-dvh pt-16">
          {children}
        </main>
      </MotionProvider>
      <Footer settings={settings} />
    </>
  )
}
