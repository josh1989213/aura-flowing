import type { ApprovalAction, Draft } from './types'

export type DecisionCard = {
  badge: 'SENT' | 'REVISED v2' | 'SKIPPED'
  title: string
  detail: string
  tone: 'sent' | 'revised' | 'skipped'
}

/** Project an approval decision into the 3D blueprint flip-card content. */
export function decisionCardFor(action: ApprovalAction, draft: Draft, runId: string): DecisionCard {
  const base = `${runId} · N-08 Send & CRM Sync`
  if (action === 'approve') {
    return { badge: 'SENT', title: draft.company, detail: `${base} · delivery queue synced · CRM updated`, tone: 'sent' }
  }
  if (action === 'revise') {
    return {
      badge: 'REVISED v2',
      title: draft.company,
      detail: `${base} · draft v1 → v2 · awaiting re-run`,
      tone: 'revised',
    }
  }
  return { badge: 'SKIPPED', title: draft.company, detail: `${base} · draft skipped · no message sent`, tone: 'skipped' }
}
