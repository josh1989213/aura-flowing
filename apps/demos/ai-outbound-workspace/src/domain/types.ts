export type MobileTab = 'canvas' | 'inspect' | 'logs'
export type Tone = 'technical' | 'consultative' | 'concise'
export type ApprovalAction = 'approve' | 'revise' | 'skip'

export type NodeId =
  | 'icp'
  | 'dedupe'
  | 'enrich'
  | 'score'
  | 'suppression'
  | 'draft'
  | 'approval'
  | 'delivery'

export type WorkflowNode = {
  id: NodeId
  code: string
  title: string
  subtitle: string
  x: number
  y: number
  w: number
  h: number
}

export type WorkflowEdge = {
  from: NodeId
  to: NodeId
  label?: string
  feedback?: boolean
}

export type Params = {
  fitWeight: number
  intentWeight: number
  timingWeight: number
  accessWeight: number
  threshold: number
  tone: Tone
}

export type Account = {
  id: string
  company: string
  role: string
  industry: string
  region: string
  employees: number
  fit: number
  intent: number
  timing: number
  access: number
  risk: number
  signalSource: string
  signalAgeDays: number
  confidence: number
  invalidationRule: string
  unsubscribed: boolean
  doNotContact: boolean
  suppressed: boolean
}

export type ScoredAccount = {
  account: Account
  total: number
  breakdown: string
  qualified: boolean
  suppressedBy: string | null
}

export type Draft = {
  accountId: string
  company: string
  tone: Tone
  version: 1 | 2
  subject: string
  body: string
  evidenceSentence: string
  blocked: boolean
  status: 'pending' | 'approved' | 'revised' | 'skipped' | 'sent' | 'blocked'
}

export type TerminalLine = {
  id: string
  node: NodeId
  ts: string
  level: 'info' | 'ok' | 'warn' | 'gate'
  text: string
}

export const NODE_W = 192
export const NODE_H = 82

export const INITIAL_NODES: WorkflowNode[] = [
  { id: 'icp', code: 'N-01', title: 'ICP Definition', subtitle: 'icp_v14 · 4 firmographics', x: 140, y: 220, w: NODE_W, h: NODE_H },
  { id: 'dedupe', code: 'N-02', title: 'Search & Dedupe', subtitle: '312 → 116 unique', x: 440, y: 220, w: NODE_W, h: NODE_H },
  { id: 'enrich', code: 'N-03', title: 'Enrich & Verify', subtitle: 'role · size · signals', x: 740, y: 220, w: NODE_W, h: NODE_H },
  { id: 'score', code: 'N-04', title: 'Signal Scoring', subtitle: 'scoring_v2.4 · weighted', x: 1040, y: 220, w: NODE_W, h: NODE_H },
  { id: 'suppression', code: 'N-05', title: 'Compliance Gate', subtitle: 'unsubscribe · DNC · risk', x: 1340, y: 220, w: NODE_W, h: NODE_H },
  { id: 'draft', code: 'N-06', title: 'Research & Draft', subtitle: '3 tones · evidence line', x: 1640, y: 220, w: NODE_W, h: NODE_H },
  { id: 'approval', code: 'N-07', title: 'Human Approval', subtitle: 'approve · revise · skip', x: 1640, y: 520, w: NODE_W, h: NODE_H },
  { id: 'delivery', code: 'N-08', title: 'Send & CRM Sync', subtitle: 'delivery · reply · feedback', x: 1340, y: 520, w: NODE_W, h: NODE_H },
]

export const INITIAL_EDGES: WorkflowEdge[] = [
  { from: 'icp', to: 'dedupe' },
  { from: 'dedupe', to: 'enrich' },
  { from: 'enrich', to: 'score' },
  { from: 'score', to: 'suppression' },
  { from: 'suppression', to: 'draft' },
  { from: 'draft', to: 'approval' },
  { from: 'approval', to: 'delivery' },
  { from: 'delivery', to: 'score', label: 'reply signal · advisory only', feedback: true },
]

export const INITIAL_PARAMS: Params = {
  fitWeight: 0.35,
  intentWeight: 0.35,
  timingWeight: 0.2,
  accessWeight: 0.1,
  threshold: 70,
  tone: 'technical',
}
