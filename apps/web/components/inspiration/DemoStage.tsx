'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { resolveDemoTarget, type DemoFromContent } from '@/lib/inspiration'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import { DEMO_KEY_SET, getDemo } from './registry'

/**
 * The result stage on an article page: full-bleed dark surface inside the
 * light reading column, with the three controls from the page spec
 * (hint / replay / show code).
 *
 * Two execution modes coexist, chosen per block by the author:
 * - inline: a React demo from the registry, loaded client-side only
 * - iframe: a static page under /inspiration-demos/, sandboxed
 *
 * The iframe is `allow-scripts` WITHOUT `allow-same-origin` on purpose: the
 * demo can run but cannot reach the parent's DOM, cookies or storage.
 */
export function DemoStage({
  demo,
  caption,
  code,
}: {
  demo: DemoFromContent
  caption?: string | null
  code?: string | null
}) {
  const t = useTranslations('inspiration')
  const reduced = useReducedMotion()
  const [runKey, setRunKey] = useState(0)
  const [showCode, setShowCode] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const target = resolveDemoTarget(demo, DEMO_KEY_SET)
  const Demo = target.kind === 'inline' ? getDemo(target.key) : null

  return (
    <section
      aria-label={t('stageLabel')}
      data-motion="permeate"
      className="relative left-1/2 my-12 w-screen -translate-x-1/2 border-y border-sumi-600 bg-sumi-900 px-4 py-8 md:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500">
            {t('stageLabel')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunKey((key) => key + 1)}
              className="border border-sumi-600 px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-300 hover:border-indigo-300 hover:text-indigo-300"
            >
              {t('replay')}
            </button>
            {code ? (
              <button
                type="button"
                aria-expanded={showCode}
                onClick={() => setShowCode((value) => !value)}
                className="border border-sumi-600 px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-300 hover:border-indigo-300 hover:text-indigo-300"
              >
                {showCode ? t('hideCode') : t('showCode')}
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 overflow-hidden border border-sumi-600">
          {target.kind === 'inline' && Demo ? (
            reduced ? (
              <p className="bg-sumi-800 p-8 text-[0.875rem] text-ink-300">{t('reducedNotice')}</p>
            ) : (
              <Demo runKey={runKey} />
            )
          ) : target.kind === 'iframe' ? (
            <div className="relative">
              {!loaded ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 animate-spin border border-vermilion"
                  style={{ borderTopColor: 'transparent' }}
                />
              ) : null}
              <iframe
                key={runKey}
                src={target.src}
                title={caption ?? t('stageLabel')}
                loading="lazy"
                sandbox="allow-scripts"
                onLoad={() => setLoaded(true)}
                className="h-[420px] w-full bg-sumi-900"
              />
            </div>
          ) : (
            <p className="bg-sumi-800 p-8 text-[0.875rem] text-ink-300">{t('unavailable')}</p>
          )}
        </div>

        {caption ? (
          <p className="mt-4 max-w-[65ch] text-[0.875rem] leading-[1.8] text-ink-300">{caption}</p>
        ) : null}

        {showCode && code ? (
          <pre className="mt-4 overflow-x-auto border border-sumi-600 p-4 font-mono text-[0.8125rem] leading-relaxed text-ink-300">
            <code className="whitespace-pre">{code}</code>
          </pre>
        ) : null}
      </div>
    </section>
  )
}
