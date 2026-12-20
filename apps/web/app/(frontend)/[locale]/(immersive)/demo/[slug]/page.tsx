import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { resolveLocalizedSlug } from '@/lib/queries'
import type { Project } from '@/payload-types'

import { DemoShell } from '@/components/demo/DemoShell'

/**
 * /demo/[slug] wrapper (design-system/pages/demo.md).
 *
 * noindex, nofollow: this is an interactive tool, not a content page. The
 * iframe points at the static build in /demos/<demoSlug>/; when demoSlug is
 * empty (or the build is absent) the shell shows a placeholder panel linking
 * back to the showcase page instead of a broken frame.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function DemoPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale as Locale)

  const resolved = await resolveLocalizedSlug(
    'projects',
    locale as Locale,
    '/demo',
    decodeURIComponent(slug),
  )
  if (!resolved) notFound()
  if (resolved.kind === 'redirect') redirect(resolved.href)
  const project = resolved.doc as Project

  const demoSlug = project.demoSlug?.trim()
  const demoUrl = demoSlug ? `/demos/${demoSlug}/` : ''

  return (
    <DemoShell
      title={project.title}
      demoUrl={demoUrl}
      available={Boolean(demoSlug)}
      showcaseHref={`/works/${project.slug}`}
    />
  )
}
