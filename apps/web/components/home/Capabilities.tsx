'use client'

import { useTranslations } from 'next-intl'

import { MagneticList } from './MagneticList'

/**
 * Capabilities: a ruled label list, not cards (home.md section 03).
 * Names are serif 24px; hovering inverts to indigo-800 with ink-100 text.
 * The list itself is static copy from the message files; P4 adds the
 * magnetic pull (desktop, non-reduced-motion only).
 */
const ITEMS = [
  { key: 'motion', tools: 'GSAP · ScrollTrigger · SplitText' },
  { key: 'webgl', tools: 'three.js · WebGL · shaders' },
  { key: 'frontend', tools: 'React · Next.js · TypeScript' },
  { key: 'performance', tools: 'Core Web Vitals · profiling' },
  { key: 'budget', tools: '60fps · Core Web Vitals' },
] as const

export function Capabilities() {
  const t = useTranslations('capabilities')

  return (
    <MagneticList className="mt-12 divide-y divide-sumi-600 border-y border-sumi-600">
      {ITEMS.map((item, i) => (
        <li key={item.key} data-magnetic>
          <div className="group flex flex-col gap-2 py-6 transition-colors duration-200 ease-[var(--ease-enter)] hover:bg-indigo-800 md:flex-row md:items-baseline md:justify-between md:px-4">
            <h3 className="flex items-baseline gap-4 font-serif text-[1.5rem] leading-tight text-ink-100 group-hover:text-ink-100">
              <span className="font-mono text-[0.75rem] text-indigo-300 group-hover:text-indigo-200">
                {String(i + 1).padStart(2, '0')}
              </span>
              {t(`${item.key}.name`)}
            </h3>
            <p className="text-[0.9375rem] text-ink-300 group-hover:text-ink-100 md:text-right">
              {t(`${item.key}.note`)}
              <span className="ml-4 hidden font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500 group-hover:text-ink-300 md:inline">
                {item.tools}
              </span>
            </p>
          </div>
        </li>
      ))}
    </MagneticList>
  )
}
