import { getTranslations } from 'next-intl/server'

import type { Setting } from '@/payload-types'

import { ProcessLine } from './ProcessLine'

/**
 * Process: four steps from Settings.processSteps (home.md section 04).
 * The 1px vertical rule is drawn on scroll by ProcessLine (P4);
 * reduced motion shows the plain rule.
 */
export async function ProcessSteps({ steps }: { steps: NonNullable<Setting['processSteps']> }) {
  const t = await getTranslations('home')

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
          <span className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-300">
            {String(i + 1).padStart(2, '0')}
          </span>
          <h3 className="mt-3 font-serif text-[length:var(--type-h3)] text-ink-100">{step.title}</h3>
          <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-300">
            {step.note}
          </p>
        </li>
      ))}
    </ol>
  )
}
