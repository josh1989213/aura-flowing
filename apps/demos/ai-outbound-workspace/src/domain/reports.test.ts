import { describe, expect, it } from 'vitest'
import { DATASET } from '../data/accounts'
import { scoreAccounts } from './scoring'
import { suppressAccounts } from './suppression'
import { INITIAL_PARAMS, type Draft, type Params } from './types'
import { buildReport, diffReports, type ReportInput } from './reports'

function inputFor(params: Params): ReportInput {
  const scored = scoreAccounts(DATASET.accounts, params)
  const { kept, blocked } = suppressAccounts(scored)
  return {
    rawCount: DATASET.rawCount,
    uniqueCount: DATASET.uniqueCount,
    scored,
    kept,
    blocked,
    draft: null,
    threshold: params.threshold,
  }
}

describe('reports domain', () => {
  it('builds a deterministic report with consistent funnel totals', () => {
    const a = buildReport(inputFor(INITIAL_PARAMS))
    const b = buildReport(inputFor(INITIAL_PARAMS))
    expect(a).toEqual(b)
    expect(a.funnel[0].value).toBe(312)
    expect(a.funnel[1].value).toBe(116)
    expect(a.histogram.reduce((s, bin) => s + bin.count, 0)).toBe(116)
    for (let i = 1; i < a.funnel.length; i++) {
      expect(a.funnel[i].value).toBeLessThanOrEqual(a.funnel[i - 1].value)
    }
    expect(Object.values(a.suppressionBreakdown).reduce((s, n) => s + n, 0)).toBe(a.blockedCount)
  })

  it('reacts to threshold changes (negative probe)', () => {
    const high = buildReport(inputFor({ ...INITIAL_PARAMS, threshold: 90 }))
    const low = buildReport(inputFor({ ...INITIAL_PARAMS, threshold: 40 }))
    expect(low.qualifiedCount).toBeGreaterThan(high.qualifiedCount)
    expect(low.keptCount).toBeGreaterThan(high.keptCount)
    expect(high.threshold).toBe(90)
    expect(low.threshold).toBe(40)
  })

  it('reacts to weight changes', () => {
    const fitHeavy = buildReport(inputFor({ ...INITIAL_PARAMS, fitWeight: 0.8, intentWeight: 0.05, timingWeight: 0.05, accessWeight: 0.1 }))
    const intentHeavy = buildReport(inputFor({ ...INITIAL_PARAMS, fitWeight: 0.05, intentWeight: 0.8, timingWeight: 0.05, accessWeight: 0.1 }))
    expect(fitHeavy.histogram).not.toEqual(intentHeavy.histogram)
  })

  it('counts suppression reasons and reflects draft stage in the funnel', () => {
    const base = inputFor(INITIAL_PARAMS)
    const draft: Draft = {
      accountId: 'a1', company: 'Sample', tone: 'technical', version: 1,
      subject: 's', body: 'b', evidenceSentence: 'e', blocked: false, status: 'sent',
    }
    const withDraft = buildReport({ ...base, draft })
    expect(withDraft.funnel[withDraft.funnel.length - 1].value).toBeGreaterThan(0)
    expect(Object.values(withDraft.suppressionBreakdown).every((n) => Number.isInteger(n))).toBe(true)
  })

  it('diffs two reports and returns per-stage deltas', () => {
    const prev = buildReport(inputFor({ ...INITIAL_PARAMS, threshold: 80 }))
    const curr = buildReport(inputFor({ ...INITIAL_PARAMS, threshold: 50 }))
    const diff = diffReports(prev, curr)
    expect(diff.keptDelta).toBe(curr.keptCount - prev.keptCount)
    expect(diff.blockedDelta).toBe(curr.blockedCount - prev.blockedCount)
    expect(diff.funnelDeltas).toHaveLength(curr.funnel.length)
    expect(diff.funnelDeltas[1].delta).toBe(0)
  })
})
