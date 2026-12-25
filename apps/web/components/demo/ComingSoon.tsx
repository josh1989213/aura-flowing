import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'

/**
 * Coming Soon state for /demo/[slug] (design-system/pages/demo.md).
 *
 * Shown when an embedded project has no demoSlug yet: the wrapper page exists
 * but there is nothing to embed. Full-screen, no chrome, same dark ground as
 * the demo shell so the transition into the real demo later keeps the same
 * frame. No vermilion here: the loading ring is the only vermilion on this
 * route (whitelist item 4).
 */
export async function ComingSoon({
  title,
  showcaseHref,
}: {
  title: string
  showcaseHref: string
}) {
  const t = await getTranslations('demo')

  return (
    <div
      className="flex h-dvh w-full flex-col items-center justify-center gap-6 bg-sumi-900 px-6 text-center text-ink-100"
      style={{ colorScheme: 'dark' }}
    >
      <p className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
        {t('comingSoon')}
      </p>
      <h1 className="max-w-[24ch] font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
        {title}
      </h1>
      <p className="max-w-[44ch] text-[1rem] leading-[1.85] text-ink-300">{t('unavailable')}</p>
      <Link
        href={showcaseHref}
        className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-300 underline underline-offset-4 hover:text-indigo-200"
      >
        {t('viewShowcase')} →
      </Link>
    </div>
  )
}
