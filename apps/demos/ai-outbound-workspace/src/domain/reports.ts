import type { Draft, NodeId, ScoredAccount } from './types'

export type FunnelStage = {
  key: string
  label: string
  value: number
  lost: number
  rate: number
  node: NodeId
}

export type HistogramBin = {
  from: number
  to: number
  count: number
}

export type SuppressionReason =
  | 'unsubscribe'
  | 'do_not_contact'
  | 'compliance_flag'
  | 'risk_gate'
  | 'below_threshold'

export type ReportInput = {
  rawCount: number
  uniqueCount: number
  scored: ScoredAccount[]
  kept: ScoredAccount[]
  blocked: ScoredAccount[]
  draft: Draft | null
  threshold: number
}

export type ReportData = {
  funnel: FunnelStage[]
  histogram: HistogramBin[]
  threshold: number
  suppressionBreakdown: Record<SuppressionReason, number>
  blockedCount: number
  qualifiedCount: number
  keptCount: number
}

export type ReportSnapshot = {
  threshold: number
  keptCount: number
  blockedCount: number
  funnel: { key: string; value: number }[]
}

export type ReportDiff = {
  keptDelta: number
  blockedDelta: number
  funnelDeltas: { key: string; label: string; delta: number }[]
}

const SUPPRESSION_REASONS: SuppressionReason[] = [
  'unsubscribe',
  'do_not_contact',
  'compliance_flag',
  'risk_gate',
  'below_threshold',
]

export function buildReport(input: ReportInput): ReportData {
  const { rawCount, uniqueCount, scored, kept, blocked, draft, threshold } = input
  const qualifiedCount = scored.filter((s) => s.qualified).length
  const draftCount = draft ? kept.length : 0
  const approvedCount = draft && draft.status !== 'pending' ? kept.length : 0
  const sentCount = draft && (draft.status === 'sent' || draft.status === 'approved') ? kept.length : 0

  const stages: { key: string; label: string; value: number; node: NodeId }[] = [
    { key: 'raw', label: 'Raw candidates', value: rawCount, node: 'icp' },
    { key: 'unique', label: 'Unique accounts', value: uniqueCount, node: 'dedupe' },
    { key: 'qualified', label: 'Qualified score', value: qualifiedCount, node: 'score' },
    { key: 'kept', label: 'Compliance pass', value: kept.length, node: 'suppression' },
    { key: 'draft', label: 'Draft generated', value: draftCount, node: 'draft' },
    { key: 'approved', label: 'Decision recorded', value: approvedCount, node: 'approval' },
    { key: 'sent', label: 'Sent & synced', value: sentCount, node: 'delivery' },
  ]

  const funnel: FunnelStage[] = stages.map((stage, idx) => {
    const prev = idx === 0 ? stage.value : stages[idx - 1].value
    return {
      ...stage,
      lost: Math.max(0, prev - stage.value),
      rate: prev > 0 ? stage.value / prev : 0,
    }
  })

  const histogram: HistogramBin[] = Array.from({ length: 10 }, (_, i) => ({
    from: i * 10,
    to: i * 10 + 10,
    count: 0,
  }))
  for (const item of scored) {
    const bin = Math.min(9, Math.max(0, Math.floor(item.total / 10)))
    histogram[bin].count += 1
  }

  const suppressionBreakdown = Object.fromEntries(
    SUPPRESSION_REASONS.map((reason) => [reason, 0])
  ) as Record<SuppressionReason, number>
  for (const item of blocked) {
    const reason = item.suppressedBy as SuppressionReason | null
    if (reason && reason in suppressionBreakdown) suppressionBreakdown[reason] += 1
  }

  return {
    funnel,
    histogram,
    threshold,
    suppressionBreakdown,
    blockedCount: blocked.length,
    qualifiedCount,
    keptCount: kept.length,
  }
}

export function snapshotOf(report: ReportData): ReportSnapshot {
  return {
    threshold: report.threshold,
    keptCount: report.keptCount,
    blockedCount: report.blockedCount,
    funnel: report.funnel.map((s) => ({ key: s.key, value: s.value })),
  }
}

export function diffReports(prev: ReportSnapshot | null, curr: ReportData): ReportDiff | null {
  if (!prev) return null
  const prevByKey = new Map(prev.funnel.map((s) => [s.key, s.value]))
  return {
    keptDelta: curr.keptCount - prev.keptCount,
    blockedDelta: curr.blockedCount - prev.blockedCount,
    funnelDeltas: curr.funnel.map((s) => ({
      key: s.key,
      label: s.label,
      delta: s.value - (prevByKey.get(s.key) ?? 0),
    })),
  }
}
