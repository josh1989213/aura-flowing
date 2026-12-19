import type { ReactNode } from 'react'

/** Mono uppercase technical label (MASTER.md 4.1: mono / 12px / tracking). */
export function Tag({ children, as = 'span' }: { children: ReactNode; as?: 'span' | 'li' }) {
  const TagName = as
  return (
    <TagName className="motion-permeate font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-500 transition-colors hover:text-indigo-300">
      {children}
    </TagName>
  )
}
