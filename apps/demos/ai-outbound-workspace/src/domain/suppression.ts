import type { ScoredAccount } from './types'

export const RISK_GATE = 80

/** Compliance suppression gate: unsubscribe, DNC, explicit flag, high risk, or below threshold. */
export function suppressAccounts(scored: ScoredAccount[]): {
  kept: ScoredAccount[]
  blocked: ScoredAccount[]
} {
  const kept: ScoredAccount[] = []
  const blocked: ScoredAccount[] = []
  for (const item of scored) {
    const { account } = item
    const reason = account.unsubscribed
      ? 'unsubscribe'
      : account.doNotContact
        ? 'do_not_contact'
        : account.suppressed
          ? 'compliance_flag'
          : account.risk >= RISK_GATE
            ? 'risk_gate'
            : !item.qualified
              ? 'below_threshold'
              : null
    if (reason) blocked.push({ ...item, suppressedBy: reason })
    else kept.push(item)
  }
  return { kept, blocked }
}
