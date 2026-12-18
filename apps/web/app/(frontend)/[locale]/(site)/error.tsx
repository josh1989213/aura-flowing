'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'

/**
 * 500 page (design-system/pages/not-found.md).
 *
 * Client component (error boundaries must be). It shows the same skeleton as
 * the 404 with different copy and a "go back" action. Technical details are
 * deliberately never rendered: they belong in the server log.
 * noindex, nofollow is set by the parent segment metadata.
 */
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  const t = useTranslations('error')
  const router = useRouter()

  useEffect(() => {
    // Report to the platform log once; the user never sees the detail.
    console.error(error)
  }, [error])

  return (
    <section className="px-4 pb-32 pt-16 md:px-12">
      <div className="mx-auto max-w-[1440px]">
        <span className="inline-flex items-center gap-2 font-mono text-[0.75rem] uppercase tracking-[0.28em] text-ink-500">
          <span className="text-indigo-300">05</span>
          <span aria-hidden="true">/</span>
          {t('label')}
        </span>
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
                className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300 underline-offset-4 hover:underline"
              >
                {t('home')}
              </Link>
              <button
                type="button"
                onClick={() => router.back()}
                className="font-mono text-[0.8125rem] uppercase tracking-[0.08em] text-indigo-300 underline-offset-4 hover:underline"
              >
                {t('back')}
              </button>
            </div>
          </div>
          <div className="hidden md:col-span-5 md:block" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
