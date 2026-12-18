import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'

import { VerticalLabel } from '@/components/ui/VerticalLabel'

/**
 * 404 (design-system/pages/not-found.md).
 *
 * Same skeleton as the error page, different copy. The status code is set in
 * the display size but in ink-500, never vermilion: an error page should not
 * be the brightest thing on the site, and vermilion is whitelisted elsewhere.
 * noindex, follow so crawlers do not index it but still find the home link.
 */
export default async function NotFound() {
  const t = await getTranslations('notFound')

  return (
    <section className="px-4 pb-32 pt-16 md:px-12">
      <div className="mx-auto max-w-[1440px]">
        <VerticalLabel index="05" text={t('label')} />
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="font-mono text-[length:var(--type-display)] leading-none text-ink-500">
              {t('code')}
            </p>
            <h1 className="mt-6 font-serif text-[length:var(--type-h1)] leading-[1.05] text-ink-100">
              {t('title')}
            </h1>
            <p className="mt-6 max-w-[40ch] text-[1.0625rem] leading-[1.85] text-ink-300">
              {t('body')}
            </p>
            <div className="mt-10 flex flex-wrap gap-8">
              <Link
                href="/"
                className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300 underline-offset-4 hover:underline hover:decoration-1"
              >
                {t('home')}
              </Link>
              <Link
                href="/works"
                className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300 underline-offset-4 hover:underline hover:decoration-1"
              >
                {t('works')}
              </Link>
            </div>
          </div>
          <div className="hidden md:col-span-5 md:block" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
