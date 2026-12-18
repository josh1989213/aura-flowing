/**
 * Vertical section label (縦書き) — MASTER.md 5.4(a).
 *
 * Desktop: vertical-rl at the left edge of a section. Mobile: horizontal above
 * the heading. The index is navigation information, so it takes the indigo
 * primary color while the rest of the label stays ink-500.
 */
type VerticalLabelProps = {
  /** Two-digit section number, e.g. "01". */
  index: string
  /** Label text, e.g. "Selected Works". */
  text: string
  className?: string
}

export function VerticalLabel({ index, text, className }: VerticalLabelProps) {
  return (
    <span
      className={[
        'vertical-label inline-flex items-center gap-2 font-mono text-[0.75rem]',
        'uppercase tracking-[0.28em] text-ink-500',
        'md:[writing-mode:vertical-rl] md:[text-orientation:mixed]',
        className ?? '',
      ].join(' ')}
    >
      <span className="index text-indigo-300">{index}</span>
      <span aria-hidden="true">/</span>
      <span>{text}</span>
    </span>
  )
}
