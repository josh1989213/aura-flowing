import type { ReactNode } from 'react'

/**
 * Shared layout for the legal pages (/terms, /privacy).
 *
 * Same light reading surface as the blog: --paper, sumi text, 1px rules
 * between clauses instead of cards. The measure is 40em rather than 65ch
 * because the Chinese locale caps a line at about 40 characters
 * (MASTER.md 3.1); 40em is comfortable for English too.
 *
 * The pages own their translations and pass section bodies as ReactNode so
 * rich text (email / WhatsApp links) stays in the page, where next-intl's
 * `t.rich` can resolve it.
 */
export type LegalSection = {
  key: string
  title: string
  body: ReactNode
}

export function LegalDocument({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
}) {
  return (
    <section data-surface="light" className="px-4 pb-32 pt-16 md:px-12 md:pt-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="max-w-[40em]">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.28em] text-indigo-800">
            {eyebrow}
          </p>
          <h1 className="mt-6 font-serif text-[clamp(2rem,3vw,3rem)] leading-[1.15] text-sumi-text">
            {title}
          </h1>
          <p className="mt-4 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-sumi-secondary">
            {updated}
          </p>
          <p className="mt-8 text-[1rem] leading-[1.85] text-sumi-text">{intro}</p>

          <div className="mt-12 border-t border-border-on-light">
            {sections.map((section) => (
              <article
                key={section.key}
                id={section.key}
                className="border-b border-border-on-light py-8"
              >
                <h2 className="font-serif text-[1.25rem] leading-snug text-sumi-text">
                  {section.title}
                </h2>
                <div className="mt-3 text-[1rem] leading-[1.85] text-sumi-secondary">
                  {section.body}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
