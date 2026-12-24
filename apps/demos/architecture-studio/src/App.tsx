import React, { useState } from 'react'
import './styles/tokens.css'
import TowerBackdrop from './scene/TowerBackdrop'
import GridExposure from './components/GridExposure'
import MaterialStack from './components/MaterialStack'
import AxonometricView from './components/AxonometricView'

const i18n = {
  en: {
    title: '佐藤清十郎建築設計事務所',
    subtitle: 'Concrete Brutalism — Structure as Beauty',
    hero: 'We design spaces that speak through structure.',
    works: 'Selected Works',
    process: 'Process',
    materials: 'Materials',
    contact: 'Contact',
    backToSite: '← Back to AURA FLOWING',
  },
  'zh-TW': {
    title: '佐藤清十郎建築設計事務所',
    subtitle: '混凝土粗野主義 — 結構即美',
    hero: '我們設計以結構說話的空間。',
    works: '精選作品',
    process: '施工流程',
    materials: '材料庫',
    contact: '聯絡我們',
    backToSite: '← 返回 AURA FLOWING',
  },
  ja: {
    title: '佐藤清十郎建築設計事務所（さとうせいじゅうろうけんちくせっけいじむしょ）',
    subtitle: 'コンクリート・ブルータリズム — 構造が美',
    hero: '構造で語る空間を設計する。',
    works: '選定作品',
    process: '施工プロセス',
    materials: 'マテリアル',
    contact: 'お問い合わせ',
    backToSite: '← AURA FLOWING に戻る',
  },
}

const getLang = () => {
  const params = new URLSearchParams(window.location.search)
  return (params.get('lang') as 'en' | 'zh-TW' | 'ja') || 'en'
}

const App: React.FC = () => {
  const [lang, setLang] = useState<'en' | 'zh-TW' | 'ja'>(getLang())
  const t = i18n[lang]

  const handleLangChange = (newLang: 'en' | 'zh-TW' | 'ja') => {
    setLang(newLang)
    const url = new URL(window.location.href)
    url.searchParams.set('lang', newLang)
    window.history.replaceState({}, '', url.toString())
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <TowerBackdrop />
      {/* Back to Site Button */}
      <button
        onClick={() => window.open('https://aura-flowing.com', '_blank')}
        style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          zIndex: 9999,
          background: 'var(--concrete-900)',
          color: 'var(--concrete-100)',
          border: '1px solid var(--concrete-800)',
          padding: '0.75rem 1.5rem',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          cursor: 'pointer',
          transition: 'all 200ms ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--concrete-800)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'var(--concrete-900)'
        }}
      >
        {t.backToSite}
      </button>

      {/* Language Switcher */}
      <div style={{ position: 'fixed', top: '2rem', right: '2rem', zIndex: 9999, display: 'flex', gap: '0.5rem' }}>
        {(['en', 'zh-TW', 'ja'] as const).map((l) => (
          <button
            key={l}
            onClick={() => handleLangChange(l)}
            style={{
              background: lang === l ? 'var(--concrete-800)' : 'transparent',
              color: 'var(--concrete-100)',
              border: '1px solid var(--concrete-800)',
              padding: '0.25rem 0.75rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.625rem',
              cursor: 'pointer',
            }}
          >
            {l.toUpperCase()}
          </button>
        ))}
      </div>

      <GridExposure>
        <MaterialStack>
          {/* Hero */}
          <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '4rem', position: 'relative', background: 'linear-gradient(90deg, rgba(44,44,44,0.85) 0%, rgba(44,44,44,0.4) 60%, transparent 100%)' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem, 8vw, 6rem)', fontWeight: 700, lineHeight: 1.1, marginBottom: '1rem' }}>
              {t.title}
            </h1>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '1.25rem', color: 'var(--concrete-300)', marginBottom: '2rem' }}>
              {t.subtitle}
            </p>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '1rem', color: 'var(--concrete-400)', maxWidth: '600px' }}>
              {t.hero}
            </p>
          </section>

          {/* Works */}
          <section style={{ padding: '4rem', borderTop: '2px solid var(--concrete-800)', background: 'rgba(44,44,44,0.55)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '2rem' }}>{t.works}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
              {[1, 2, 3].map((i) => (
                <AxonometricView key={i}>
                  <div style={{ border: '1px solid var(--concrete-800)', padding: '2rem', background: 'rgba(44,44,44,0.4)' }}>
                    <div style={{ height: '200px', background: 'var(--concrete-800)', marginBottom: '1rem' }} />
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '0.5rem' }}>Project {i}</h3>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--concrete-400)' }}>Structural design concept</p>
                  </div>
                </AxonometricView>
              ))}
            </div>
          </section>

          {/* Process / Construction Timeline */}
          <section style={{ padding: '4rem', borderTop: '2px solid var(--concrete-800)', background: 'rgba(44,44,44,0.55)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '2rem' }}>{t.process}</h2>
            <div style={{ position: 'relative', display: 'flex', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {/* SVG Timeline */}
              <svg
                style={{ position: 'absolute', top: '50%', left: '10%', right: '10%', height: '2px', transform: 'translateY(-50%)' }}
                viewBox="0 0 1000 2"
                preserveAspectRatio="none"
              >
                <line
                  x1="0"
                  y1="1"
                  x2="1000"
                  y2="1"
                  stroke="var(--concrete-800)"
                  strokeWidth="2"
                  strokeDasharray="1000"
                  strokeDashoffset="0"
                  style={{
                    animation: 'drawLine 2s ease-out forwards',
                  }}
                />
              </svg>
              {['Survey', 'Design', 'Build', 'Deliver'].map((step, i) => (
                <div
                  key={i}
                  style={{
                    flex: '1 1 200px',
                    border: '1px solid var(--concrete-800)',
                    padding: '2rem',
                    textAlign: 'center',
                    position: 'relative',
                    zIndex: 2,
                    background: 'rgba(44,44,44,0.4)',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', color: 'var(--marker-orange)', marginBottom: '1rem' }}>0{i + 1}</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>{step}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Materials */}
          <section style={{ padding: '4rem', borderTop: '2px solid var(--concrete-800)', background: 'rgba(44,44,44,0.55)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '2rem' }}>{t.materials}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              {['Concrete', 'Wood', 'Glass', 'Steel'].map((mat, i) => (
                <div key={i} style={{ border: '1px solid var(--concrete-800)', padding: '1.5rem', textAlign: 'center' }}>
                  <div style={{ height: '80px', background: 'var(--concrete-800)', marginBottom: '1rem' }} />
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{mat}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Contact */}
          <section style={{ padding: '4rem', borderTop: '2px solid var(--concrete-800)', background: 'rgba(44,44,44,0.55)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '2rem' }}>{t.contact}</h2>
            <form style={{ maxWidth: '600px' }}>
              <input type="text" placeholder="Name" style={{ width: '100%', padding: '1rem', marginBottom: '1rem', border: '1px solid var(--concrete-800)', background: 'rgba(44,44,44,0.5)', color: 'var(--concrete-100)', fontFamily: 'var(--font-body)' }} />
              <input type="email" placeholder="Email" style={{ width: '100%', padding: '1rem', marginBottom: '1rem', border: '1px solid var(--concrete-800)', background: 'rgba(44,44,44,0.5)', color: 'var(--concrete-100)', fontFamily: 'var(--font-body)' }} />
              <textarea placeholder="Message" rows={4} style={{ width: '100%', padding: '1rem', marginBottom: '1rem', border: '1px solid var(--concrete-800)', background: 'rgba(44,44,44,0.5)', color: 'var(--concrete-100)', fontFamily: 'var(--font-body)' }} />
              <button type="submit" style={{ background: 'var(--marker-orange)', color: 'var(--concrete-100)', border: 'none', padding: '1rem 2rem', fontFamily: 'var(--font-mono)', fontSize: '0.875rem', letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer' }}>
                Send
              </button>
            </form>
          </section>
        </MaterialStack>
      </GridExposure>
    </div>
  )
}

export default App