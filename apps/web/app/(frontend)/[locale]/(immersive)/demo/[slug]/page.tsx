import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { isDemoReady } from '@/lib/demo'
import { resolveLocalizedSlug } from '@/lib/queries'
import type { Project } from '@/payload-types'

import { ComingSoon } from '@/components/demo/ComingSoon'
import { DemoShell } from '@/components/demo/DemoShell'

/**
 * /demo/[slug] wrapper (design-system/pages/demo.md).
 *
 * noindex, nofollow: this is an interactive tool, not a content page. The
 * iframe points at the static build in /demos/<demoSlug>/. When the project
 * has no demoSlug yet (isDemoReady is false) this route renders the Coming
 * Soon screen instead of a broken frame; the showcase page links back to it.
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
  // Cloudflare Static Assets (html_handling: auto-trailing-slash) serves a
  // folder index at `/demos/<slug>/` with 200, and 307-redirects
  // `/demos/<slug>/index.html` to it. Vite's relative base (`./`) resolves
  // assets from this directory URL.
  const demoUrl = demoSlug ? `/demos/${demoSlug}/` : ''
  const showcaseHref = `/works/${project.slug}`

  if (!isDemoReady(project)) {
    return <ComingSoon title={project.title} showcaseHref={showcaseHref} />
  }

  return (
    <DemoShell
      title={project.title}
      demoUrl={demoUrl}
      available={Boolean(demoSlug)}
      showcaseHref={showcaseHref}
    />
  )
}
