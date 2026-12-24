// no extra imports

export default function TowerStatic() {
  return (
    <div className="tower-static" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
      <div className="tower-static-sky" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, var(--sky-noon-zenith), var(--sky-noon-horizon))' }} />
      <svg className="tower-static-silhouette" viewBox="0 0 200 400" preserveAspectRatio="xMaxYMax meet" style={{ position: 'absolute', bottom: 0, right: 0, width: '40%', height: '80%' }}>
        <rect x="120" y="40" width="60" height="360" fill="rgba(26,31,40,0.9)" />
        {Array.from({ length: 28 }).map((_, i) => (
          <rect key={i} x="110" y={40 + i * 12.8} width="80" height="3" fill="rgba(42,51,64,0.9)" />
        ))}
      </svg>
    </div>
  )
}
