import type { NodeId } from './types'

export type InspectorStage = {
  nodeId: NodeId
  step: number
  reached: boolean
  gateOpen: boolean
  hasDraft: boolean
  decision: 'approve' | 'revise' | 'skip' | null
}

export type InspectorSection =
  | 'icp'
  | 'dedupe'
  | 'enrich'
  | 'params'
  | 'evidence'
  | 'suppression'
  | 'draft'
  | 'approval'
  | 'approvalPending'
  | 'approvalResult'
  | 'delivery'
  | 'pending'

/** Derive which sections belong in the contextual Inspector for a node and run stage. */
export function inspectorSectionsFor(stage: InspectorStage): InspectorSection[] {
  const { nodeId, reached, gateOpen, hasDraft, decision } = stage
  if (!reached) return ['pending']

  switch (nodeId) {
    case 'icp':
      return ['icp']
    case 'dedupe':
      return ['dedupe']
    case 'enrich':
      return ['enrich']
    case 'score':
      return ['params', 'evidence']
    case 'suppression':
      return ['suppression']
    case 'draft':
      return hasDraft ? ['draft'] : ['pending']
    case 'approval':
      if (gateOpen) return ['approval']
      if (decision) return ['approvalResult']
      return ['approvalPending']
    case 'delivery':
      return decision ? ['delivery'] : ['pending']
  }
}
