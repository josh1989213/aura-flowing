import React from 'react'

interface ComingSoonCardProps {
  title: string
  poster?: string
  locale?: 'en' | 'zh-TW'
}

export const ComingSoonCard: React.FC<ComingSoonCardProps> = ({ title, poster, locale = 'en' }) => {
  const labels = {
    en: 'Coming Soon',
    'zh-TW': '即將推出',
  }

  return (
    <div
      style={{
        position: 'relative',
        border: '1px solid var(--border-on-dark, #262626)',
        background: 'var(--sumi-800, #141414)',
        overflow: 'hidden',
      }}
    >
      {/* Poster Image */}
      {poster && (
        <div style={{ aspectRatio: '16/10', background: 'var(--sumi-700, #1E1E1E)', overflow: 'hidden' }}>
          <img
            src={poster}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }}
          />
        </div>
      )}

      {/* Coming Soon Overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(10, 10, 10, 0.7)',
          backdropFilter: 'blur(2px)',
        }}
      >
        {/* AF Seal (本站風格) */}
        <div style={{ marginBottom: '1rem' }}>
          <svg
            viewBox="0 0 100 100"
            style={{ width: '44px', height: '44px', transform: 'rotate(-3deg)' }}
            role="img"
            aria-label="AF"
          >
            <rect width="100" height="100" fill="var(--vermilion, #FF3D00)" opacity="0.94" />
            <rect x="6" y="6" width="88" height="88" stroke="var(--washi, #F5F2EC)" strokeWidth="2.5" fill="none" />
            <text
              x="50"
              y="62"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize="40"
              fill="var(--washi, #F5F2EC)"
              textAnchor="middle"
            >
              AF
            </text>
          </svg>
        </div>

        {/* Coming Soon Label */}
        <span
          style={{
            fontFamily: 'var(--font-mono, JetBrains Mono, monospace)',
            fontSize: '0.75rem',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: 'var(--ink-500, #8A8A8A)',
          }}
        >
          {labels[locale]}
        </span>
      </div>

      {/* Title */}
      <div style={{ padding: '1.5rem' }}>
        <h3 style={{ fontFamily: 'var(--font-display, Noto Serif JP, serif)', fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>
          {title}
        </h3>
        <p style={{ fontFamily: 'var(--font-body, Noto Sans JP, sans-serif)', fontSize: '0.875rem', color: 'var(--ink-300, #B4B4B4)' }}>
          {locale === 'en' ? 'Project in progress' : '專案進行中'}
        </p>
      </div>
    </div>
  )
}

export default ComingSoonCard