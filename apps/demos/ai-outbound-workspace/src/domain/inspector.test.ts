import { describe, expect, it } from 'vitest'
import { inspectorSectionsFor, type InspectorStage } from './inspector'

const stage = (over: Partial<InspectorStage> = {}): InspectorStage => ({
  nodeId: 'score',
  step: 4,
  reached: true,
  gateOpen: false,
  hasDraft: false,
  decision: null,
  ...over,
})

describe('inspectorSectionsFor', () => {
  it('shows pending only when the selected node has not been reached', () => {
    expect(inspectorSectionsFor(stage({ nodeId: 'approval', reached: false }))).toEqual(['pending'])
  })

  it('maps each reached node to its contextual sections', () => {
    expect(inspectorSectionsFor(stage({ nodeId: 'icp' }))).toEqual(['icp'])
    expect(inspectorSectionsFor(stage({ nodeId: 'dedupe' }))).toEqual(['dedupe'])
    expect(inspectorSectionsFor(stage({ nodeId: 'enrich' }))).toEqual(['enrich'])
    expect(inspectorSectionsFor(stage({ nodeId: 'score' }))).toEqual(['params', 'evidence'])
    expect(inspectorSectionsFor(stage({ nodeId: 'suppression' }))).toEqual(['suppression'])
  })

  it('shows draft only when a draft exists', () => {
    expect(inspectorSectionsFor(stage({ nodeId: 'draft' }))).toEqual(['pending'])
    expect(inspectorSectionsFor(stage({ nodeId: 'draft', hasDraft: true }))).toEqual(['draft'])
  })

  it('gives the approval gate three mutually exclusive states', () => {
    expect(inspectorSectionsFor(stage({ nodeId: 'approval' }))).toEqual(['approvalPending'])
    expect(inspectorSectionsFor(stage({ nodeId: 'approval', gateOpen: true, hasDraft: true }))).toEqual(['approval'])
    expect(inspectorSectionsFor(stage({ nodeId: 'approval', decision: 'approve' }))).toEqual(['approvalResult'])
  })

  it('shows delivery result only after a decision', () => {
    expect(inspectorSectionsFor(stage({ nodeId: 'delivery' }))).toEqual(['pending'])
    expect(inspectorSectionsFor(stage({ nodeId: 'delivery', decision: 'revise' }))).toEqual(['delivery'])
  })
})
