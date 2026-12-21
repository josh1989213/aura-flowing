import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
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

  return (
    <article className="group flex h-full flex-col border border-sumi-600" data-motion="permeate">
      <Link
        href={href}
        className="card-hover-sweep relative block aspect-[16/10] overflow-hidden border-b border-sumi-600 bg-sumi-800"
        aria-label={`${project.title} — ${t('viewDemo')}`}
      >
        {poster?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- Payload media is remote on R2 and unoptimized on Workers
          <img
            src={poster.url}
            alt={poster.alt}
            loading={priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-enter)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="h-full w-full bg-sumi-700" aria-hidden="true" />
        )}
        <span className="absolute bottom-4 right-4 bg-sumi-900/80 px-3 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-indigo-300">
          {t('viewDemo')} →
        </span>
      </Link>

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
