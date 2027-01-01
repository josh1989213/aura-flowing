import { X } from 'lucide-react'
import type { ApprovalAction, Account, Draft, Params, ScoredAccount, Tone } from '../domain/types'
import { inspectorSectionsFor, type InspectorSection, type InspectorStage } from '../domain/inspector'
import { ApprovalPanel } from './ApprovalPanel'

type Props = {
  onClose?: () => void
  nodeCode: string
  nodeTitle: string
  nodeSubtitle: string
  stage: InspectorStage
  params: Params
  onChange: (next: Params) => void
  topAccount: ScoredAccount | null
  activeDraft: Draft | null
  score: number
  breakdown: string
  account: Account | null
  keptCount: number
  blockedCount: number
  decisionBadge: string
  onApproval: (action: ApprovalAction) => void
}

export function Inspector({
  nodeCode,
  nodeTitle,
  nodeSubtitle,
  stage,
  params,
  onChange,
  topAccount,
  activeDraft,
  score,
  breakdown,
  account,
  keptCount,
  blockedCount,
  decisionBadge,
  onApproval,
  onClose,
}: Props) {
  const weights = params.fitWeight + params.intentWeight + params.timingWeight + params.accessWeight
  const sections = inspectorSectionsFor(stage)

  const renderSection = (section: InspectorSection) => {
    switch (section) {
      case 'icp':
        return (
          <div className="inspector-block" key={section}>
            <h3>ICP Definition · icp_v14</h3>
            <div className="inspector-readout">4 firmographics · {DATASET_LABEL} · 312 raw candidates</div>
            <div className="inspector-readout">
              Weights {Math.round(weights * 100)}% · threshold {params.threshold} · tone {params.tone}
            </div>
          </div>
        )
      case 'dedupe':
        return (
          <div className="inspector-block" key={section}>
            <h3>Search &amp; Dedupe</h3>
            <div className="inspector-readout">312 raw candidates → 116 unique accounts</div>
          </div>
        )
      case 'enrich':
        return (
          <div className="inspector-block" key={section}>
            <h3>Enrich &amp; Verify</h3>
            <div className="inspector-readout">role · headcount · buying signal verified</div>
            {account && (
              <div className="inspector-readout">
                Top account: {account.company} · {account.role} · {account.employees} staff
              </div>
            )}
          </div>
        )
      case 'params':
        return (
          <div className="inspector-block" key={section}>
            <div className="inspector-sub">scoring_v2.4 · icp_v14 · {Math.round(weights * 100)}% weight sum</div>
            <div className="knob-row">
              <label className="knob-label" htmlFor="knob-fit">
                <span>Fit weight</span><strong>{Math.round(params.fitWeight * 100)}%</strong>
              </label>
              <input
                id="knob-fit"
                type="range" min="0" max="100" value={Math.round(params.fitWeight * 100)}
                onChange={(e) => onChange({ ...params, fitWeight: Number(e.target.value) / 100 })}
              />
            </div>
            <div className="knob-row">
              <label className="knob-label" htmlFor="knob-intent">
                <span>Intent weight</span><strong>{Math.round(params.intentWeight * 100)}%</strong>
              </label>
              <input
                id="knob-intent"
                type="range" min="0" max="100" value={Math.round(params.intentWeight * 100)}
                onChange={(e) => onChange({ ...params, intentWeight: Number(e.target.value) / 100 })}
              />
            </div>
            <div className="knob-row">
              <label className="knob-label" htmlFor="knob-timing">
                <span>Timing weight</span><strong>{Math.round(params.timingWeight * 100)}%</strong>
              </label>
              <input
                id="knob-timing"
                type="range" min="0" max="100" value={Math.round(params.timingWeight * 100)}
                onChange={(e) => onChange({ ...params, timingWeight: Number(e.target.value) / 100 })}
              />
            </div>
            <div className="knob-row">
              <label className="knob-label" htmlFor="knob-threshold">
                <span>Qualified threshold</span><strong>{params.threshold}</strong>
              </label>
              <input
                id="knob-threshold"
                type="range" min="30" max="95" value={params.threshold}
                onChange={(e) => onChange({ ...params, threshold: Number(e.target.value) })}
              />
            </div>
            <div className="knob-row">
              <label className="knob-label" htmlFor="knob-tone">
                <span>Draft tone</span><strong>{params.tone}</strong>
              </label>
              <select
                id="knob-tone"
                value={params.tone}
                onChange={(e) => onChange({ ...params, tone: e.target.value as Tone })}
              >
                <option value="technical">technical</option>
                <option value="consultative">consultative</option>
                <option value="concise">concise</option>
              </select>
            </div>
          </div>
        )
      case 'evidence':
        return account ? (
          <div className="evidence-box" key={section}>
            <div><strong>Evidence:</strong> {account.signalSource.split('_').join(' ')} · {account.signalAgeDays}d ago</div>
            <div><strong>Confidence:</strong> {account.confidence}% · {account.role} · {account.employees} staff</div>
            <div><strong>Invalidation:</strong> {account.invalidationRule}</div>
            <div><strong>Top account:</strong> {topAccount?.account.company ?? '—'}</div>
            <div className="breakdown">{breakdown}</div>
            <div style={{ marginTop: 4 }}>Score {score} / threshold {params.threshold}</div>
          </div>
        ) : null
      case 'suppression':
        return (
          <div className="inspector-block" key={section}>
            <h3>Compliance Gate</h3>
            <div className="inspector-readout">{keptCount} qualified · {blockedCount} suppressed</div>
            <div className="inspector-readout">unsubscribe · DNC · risk rules applied</div>
          </div>
        )
      case 'draft':
        return activeDraft ? (
          <div className="draft-card" data-testid="draft-card" key={section}>
            <div className="subject">{activeDraft.subject}</div>
            <div className="body">{activeDraft.body}</div>
            <div className="status">v{activeDraft.version} · {activeDraft.tone} · {activeDraft.status}</div>
          </div>
        ) : null
      case 'approval':
        return (
          <div className="inspector-block" key={section}>
            {activeDraft && (
              <div className="draft-card" data-testid="draft-card">
                <div className="subject">{activeDraft.subject}</div>
                <div className="status">v{activeDraft.version} · {activeDraft.tone} · {activeDraft.status}</div>
              </div>
            )}
            <ApprovalPanel
              open={stage.gateOpen}
              action={null}
              badge={decisionBadge}
              onAction={onApproval}
            />
          </div>
        )
      case 'approvalPending':
        return (
          <div className="inspector-block" key={section}>
            <ApprovalPanel open={false} action={null} badge={decisionBadge} onAction={onApproval} />
          </div>
        )
      case 'approvalResult':
        return (
          <div className="inspector-block" key={section}>
            <ApprovalPanel open={false} action={stage.decision} badge={decisionBadge} onAction={onApproval} />
          </div>
        )
      case 'delivery':
        return (
          <div className="inspector-block" key={section}>
            <h3>Send &amp; CRM Sync</h3>
            {activeDraft && <ApprovalPanel open={false} action={stage.decision} badge={decisionBadge} onAction={onApproval} />}
            <div className="inspector-readout">{decisionBadge} · {activeDraft?.company ?? '—'}</div>
            <div className="inspector-readout">
              {stage.decision === 'approve'
                ? 'delivery queue synced · CRM updated'
                : stage.decision === 'revise'
                  ? 'draft v2 regenerated · awaiting re-run'
                  : 'draft skipped · no message sent'}
            </div>
          </div>
        )
      case 'pending':
        return (
          <div className="inspector-block pending" key={section}>
            <div className="inspector-readout">Awaiting Run — this stage has no result yet</div>
          </div>
        )
    }
  }

  return (
    <section className="inspector" aria-label="Node inspector" data-node={stage.nodeId}>
      <div className="inspector-head">
        <div>
          <h2 className="inspector-title">Inspector · {nodeTitle} · {nodeCode}</h2>
          <div className="inspector-sub">{nodeSubtitle}</div>
        </div>
        {onClose && (
          <button
            type="button"
            className="inspector-close"
            aria-label="Close inspector"
            title="Close inspector"
            onClick={onClose}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>
      {sections.map(renderSection)}
    </section>
  )
}

const DATASET_LABEL = 'fictional ICP'
