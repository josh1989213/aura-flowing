import { describe, expect, it } from 'vitest'
import { buildWire, portPoint, portSides } from './ports'
import { INITIAL_EDGES, INITIAL_NODES, type WorkflowNode } from './types'

const byId = new Map(INITIAL_NODES.map((n) => [n.id, n]))

describe('node ports and wires', () => {
  it('chooses right→left ports for horizontal chain and bottom→top for vertical chain', () => {
    expect(portSides(byId.get('icp')!, byId.get('dedupe')!)).toEqual({ out: 'right', in: 'left' })
    expect(portSides(byId.get('draft')!, byId.get('approval')!)).toEqual({ out: 'bottom', in: 'top' })
    expect(portSides(byId.get('approval')!, byId.get('delivery')!)).toEqual({ out: 'left', in: 'right' })
  })

  it('places ports outside the node border', () => {
    const icp = byId.get('icp')!
    expect(portPoint(icp, 'right').pos.x).toBeGreaterThan(icp.x + icp.w)
    expect(portPoint(icp, 'left').pos.x).toBeLessThan(icp.x)
    expect(portPoint(icp, 'bottom').pos.y).toBeGreaterThan(icp.y + icp.h)
    expect(portPoint(icp, 'top').pos.y).toBeLessThan(icp.y)
  })

  it('builds an elbow path starting at source out-port and ending at target in-port', () => {
    const edge = INITIAL_EDGES[0]
    const wire = buildWire(byId.get(edge.from)!, byId.get(edge.to)!, edge)
    expect(wire.d).toMatch(/^M /)
    expect(wire.points.length).toBeGreaterThanOrEqual(2)
    expect(wire.points[0]).toEqual(portPoint(byId.get(edge.from)!, 'right').pos)
    expect(wire.points.at(-1)).toEqual(portPoint(byId.get(edge.to)!, 'left').pos)
  })

  it('feedback wire exits left and enters bottom when forced feedback', () => {
    const feedback = INITIAL_EDGES.find((e) => e.feedback)!
    const sides = portSides(byId.get(feedback.from)!, byId.get(feedback.to)!, true)
    expect(sides).toEqual({ out: 'left', in: 'bottom' })
    const wire = buildWire(byId.get(feedback.from)!, byId.get(feedback.to)!, feedback)
    expect(wire.points.at(-1)).toEqual(portPoint(byId.get(feedback.to)!, 'bottom').pos)
  })

  it('ports follow dragged node positions', () => {
    const moved: WorkflowNode = { ...byId.get('icp')!, x: 999, y: 888 }
    expect(portPoint(moved, 'right').pos.x).toBe(999 + moved.w + 10)
    expect(portPoint(moved, 'bottom').pos.y).toBe(888 + moved.h + 10)
  })
})
