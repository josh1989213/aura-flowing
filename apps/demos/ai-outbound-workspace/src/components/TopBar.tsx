import { BarChart3, LayoutGrid } from 'lucide-react'

export type WorkspaceView = 'command' | 'reports'

export function TopBar({
  onRun,
  running,
  runId,
  gateOpen,
  onApprovalPending,
  view,
  onViewChange,
}: {
  onRun: () => void
  running: boolean
  runId: string
  gateOpen: boolean
  onApprovalPending: () => void
  view: WorkspaceView
  onViewChange: (view: WorkspaceView) => void
}) {
  return (
    <header className="topbar">
      <a
        className="back-link"
        href="https://aura-flowing.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Back to AURA FLOWING"
      >
        <span className="back-link-full">← AURA FLOWING</span>
        <span className="back-link-short">← AURA</span>
      </a>
      <div className="brand">
        SignalDesk
        <span className="brand-code">OUTBOUND Q3</span>
      </div>
      <span className="run-id">{runId} · icp_v14 · scoring_v2.4</span>
      {gateOpen && (
        <button
          type="button"
          className="approval-chip"
          onClick={onApprovalPending}
          aria-label="Go to human approval gate"
        >
          ● Approval pending · N-07
        </button>
      )}
      <div className="topbar-spacer" />
      <div className="view-switch" role="group" aria-label="Workspace view">
        <button
          type="button"
          className={view === 'command' ? 'active' : ''}
          aria-pressed={view === 'command'}
          onClick={() => onViewChange('command')}
          data-view="command"
        >
          <LayoutGrid size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>Command</span>
        </button>
        <button
          type="button"
          className={view === 'reports' ? 'active' : ''}
          aria-pressed={view === 'reports'}
          onClick={() => onViewChange('reports')}
          data-view="reports"
        >
          <BarChart3 size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>Reports</span>
        </button>
      </div>
      <button type="button" className="run-button" onClick={onRun} disabled={running}>
        {running ? 'Running…' : '▶ Run'}
      </button>
    </header>
  )
}
