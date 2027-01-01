import type { Account, Draft, Tone } from './types'

const TONE_SUBJECT: Record<Tone, string> = {
  technical: 'A short note on {company}’s {signal}',
  consultative: 'How {company} might approach outbound signal quality',
  concise: '{company} · signal-to-outreach in 3 lines',
}

const TONE_BODY: Record<Tone, string> = {
  technical:
    'We noticed {evidence}. Our workflow scores Fit + Intent + Timing + Accessibility − Risk before a human approves any message. Worth a 15-minute technical comparison?',
  consultative:
    '{evidence}. Teams in {industry} often lose qualified accounts in manual handoff. We built a reviewable path from signal to draft — would a short walkthrough help?',
  concise:
    '{evidence}. SignalDesk turns that into an approval-ready draft. Open to a quick look?',
}

export function buildDraft(
  account: Account,
  tone: Tone,
  blocked: boolean,
  version: 1 | 2 = 1
): Draft {
  const evidenceSentence = `${account.signalSource.replace(/_/g, ' ')} · ${account.signalAgeDays}d ago · ${account.confidence}% confidence`
  const fmt = (s: string) =>
    s
      .split('{company}').join(account.company)
      .split('{signal}').join(account.signalSource.split(':')[0])
      .split('{evidence}').join(evidenceSentence)
      .split('{industry}').join(account.industry)

  let body = fmt(TONE_BODY[tone])
  if (version === 2) {
    body = `Revision v2 (tone: ${tone}) — ${body} [tightened CTA & refreshed ${account.invalidationRule}]`
  }

  return {
    accountId: account.id,
    company: account.company,
    tone,
    version,
    subject: fmt(TONE_SUBJECT[tone]),
    body,
    evidenceSentence,
    blocked,
    status: blocked ? 'blocked' : 'pending',
  }
}

export function buildDrafts(accounts: Account[], tone: Tone, blocked: boolean): Draft[] {
  return accounts.map((a) => buildDraft(a, tone, blocked))
}

/** Human-in-the-loop approval gate: blocked drafts can never be approved. */
export function approveDraft(draft: Draft): Draft {
  if (draft.blocked) throw new Error('Cannot approve a blocked draft')
  return { ...draft, status: 'approved' }
}

export function reviseDraft(draft: Draft, tone: Tone, account: Account): Draft {
  return { ...buildDraft(account, tone, draft.blocked, 2), status: 'revised' }
}

export function skipDraft(draft: Draft): Draft {
  return { ...draft, status: 'skipped' }
}

export function markSent(draft: Draft): Draft {
  return { ...draft, status: 'sent' }
}
