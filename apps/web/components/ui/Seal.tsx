import { useId } from 'react'

/**
 * AF seal (朱印) — MASTER.md 5.4(b).
 *
 * An inline SVG rather than styled text: the edges are displaced by
 * feTurbulence so the stamp looks carved, not printed. The letters are
 * serif AF on one line, tilted 3deg because a real stamp is never straight.
 * Vermilion is whitelisted for this component.
 *
 * The filter id must be unique per instance (navigation, about, article
 * signature and the home CTA can share a page), so it comes from useId.
 */
type SealProps = {
  /** 44px in the navigation and About page, 52px for the article signature. */
  size?: 44 | 52
  className?: string
}

export function Seal({ size = 44, className }: SealProps) {
  const filterId = `seal-edge-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg
      role="img"
      aria-label="AURA FLOWING seal"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={['seal inline-block shrink-0', className ?? ''].join(' ')}
      style={{ transform: 'rotate(-3deg)' }}
    >
      <defs>
        <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="7" result="noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="2.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`}>
        <rect width="100" height="100" className="fill-vermilion" opacity="0.94" />
        <rect
          x="6"
          y="6"
          width="88"
          height="88"
          fill="none"
          className="stroke-washi"
          strokeWidth="2.5"
          opacity="0.85"
        />
        <text
          x="50"
          y="62"
          textAnchor="middle"
          className="fill-washi"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="40"
          fontWeight="700"
          letterSpacing="1"
        >
          AF
        </text>
      </g>
    </svg>
  )
}
