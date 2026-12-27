import { useCallback, useEffect, useRef, useState } from 'react'
import { skyAt, type SkyWeights } from './sun'
import TowerScene from './TowerScene'
import TowerStatic from './TowerStatic'

export default function TowerBackdrop() {
  const host = useRef<HTMLDivElement>(null)
  const [useScene, setUseScene] = useState(false)
  const [weights, setWeights] = useState<SkyWeights>(() => skyAt(0))

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setUseScene(!reduced)
  }, [])

  const handleSkyWeights = useCallback((next: SkyWeights) => {
    const el = host.current
    if (el) {
      el.style.setProperty('--sky-dawn', String(next.dawn))
      el.style.setProperty('--sky-noon', String(next.noon))
      el.style.setProperty('--sky-dusk', String(next.dusk))
    }
    setWeights(next)
  }, [])

  return (
    <div
      ref={host}
      className="tower-backdrop"
      style={{
        width: '100%',
        height: '100%',
        '--sky-dawn': String(weights.dawn),
        '--sky-noon': String(weights.noon),
        '--sky-dusk': String(weights.dusk),
      } as React.CSSProperties}
    >
      {useScene ? <TowerScene onSkyWeights={handleSkyWeights} /> : <TowerStatic />}
    </div>
  )
}
