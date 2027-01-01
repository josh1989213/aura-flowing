import type { ApprovalAction } from '../domain/types'

type Props = {
  open: boolean
  action: ApprovalAction | null
  onAction: (action: ApprovalAction) => void
  badge: string
}

/** Approval gate has three distinct states: expanded while awaiting, collapsed to a result row after decision. */
export function ApprovalPanel({ open, action, onAction, badge }: Props) {
  if (open) {
    return (
      <div className="approval-panel expanded" data-testid="approval-panel" aria-live="polite">
        <h3>Human Approval Gate · AWAITING DECISION</h3>
        <div className="approval-actions">
          <button id="approval-approve" type="button" className="primary" onClick={() => onAction('approve')}>
            Approve
          </button>
          <button type="button" onClick={() => onAction('revise')}>
            Revise v2
          </button>
          <button type="button" onClick={() => onAction('skip')}>
            Skip
          </button>
        </div>
      </div>
    )
  }

  if (action) {
    return (
      <div className="approval-panel result-row" data-testid="approval-result" aria-live="polite">
        <span className="result-badge">{badge}</span>
        <span>Decision recorded · {action.toUpperCase()}</span>
      </div>
    )
  }

  return (
    <div className="approval-panel awaiting-run" data-testid="approval-pending-hint">
      Awaiting Run — approval gate opens after draft research
    </div>
  )
}
