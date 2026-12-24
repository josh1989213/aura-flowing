import { getLocale, getTranslations } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import type { Setting } from '@/payload-types'

import { ProcessLine } from './ProcessLine'

/**
 * Process: six steps from Settings.processSteps (home.md section 04).
 * The 1px vertical rule is drawn on scroll by ProcessLine (P4);
 * reduced motion shows the plain rule.
 *
 * The 起承轉合 phase marks are a zh-TW-only editorial layer over the
 * client-editable steps; numbering stays 01-06 in both locales.
 */
const PHASES = ['起', '起', '承', '承', '轉', '合'] as const

export async function ProcessSteps({ steps }: { steps: NonNullable<Setting['processSteps']> }) {
  const t = await getTranslations('home')
  const locale = await getLocale()

  if (steps.length === 0) {
    return <p className="mt-12 text-ink-500">{t('process')}</p>
  }

  return (
    <ol data-motion="current" className="relative mt-12 border-l border-sumi-600 pl-8 md:pl-12">
      <ProcessLine />
      {steps.map((step, i) => (
        <li key={step.id ?? i} className="relative pb-16 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute -left-8 top-2 h-px w-6 bg-indigo-300 md:-left-12 md:w-10"
          />
          <span
            aria-hidden="true"
            data-node
            className="absolute -left-[0.28rem] top-[0.3125rem] h-1 w-1 bg-indigo-300 md:-left-[0.4375rem]"
          />
          <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
            {String(i + 1).padStart(2, '0')}
          </span>
          {locale === 'zh-TW' && i < PHASES.length && PHASES[i] !== PHASES[i - 1] ? (
            <span className="ml-4 font-mono text-[0.75rem] tracking-[0.28em] text-ink-500">
              {PHASES[i]}
            </span>
          ) : null}
          <h3 className="mt-3 font-serif text-[length:var(--type-h3)] text-ink-100">{step.title}</h3>
          <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-300">
            {step.note}
          </p>
        </li>
      ))}
    </ol>
  )
}
