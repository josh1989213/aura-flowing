import { getTranslations } from 'next-intl/server'

import { PrincipleCardStack, type PrincipleCard } from './PrincipleCardStack'

/**
 * Design principle: the five words behind the site (home.md section 02).
 *
 * The section heading, the lead and the five cards live here; the stack
 * behaviour (desktop pin + flip, small-screen swipe, reduced-motion list) is
 * the client component. Copy still comes from the message files, so this
 * stays a server component.
 */
const WORDS = ['ink', 'indigo', 'flow', 'space', 'seep'] as const

export async function DesignPrinciple() {
  const t = await getTranslations('home')

  const cards: PrincipleCard[] = WORDS.map((key, i) => ({
    index: String(i + 1).padStart(2, '0'),
    word: t(`principleWords.${key}.word`),
    quality: t(`principleWords.${key}.quality`),
    detail: t(`principleWords.${key}.detail`),
  }))

  return (
    <PrincipleCardStack cards={cards}>
      <h2 className="flex items-baseline gap-4 font-serif text-[length:var(--type-h2)] leading-[1.15] text-ink-100">
        <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
          01 /
        </span>
        {t('principle')}
      </h2>
      <p className="mt-8 max-w-[52ch] text-[1.125rem] leading-relaxed text-ink-300">
        {t('principleLead')}
      </p>
    </PrincipleCardStack>
  )
}
