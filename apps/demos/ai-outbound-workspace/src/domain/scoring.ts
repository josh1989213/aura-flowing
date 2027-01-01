import type { Account, Params, ScoredAccount } from './types'
import { decaySignal } from './signals'

/** Weighted total = Fit + Intent + Timing + Accessibility − Risk, with signal decay. */
export function scoreOf(account: Account, params: Params): ScoredAccount {
  const decay = decaySignal(100, account.signalAgeDays)
  const fit = Math.round((account.fit * params.fitWeight * 100) / 55)
  const intent = Math.round((account.intent * params.intentWeight * 100 * decay) / (55 * 100))
  const timing = Math.round((account.timing * params.timingWeight * 100) / 55)
  const access = Math.round((account.access * params.accessWeight * 100) / 55)
  const risk = Math.min(30, Math.round(account.risk / 3))
  const total = Math.max(0, Math.min(100, fit + intent + timing + access - risk))
  return {
    account,
    total,
    breakdown: `${total} = ${fit}+${intent}+${timing}+${access}−${risk}`,
    qualified: total >= params.threshold,
    suppressedBy: null,
  }
}

export function scoreAccounts(accounts: Account[], params: Params): ScoredAccount[] {
  return accounts
    .map((a) => scoreOf(a, params))
    .sort((a, b) => b.total - a.total || a.account.id.localeCompare(b.account.id))
}
