import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/jsonld'
import { alternates } from '@/lib/seo'

import { JsonLd } from '@/components/seo/JsonLd'
import { FaqAccordion, type FaqItem } from '@/components/faq/FaqAccordion'
import { FaqProcessLine } from '@/components/faq/FaqProcessLine'

type FaqLink = { label: string; href: string }
type FaqMessage = {
  title: string
  eyebrow: string
  lead: string
  tldrLabel: string
  tldr: string
  groupLabel: string
  answerLabel: string
  processTitle: string
  processSteps: { id: string; title: string; body: string }[]
  order: string[]
  groups: Record<string, { label: string; items: { q: string; a: string }[] }>
  notSuitableTitle: string
  notSuitable: string[]
  ctaTitle: string
  ctaBody: string
  ctaButton: string
  relatedTitle: string
  links: Record<string, FaqLink>
}

const LINK_TAG = /<([a-zA-Z0-9]+)>([^<]*)<\/\1>/g

/** Plain answer text for FAQPage JSON-LD, identical to the visible text. */
export function faqPlainText(text: string): string {
  return text.replace(LINK_TAG, (_match, _key: string, label: string) => label)
}

/** Turn inline link tokens into locale-aware next-intl links. */
export function faqAnswerNode(text: string, links: Record<string, FaqLink>) {
  const parts: React.ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(LINK_TAG)) {
    const index = match.index ?? 0
    if (index > last) parts.push(faqPlainText(text.slice(last, index)))
    const link = links[match[1]]
    parts.push(
      link ? (
        <Link
          key={`${match[1]}-${index}`}
          href={link.href}
          className="text-indigo-800 underline underline-offset-4 hover:no-underline"
        >
          {match[2]}
        </Link>
      ) : (
        match[2]
      ),
    )
    last = index + match[0].length
  }
  if (last < text.length) parts.push(faqPlainText(text.slice(last)))
  return parts
}

/** Shared FAQ pairs for visible answers and FAQPage JSON-LD. */
export function faqPairs(faq: FaqMessage): { question: string; answer: string }[] {
  return faq.order.flatMap((group) =>
    faq.groups[group].items.map((item) => ({
      question: item.q,
      answer: faqPlainText(item.a),
    })),
  )
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'faq' })
  return {
    title: `${t('title')} | AURA FLOWING`,
    description: t('lead'),
    alternates: alternates(locale as Locale, '/faq'),
  }
}

/**
 * Static AEO FAQ page (design-system/pages/faq.md, 049-seo.mdc section 5.1).
 *
 * No route-level loading.tsx: the full 29 Q&As are emitted in the initial
 * HTML so crawlers and AI answer engines read the answers without waiting for
 * a Suspense boundary or a client interaction. FAQPage JSON-LD is built from
 * the very same plain text rendered on screen.
 */
export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const messages = (await import(`@/messages/${locale}.json`)).default as { faq: FaqMessage }
  const faq = messages.faq
  const pairs = faqPairs(faq)

  return (
    <section data-surface="light" className="px-4 pb-24 pt-12 md:px-12 md:pt-20">
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: 'Home', path: '/' },
          { name: faq.title, path: '/faq' },
        ])}
      />

      <div className="mx-auto max-w-[1440px]">
        <div className="max-w-[40em]">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
            {faq.eyebrow}
          </p>
          <h1 className="mt-6 font-serif text-[clamp(2rem,3vw,3rem)] leading-[1.15] text-sumi-text">
            {faq.title}
          </h1>
          <p className="mt-4 text-[1.125rem] leading-[1.85] text-sumi-secondary">
            {faq.lead}
          </p>

          <div className="mt-10 border-l border-indigo-800 pl-6">
            <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-800">
              {faq.tldrLabel}
            </p>
            <p className="mt-3 text-[1rem] leading-[1.85] text-sumi-text">
              {faqAnswerNode(faq.tldr, faq.links)}
            </p>
          </div>
        </div>

        {/* ① "current": 1px blue rule drawn beside the quotation path, no pin. */}
        <div className="mt-24 max-w-[40em]">
          <h2 className="font-serif text-[1.5rem] leading-snug text-sumi-text">
            {faq.processTitle}
          </h2>
          <ol data-motion="current" className="relative mt-8 border-l border-border-on-light pl-8">
            <FaqProcessLine />
            {faq.processSteps.map((step) => (
              <li key={step.id} className="relative pb-8 last:pb-0">
                <span
                  data-node
                  aria-hidden="true"
                  className="absolute -left-[35px] top-2 h-1.5 w-1.5 bg-indigo-800"
                />
                <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-800">
                  {step.id}
                </p>
                <h3 className="mt-2 font-serif text-[1.125rem] text-sumi-text">{step.title}</h3>
                <p className="mt-2 text-[1rem] leading-[1.85] text-sumi-secondary">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

        <nav aria-label={faq.groupLabel} className="mt-24 max-w-[40em]">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
            {faq.groupLabel}
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {faq.order.map((group, index) => (
              <li key={group}>
                <a
                  href={`#group-${group}`}
                  className="font-mono text-[0.8125rem] uppercase tracking-[0.12em] text-sumi-secondary hover:text-indigo-800"
                >
                  {String(index + 1).padStart(2, '0')} / {faq.groups[group].label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* ② "permeate": answer reveal, full SSR text already in the HTML. */}
        <div className="mt-12 max-w-[40em]">
          {faq.order.map((group, groupIndex) => {
            const section = faq.groups[group]
            const items: FaqItem[] = section.items.map((item) => ({
              question: item.q,
              plainAnswer: faqPlainText(item.a),
              answer: faqAnswerNode(item.a, faq.links),
            }))
            return (
              <FaqAccordion
                key={group}
                id={`group-${group}`}
                label={`${String(groupIndex + 1).padStart(2, '0')} / ${section.label}`}
                items={items}
                answerLabel={faq.answerLabel}
              />
            )
          })}
        </div>

        <JsonLd data={faqJsonLd(pairs)} />

        <div className="mt-20 max-w-[40em] border-t border-border-on-light pt-10">
          <h2 className="font-serif text-[1.5rem] text-sumi-text">{faq.notSuitableTitle}</h2>
          <ul className="mt-6 border-t border-border-on-light">
            {faq.notSuitable.map((item) => (
              <li
                key={item}
                className="border-b border-border-on-light py-4 text-[1rem] leading-[1.85] text-sumi-secondary"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-20 max-w-[40em] border-t border-border-on-light pt-10">
          <h2 className="font-serif text-[1.5rem] text-sumi-text">{faq.ctaTitle}</h2>
          <p className="mt-4 text-[1rem] leading-[1.85] text-sumi-secondary">{faq.ctaBody}</p>
          <Link
            href="/#cta"
            className="mt-6 inline-block border border-indigo-800 px-6 py-3 font-mono text-[0.8125rem] uppercase tracking-[0.16em] text-indigo-800 hover:bg-indigo-800 hover:text-paper"
          >
            {faq.ctaButton} →
          </Link>
        </div>

        <div className="mt-16 max-w-[40em] border-t border-border-on-light pt-6">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-indigo-800">
            {faq.relatedTitle}
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[0.8125rem]">
            <li><Link href="/#maker" className="text-sumi-secondary hover:text-indigo-800">About / The Maker</Link></li>
            <li><Link href="/works" className="text-sumi-secondary hover:text-indigo-800">Works</Link></li>
            <li><Link href="/blog" className="text-sumi-secondary hover:text-indigo-800">Blog</Link></li>
            <li><Link href="/terms" className="text-sumi-secondary hover:text-indigo-800">Terms</Link></li>
          </ul>
        </div>
      </div>
    </section>
  )
}
