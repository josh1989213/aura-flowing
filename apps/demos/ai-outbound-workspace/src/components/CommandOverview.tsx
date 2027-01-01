import { ChevronDown } from 'lucide-react'

export function CommandOverview({
  flowCount,
  pendingCount,
  blockedCount,
  compact = false,
  expanded = false,
  onToggleExpanded,
  onJump,
}: {
  flowCount: number
  pendingCount: number
  blockedCount: number
  compact?: boolean
  expanded?: boolean
  onToggleExpanded?: () => void
  onJump: (target: 'score' | 'approval' | 'suppression') => void
}) {
  const stats = [
    { label: 'QUALIFIED FLOW', short: 'FLOW', value: flowCount, hint: 'jump to signal scoring →', target: 'score' as const },
    { label: 'PENDING APPROVAL', short: 'GATE', value: pendingCount, hint: 'jump to human gate →', target: 'approval' as const },
    { label: 'RISK / COMPLIANCE HOLD', short: 'HOLD', value: blockedCount, hint: 'jump to suppression →', target: 'suppression' as const },
  ]

  if (compact) {
    return (
      <div className={`command-overview compact${expanded ? ' expanded' : ''}`} aria-label="Command overview">
        <button
          type="button"
          className="stats-chip-toggle"
          aria-expanded={expanded}
          aria-controls="mobile-stats-details"
          onClick={onToggleExpanded}
        >
          {stats.map((s) => (
            <span className="stats-chip-item" key={s.short}>
              <span className="stats-chip-label">{s.short}</span>
              <strong className="stats-chip-value">{s.value}</strong>
            </span>
          ))}
          <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
        </button>
        {expanded && (
          <div className="stats-chip-details" id="mobile-stats-details">
            {stats.map((s) => (
              <button
                type="button"
                className="command-stat compact-row"
                key={s.short}
                onClick={() => onJump(s.target)}
              >
                <span className="label">{s.label}</span>
                <strong className="value">{s.value}</strong>
                <span className="hint">{s.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="command-overview" aria-label="Command overview">
      <button type="button" className="command-stat" onClick={() => onJump('score')}>
        <div className="label">QUALIFIED FLOW</div>
        <div className="value">{flowCount}</div>
        <div className="hint">jump to signal scoring →</div>
      </button>
      <button type="button" className="command-stat" onClick={() => onJump('approval')}>
        <div className="label">PENDING APPROVAL</div>
        <div className="value">{pendingCount}</div>
        <div className="hint">jump to human gate →</div>
      </button>
      <button type="button" className="command-stat" onClick={() => onJump('suppression')}>
        <div className="label">RISK / COMPLIANCE HOLD</div>
        <div className="value">{blockedCount}</div>
        <div className="hint">jump to suppression →</div>
      </button>
    </div>
  )
}
