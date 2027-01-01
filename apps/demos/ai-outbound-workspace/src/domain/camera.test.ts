import { describe, expect, it } from 'vitest'
import { INITIAL_NODES } from './types'
import { cameraForNode, centerOfAvailableRect, type AvailableRect } from './camera'

describe('available rect and node centering', () => {
  const rect: AvailableRect = {
    left: 532,
    right: 1140,
    top: 52,
    bottom: 732,
  }

  it('computes the center of the visible rectangle excluding overlays', () => {
    expect(centerOfAvailableRect(rect)).toEqual({ x: 836, y: 392 })
  })

  it('centers a node inside the available rectangle instead of the raw canvas', () => {
    const node = INITIAL_NODES.find((n) => n.id === 'score')!
    const cam = cameraForNode(node, rect, 0.9, { width: 1440, height: 784 })
    const screenX = (node.x + node.w / 2 + cam.panX) * cam.zoom + 1440 / 2
    const screenY = (node.y + node.h / 2 + cam.panY) * cam.zoom + 784 / 2
    expect(Math.abs(screenX - (rect.left + rect.right) / 2)).toBeLessThan(1)
    expect(Math.abs(screenY - (rect.top + rect.bottom) / 2)).toBeLessThan(1)
  })

  it('keeps the node centered even when pan limit would otherwise block it', () => {
    const farNode = { ...INITIAL_NODES[0], x: 5000, y: 5000 }
    const cam = cameraForNode(farNode, rect, 0.9, { width: 1440, height: 784 })
    const screenX = (farNode.x + farNode.w / 2 + cam.panX) * cam.zoom + 1440 / 2
    expect(Math.abs(screenX - (rect.left + rect.right) / 2)).toBeLessThan(1)
  })
})
