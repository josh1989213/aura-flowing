/**
 * AF seal (朱印) — MASTER.md 5.4(b).
 *
 * Two letters stacked vertically (A above F), tilted 3deg because a real
 * stamp is never straight. The carved inner border is a pseudo-element so it
 * does not affect layout size. Vermilion is whitelisted for this component.
 */
type SealProps = {
  /** 44px in the navigation and About page, 52px for the article signature. */
  size?: 44 | 52
  className?: string
}

export function Seal({ size = 44, className }: SealProps) {
  return (
    <span
      role="img"
      aria-label="AURA FLOWING seal"
      className={[
        'seal relative inline-flex shrink-0 flex-col items-center justify-center',
        'bg-vermilion font-mono font-semibold leading-none text-sumi-900',
        'after:pointer-events-none after:absolute after:inset-[3px] after:border after:border-sumi-900',
        className ?? '',
      ].join(' ')}
      style={{
        width: size,
        height: size,
        fontSize: size === 52 ? '0.9375rem' : '0.8125rem',
        letterSpacing: '0.02em',
        transform: 'rotate(-3deg)',
      }}
    >
      <span aria-hidden="true">A</span>
      <span aria-hidden="true">F</span>
    </span>
  )
}
