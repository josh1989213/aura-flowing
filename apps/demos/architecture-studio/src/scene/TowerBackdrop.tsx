import { useEffect, useState } from 'react'
import TowerScene from './TowerScene'
import TowerStatic from './TowerStatic'

export default function TowerBackdrop() {
  const [useScene, setUseScene] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const wide = window.matchMedia('(min-width: 768px)').matches
    setUseScene(!reduced && wide)
  }, [])

  return (
    <div className="tower-backdrop" style={{ width: '100%', height: '100%' }}>
      {useScene ? <TowerScene /> : <TowerStatic />}
    </div>
  )
}
