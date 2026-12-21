import { getTranslations } from 'next-intl/server'

import { PrincipleFocus } from './PrincipleFocus'

/**
 * Design principle: the five words behind the site (home.md section 02).
 *
 * A ruled list, not cards: each row is the character, what it means
 * visually, and what a client gets from it. Static copy from the message
 * files; server rendered, with only the client motion wrapper hydrated.
 */
const WORDS = ['ink', 'indigo', 'flow', 'space', 'seep'] as const

export async function DesignPrinciple() {
  const t = await getTranslations('home')

  return (
    <div className="mt-12">
      <p className="max-w-[52ch] text-[1.125rem] leading-relaxed text-ink-300">
        {t('principleLead')}
      </p>
      <ul className="mt-12 divide-y divide-sumi-600 border-y border-sumi-600">
        {WORDS.map((key, i) => (
          <li
            key={key}
            className="grid grid-cols-1 gap-4 py-6 md:grid-cols-12 md:items-baseline md:gap-8"
          >
            <PrincipleFocus>
              <span className="font-mono text-[0.75rem] text-indigo-300">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="font-serif text-[2rem] leading-none text-ink-100">
                {t(`principleWords.${key}.word`)}
              </h3>
            </PrincipleFocus>
            <p className="text-[0.9375rem] leading-relaxed text-ink-300 md:col-span-4">
              {t(`principleWords.${key}.quality`)}
            </p>
            <p className="text-[0.9375rem] leading-relaxed text-ink-100 md:col-span-5">
              {t(`principleWords.${key}.detail`)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
