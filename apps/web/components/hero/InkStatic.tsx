/**
 * Static ink-wash fallback (MASTER 6.3): shown when three.js is not loaded,
 * i.e. under prefers-reduced-motion or on small screens. Pure SVG, no JS.
 */
export function InkStatic() {
  return (
    <div className="flex h-full min-h-[320px] items-center justify-center">
      <svg viewBox="0 0 400 400" className="h-auto w-full max-w-[420px]" role="presentation">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle
            key={i}
            cx="200"
            cy="200"
            r={40 + i * 34}
            fill="none"
            stroke="var(--indigo-300)"
            strokeWidth={i === 0 ? 1.5 : 0.75}
            opacity={0.55 - i * 0.1}
          />
        ))}
        <circle cx="200" cy="200" r="3" fill="var(--indigo-200)" opacity="0.9" />
      </svg>
    </div>
  )
}
