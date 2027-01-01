import { describe, expect, it } from 'vitest'
import { decisionCardFor } from './decision-card'
import type { ApprovalAction, Draft } from './types'

const draft: Draft = {
  accountId: 'a1',
  company: 'Granite Pay 13',
  tone: 'technical',
  version: 1,
  subject: 'A short note',
  body: 'Hello',
  evidenceSentence: 'Evidence',
  blocked: false,
  status: 'pending',
}

describe('decisionCardFor', () => {
  it('returns SENT card for approve with run id and company', () => {
    const card = decisionCardFor('approve', draft, 'RUN-0042.2')
    expect(card.badge).toBe('SENT')
    expect(card.title).toBe('Granite Pay 13')
    expect(card.detail).toContain('RUN-0042.2')
    expect(card.detail).toContain('CRM updated')
    expect(card.tone).toBe('sent')
  })

  it('returns REVISED v2 card for revise with v1→v2 note', () => {
    const card = decisionCardFor('revise', draft, 'RUN-0042.3')
    expect(card.badge).toBe('REVISED v2')
    expect(card.detail).toContain('v1 → v2')
    expect(card.detail).toContain('awaiting re-run')
    expect(card.tone).toBe('revised')
  })

  it('returns SKIPPED card for skip', () => {
    const card = decisionCardFor('skip', draft, 'RUN-0042.4')
    expect(card.badge).toBe('SKIPPED')
    expect(card.detail).toContain('no message sent')
    expect(card.tone).toBe('skipped')
  })
})
