import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
import { demoAction } from '@/lib/demo'
import { populated } from '@/lib/payload'
import type { Media, Project, Tag as TagDoc } from '@/payload-types'

import { Tag } from './Tag'
import { ProjectCardDetails } from './ProjectCardDetails'

/**
 * Project card (design-system/pages/works.md).
 *
 * The hero is a poster image; the video with hover scrub is a P4 motion
 * concern and is intentionally not rendered yet. The whole card is a link
 * whose target depends on demoKind:
 *   embedded -> /demo/[slug]   (the wrapper page)
 *   site     -> /             (this portfolio itself)
 *
 * Accessible name comes from the title link; the image is decorative
 * because the text below it already carries the information.
 */
function media(doc: Media | number | null | undefined): Media | null {
  return populated(doc)
}

import { ProjectCardMedia } from './ProjectCardMedia'

export async function ProjectCard({
  project,
  priority = false,
}: {
  project: Project
  priority?: boolean
}) {
  const t = await getTranslations('works')
  const poster = media(project.cardPoster) ?? media(project.thumbnail)
  const tags = (project.techTags ?? [])
    .map((tag) => (typeof tag === 'object' ? tag : null))
    .filter((tag): tag is TagDoc => tag !== null)

  const href = project.demoKind === 'site' ? '/' : `/demo/${project.slug}`
  const action = demoAction(project)
  const demoLabel =
    action === 'site' ? t('viewSite') : action === 'ready' ? t('viewDemo') : t('comingSoon')
  // No cardVideo -> no <video> (UX-025): the poster alone stands in. Never
  // derive a URL from the slug — slugs are localized, and most projects have
  // no preview file, so a guessed path only produces 404s.
  const videoUrl = media(project.cardVideo)?.url ?? null

  return (
    <article className="group flex h-full flex-col border border-sumi-600" data-motion="permeate">
      <div className="card-hover-sweep relative block aspect-[16/10] overflow-hidden border-b border-sumi-600 bg-sumi-800">
        {poster?.url ? (
          <ProjectCardMedia
            posterUrl={poster.url}
            posterAlt={poster.alt ?? project.title}
            videoUrl={videoUrl}
            priority={priority}
          />
        ) : (
          <div className="h-full w-full bg-sumi-700" aria-hidden="true" />
        )}
        <Link
          href={href}
          className="absolute bottom-4 right-4 bg-sumi-900/80 px-3 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-indigo-300 transition-colors hover:bg-sumi-900"
          aria-label={`${project.title} — ${demoLabel}`}
        >
          {demoLabel} →
        </Link>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <Tag>{t(`industry.${project.industry}`)}</Tag>
        <h3 className="mt-3 font-serif text-[1.25rem] leading-snug text-ink-100">
          <Link href={href} className="hover:text-indigo-300">
            {project.title}
          </Link>
        </h3>
        <ProjectCardDetails
          designConcept={project.designConcept}
          motionNotes={(project.interactionNotes ?? []).map((note) => ({
            action: note.action,
            result: note.result,
          }))}
          labels={{
            expand: t('expand'),
            collapse: t('collapse'),
            design: t('designNote'),
            motion: t('motionNote'),
          }}
        />
        {tags.length > 0 ? (
          <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
            {tags.map((tag) => (
              <li key={tag.id}>
                <Tag>{tag.title}</Tag>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  )
}
