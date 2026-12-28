import { getTranslations, setRequestLocale } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { demoAction } from '@/lib/demo'
import type { Project } from '@/payload-types'

/**
 * Origin callout for blog posts and inspiration notes (A + B,
 * runs/decisions/2026-12-29-article-origin-traceability.md;
 * hardened in runs/decisions/2026-12-29-hide-source-path.md).
 *
 * Tells the reader where the effect can be played and points to the
 * inspiration notes for the making-of. `sourcePath` is an internal-only
 * field and MUST NEVER be rendered anywhere in the public UI.
 * Rendered after <header> and before the cover <figure>. Uses only existing
 * 1px borders and indigo tokens (zero new vermilion, UX-029), and every
 * label comes from the next-intl `origin` namespace (AGENTS.md 4.4).
 */
type OriginProject = Pick<Project, 'slug' | 'title' | 'demoKind'> & { demoSlug?: string | null }

export type OriginCalloutProps = {
  locale?: Locale
  sourceProject?: number | OriginProject | null
  /** Internal-only provenance; accepted for compatibility, never rendered. */
  sourcePath?: string | null
  /** Matching inspiration note, or the inspiration library root. */
  inspirationHref?: string
}

export async function OriginCallout({
  locale,
  sourceProject,
  sourcePath,
  inspirationHref = '/inspiration',
}: OriginCalloutProps) {
  const project = typeof sourceProject === 'object' ? sourceProject : null
  if (!project && !sourcePath?.trim()) return null
  if (locale) setRequestLocale(locale)
  const t = await getTranslations('origin')
  const playable = project && demoAction(project) === 'ready'

  return (
    <aside
      aria-label={t('label')}
      className="mt-8 max-w-[65ch] border border-border-on-light bg-paper p-5"
    >
      <p className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-indigo-800">
        {t('label')}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        {project ? (
          <Link
            href={`/works/${project.slug}`}
            className="font-mono text-[0.8125rem] text-indigo-800 underline-offset-4 hover:underline"
          >
            {t('projectLink')}: {project.title}
          </Link>
        ) : null}
        {playable ? (
          <Link
            href={`/demo/${project.slug}`}
            className="border border-indigo-800 px-3 py-1.5 font-mono text-[0.75rem] text-indigo-800 hover:bg-indigo-800 hover:text-paper"
          >
            {t('demoLink')} →
          </Link>
        ) : null}
      </div>
      <p className="mt-3 font-mono text-[0.75rem] text-sumi-secondary">
        <Link href={inspirationHref} className="text-indigo-800 underline-offset-4 hover:underline">
          {t('inspirationLink')}
        </Link>
      </p>
    </aside>
  )
}
