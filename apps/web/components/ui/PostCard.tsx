import { getTranslations } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { populated } from '@/lib/payload'
import type { Media, Post } from '@/payload-types'

import { ReadingTime } from './ReadingTime'

/**
 * Post card, used on /blog and in the home page's journal block.
 *
 * Cover, title, excerpt and date; reading time is derived from the body at
 * render time, never stored (decideLogs/08).
 */
export async function PostCard({ post, locale }: { post: Post; locale: Locale }) {
  const t = await getTranslations('blog')
  const cover = populated<Media>(post.cover)
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    new Date(post.publishedAt),
  )

  return (
    <article className="flex h-full flex-col p-6">
      {cover?.url ? (
        <Link
          href={`/blog/${post.slug}`}
          className="block aspect-[16/10] overflow-hidden border border-border-on-light"
          tabIndex={-1}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Payload media on R2, unoptimized on Workers */}
          <img src={cover.url} alt="" loading="lazy" className="h-full w-full object-cover" />
        </Link>
      ) : null}

      <div className="mt-4 flex items-center gap-3 font-mono text-[0.75rem] text-sumi-secondary">
        <time dateTime={post.publishedAt}>{date}</time>
        <span aria-hidden="true">·</span>
        <ReadingTime content={post.content} template={(m) => t('minRead', { minutes: m })} />
      </div>

      <h3 className="mt-2 font-serif text-[1.25rem] leading-snug text-sumi-text">
        <Link href={`/blog/${post.slug}`} className="hover:text-indigo-800">
          {post.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-[0.9375rem] leading-relaxed text-sumi-secondary">
        {post.excerpt}
      </p>
    </article>
  )
}
