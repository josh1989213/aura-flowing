import { describe, expect, it } from 'vitest'
import { INITIAL_NODES } from './types'
import { TOOLBAR_CATEGORIES, toolbarItemForNode, type ToolbarItem } from './toolbar'

const allItems: ToolbarItem[] = TOOLBAR_CATEGORIES.flatMap((c) => c.items)

describe('toolbar domain', () => {
  it('has four pipeline categories in order', () => {
    expect(TOOLBAR_CATEGORIES.map((c) => c.id)).toEqual([
      'data-definition',
      'scoring-logic',
      'content-review',
      'tools-delivery',
    ])
    for (const category of TOOLBAR_CATEGORIES) {
      expect(category.title.length).toBeGreaterThan(0)
      expect(category.items.length).toBeGreaterThan(0)
    }
  })

  it('places all 8 workflow nodes as real items with matching nodeIds', () => {
    const real = allItems.filter((i) => i.kind === 'real')
    expect(real).toHaveLength(INITIAL_NODES.length)
    expect(new Set(real.map((i) => i.nodeId))).toEqual(new Set(INITIAL_NODES.map((n) => n.id)))
    for (const item of real) {
      expect(item.nodeId).toBeTruthy()
      const node = INITIAL_NODES.find((n) => n.id === item.nodeId)
      expect(item.title).toBe(node?.title)
    }
  })

  it('has 6 demo items with no nodeId', () => {
    const demo = allItems.filter((i) => i.kind === 'demo')
    expect(demo).toHaveLength(6)
    for (const item of demo) {
      expect(item.nodeId).toBeUndefined()
      expect(toolbarItemForNode(item.key as never)).toBeUndefined()
    }
  })

  it('gives every item a unique key and a lucide icon name', () => {
    expect(new Set(allItems.map((i) => i.key)).size).toBe(allItems.length)
    for (const item of allItems) {
      expect(typeof item.icon).toBe('string')
      expect(item.icon.length).toBeGreaterThan(0)
      expect(item.subtitle.length).toBeGreaterThan(0)
    }
  })

  it('reversely resolves real items by nodeId', () => {
    for (const node of INITIAL_NODES) {
      const item = toolbarItemForNode(node.id)
      expect(item?.kind).toBe('real')
      expect(item?.nodeId).toBe(node.id)
    }
  })
})
