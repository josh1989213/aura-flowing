import type { MobileTab } from '../domain/types'

type Props = {
  active: MobileTab
  onChange: (tab: MobileTab) => void
}

const TABS: { id: MobileTab; label: string }[] = [
  { id: 'canvas', label: 'Canvas' },
  { id: 'inspect', label: 'Inspect' },
  { id: 'logs', label: 'Logs' },
]

export function MobileTabs({ active, onChange }: Props) {
  return (
    <nav className="mobile-tabs" aria-label="Workspace views">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={active === tab.id ? 'active' : ''}
          aria-current={active === tab.id ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
