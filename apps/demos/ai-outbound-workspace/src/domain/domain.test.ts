import { describe, expect, it } from 'vitest'
import { DATASET, generateAccounts } from '../data/accounts'
import { scoreAccounts, scoreOf } from './scoring'
import { decaySignal, signalScore } from './signals'
import { suppressAccounts } from './suppression'
import { approveDraft, buildDraft, buildDrafts } from './drafts'
import { buildTerminalLines } from './terminal'
import { INITIAL_PARAMS } from './types'

describe('deterministic dataset', () => {
  it('generates 312 raw rows → 116 unique accounts deterministically', () => {
    expect(DATASET.rawCount).toBe(312)
    expect(DATASET.uniqueCount).toBe(116)
    const again = generateAccounts()
    expect(again.accounts).toEqual(DATASET.accounts)
  })
})

describe('scoring engine', () => {
  it('computes weighted total with a readable breakdown', () => {
    const a = DATASET.accounts[0]
    const result = scoreOf(a, INITIAL_PARAMS)
    expect(result.total).toBeGreaterThanOrEqual(0)
    expect(result.total).toBeLessThanOrEqual(100)
    expect(result.breakdown).toMatch(/^\d+ = \d+\+\d+\+\d+\+\d+−\d+$/)
  })

  it('changing weights changes the ranked list (negative probe)', () => {
    const fitHeavy = { ...INITIAL_PARAMS, fitWeight: 0.8, intentWeight: 0.05, timingWeight: 0.1, accessWeight: 0.05 }
    const intentHeavy = { ...INITIAL_PARAMS, fitWeight: 0.05, intentWeight: 0.8, timingWeight: 0.1, accessWeight: 0.05 }
    const a = scoreAccounts(DATASET.accounts, fitHeavy)
    const b = scoreAccounts(DATASET.accounts, intentHeavy)
    expect(a.map((s) => s.account.id)).not.toEqual(b.map((s) => s.account.id))
  })

  it('changing threshold changes qualified count (negative probe)', () => {
    const low = scoreAccounts(DATASET.accounts, { ...INITIAL_PARAMS, threshold: 30 })
    const high = scoreAccounts(DATASET.accounts, { ...INITIAL_PARAMS, threshold: 95 })
    expect(low.filter((s) => s.qualified).length).toBeGreaterThan(high.filter((s) => s.qualified).length)
  })

  it('is deterministic for identical params', () => {
    expect(scoreAccounts(DATASET.accounts, INITIAL_PARAMS)).toEqual(scoreAccounts(DATASET.accounts, INITIAL_PARAMS))
  })
})

describe('signal decay', () => {
  it('older signals decay and never go negative', () => {
    expect(decaySignal(100, 1)).toBeGreaterThan(decaySignal(100, 30))
    expect(decaySignal(50, 400)).toBe(0)
    expect(signalScore(80, 10, 0.9)).toBeGreaterThan(signalScore(80, 30, 0.9))
  })
})

describe('compliance suppression (negative probes)', () => {
  it('always excludes unsubscribed, DNC, and flagged accounts', () => {
    const withForced = DATASET.accounts.map((a, i) =>
      i === 0
        ? { ...a, unsubscribed: true, doNotContact: false }
        : i === 1
          ? { ...a, unsubscribed: false, doNotContact: true }
          : { ...a, unsubscribed: false, doNotContact: false }
    )
    const scored = scoreAccounts(withForced, { ...INITIAL_PARAMS, threshold: 0 })
    const { kept, blocked } = suppressAccounts(scored)
    expect(kept.some((s) => s.account.id === withForced[0].id)).toBe(false)
    expect(kept.some((s) => s.account.id === withForced[1].id)).toBe(false)
    expect(blocked.find((s) => s.account.id === withForced[0].id)?.suppressedBy).toBe('unsubscribe')
    expect(blocked.find((s) => s.account.id === withForced[1].id)?.suppressedBy).toBe('do_not_contact')
  })

  it('blocks high-risk accounts', () => {
    const risky = [{ ...DATASET.accounts[0], risk: 90 }]
    const scored = scoreAccounts(risky, { ...INITIAL_PARAMS, threshold: 0 })
    expect(suppressAccounts(scored).blocked[0].suppressedBy).toBe('risk_gate')
  })
})

describe('drafts and approval gate (negative probe)', () => {
  it('never allows a blocked draft to be approved', () => {
    const draft = buildDraft(DATASET.accounts[0], 'technical', true)
    expect(draft.blocked).toBe(true)
    expect(() => approveDraft(draft)).toThrow(/blocked/i)
  })

  it('revised drafts carry version 2 and distinct copy', () => {
    const v1 = buildDraft(DATASET.accounts[2], 'technical', false)
    const v2 = buildDraft(DATASET.accounts[2], 'consultative', false, 2)
    expect(v1.version).toBe(1)
    expect(v2.version).toBe(2)
    expect(v2.body).not.toBe(v1.body)
    expect(buildDrafts(DATASET.accounts.slice(0, 5), 'concise', false)).toHaveLength(5)
  })
})

describe('terminal log projection', () => {
  it('projects lines with node ids matching the workflow', () => {
    const lines = buildTerminalLines({
      runId: 'RUN-0042',
      rawCount: DATASET.rawCount,
      uniqueCount: DATASET.uniqueCount,
      qualifiedCount: 12,
      blockedCount: 3,
      activeNode: 'approval',
      company: DATASET.accounts[0].company,
      score: 86,
      breakdown: '86 = 32+31+18+5−0',
    })
    expect(lines.length).toBeGreaterThan(6)
    expect(new Set(lines.map((l) => l.node)).size).toBeGreaterThanOrEqual(6)
    expect(lines.at(-1)?.node).toBe('delivery')
    expect(lines.find((l) => l.node === 'approval')?.level).toBe('gate')
  })
})
