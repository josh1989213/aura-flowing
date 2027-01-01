import type { NodeId } from './types'

export type ToolbarItemKind = 'real' | 'demo'

export type LucideIconName =
  | 'Crosshair'
  | 'Copy'
  | 'UserCheck'
  | 'Gauge'
  | 'ShieldAlert'
  | 'FileEdit'
  | 'Hand'
  | 'Send'
  | 'Mail'
  | 'MessagesSquare'
  | 'FileText'
  | 'Globe'
  | 'Repeat'
  | 'GitBranch'

export type ToolbarItem = {
  key: string
  title: string
  subtitle: string
  kind: ToolbarItemKind
  nodeId?: NodeId
  icon: LucideIconName
}

export type ToolbarCategory = {
  id: string
  title: string
  items: ToolbarItem[]
}

export const TOOLBAR_CATEGORIES: ToolbarCategory[] = [
  {
    id: 'data-definition',
    title: 'Data & Definition',
    items: [
      { key: 'icp', title: 'ICP Definition', subtitle: 'N-01 · firmographics', kind: 'real', nodeId: 'icp', icon: 'Crosshair' },
      { key: 'dedupe', title: 'Search & Dedupe', subtitle: 'N-02 · 312 → 116', kind: 'real', nodeId: 'dedupe', icon: 'Copy' },
      { key: 'enrich', title: 'Enrich & Verify', subtitle: 'N-03 · role · size', kind: 'real', nodeId: 'enrich', icon: 'UserCheck' },
    ],
  },
  {
    id: 'scoring-logic',
    title: 'Scoring & Logic',
    items: [
      { key: 'score', title: 'Signal Scoring', subtitle: 'N-04 · weighted', kind: 'real', nodeId: 'score', icon: 'Gauge' },
      { key: 'suppression', title: 'Compliance Gate', subtitle: 'N-05 · suppression', kind: 'real', nodeId: 'suppression', icon: 'ShieldAlert' },
      { key: 'demo-loop', title: 'Loop', subtitle: 'DEMO · repeat step', kind: 'demo', icon: 'Repeat' },
      { key: 'demo-condition', title: 'Conditional Branch', subtitle: 'DEMO · if / else', kind: 'demo', icon: 'GitBranch' },
    ],
  },
  {
    id: 'content-review',
    title: 'Content & Review',
    items: [
      { key: 'draft', title: 'Research & Draft', subtitle: 'N-06 · 3 tones', kind: 'real', nodeId: 'draft', icon: 'FileEdit' },
      { key: 'approval', title: 'Human Approval', subtitle: 'N-07 · gate', kind: 'real', nodeId: 'approval', icon: 'Hand' },
    ],
  },
  {
    id: 'tools-delivery',
    title: 'Tools & Delivery',
    items: [
      { key: 'delivery', title: 'Send & CRM Sync', subtitle: 'N-08 · delivery', kind: 'real', nodeId: 'delivery', icon: 'Send' },
      { key: 'demo-mail', title: 'Mail', subtitle: 'DEMO · outbound', kind: 'demo', icon: 'Mail' },
      { key: 'demo-im', title: 'Instant Messaging', subtitle: 'DEMO · chat', kind: 'demo', icon: 'MessagesSquare' },
      { key: 'demo-pdf-md', title: 'PDF → .MD', subtitle: 'DEMO · conversion', kind: 'demo', icon: 'FileText' },
      { key: 'demo-web', title: 'Web Search', subtitle: 'DEMO · lookup', kind: 'demo', icon: 'Globe' },
    ],
  },
]

const ITEM_BY_NODE = new Map<NodeId, ToolbarItem>(
  TOOLBAR_CATEGORIES.flatMap((c) => c.items)
    .filter((item): item is ToolbarItem & { nodeId: NodeId } => item.kind === 'real' && Boolean(item.nodeId))
    .map((item) => [item.nodeId, item])
)

export function toolbarItemForNode(nodeId: NodeId): ToolbarItem | undefined {
  return ITEM_BY_NODE.get(nodeId)
}

export function categoryForNode(nodeId: NodeId): string | undefined {
  return TOOLBAR_CATEGORIES.find((c) => c.items.some((i) => i.nodeId === nodeId))?.id
}
