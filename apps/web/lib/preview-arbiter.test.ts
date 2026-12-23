import { describe, expect, it } from 'vitest'

import {
  MAX_PREVIEW_MS,
  PREVIEW_FPS,
  PREVIEW_MAX_DPR,
  canStart,
  createPreviewState,
  reducePreview,
  remainingBudget,
  type StartGates,
} from './preview-arbiter'

const gate = (overrides: Partial<StartGates> = {}): StartGates => ({
  hovered: true,
  visible: true,
  pageVisible: true,
  reducedMotion: false,
  saveData: false,
  coarsePointer: false,
  tapped: false,
  ...overrides,
})

describe('preview arbiter', () => {
  it('pins the page spec budget', () => {
    expect(MAX_PREVIEW_MS).toBe(3000)
    expect(PREVIEW_FPS).toBe(30)
    expect(PREVIEW_MAX_DPR).toBe(1.5)
  })

  it('allows exactly one active preview: starting B evicts A', () => {
    let state = createPreviewState()
    state = reducePreview(state, { type: 'start', id: 'a', at: 0 })
    expect(state.activeId).toBe('a')
    state = reducePreview(state, { type: 'start', id: 'b', at: 100 })
    expect(state.activeId).toBe('b')
    expect(state.startedAt).toBe(100)
  })

  it('ignores a restart of the already active preview', () => {
    let state = createPreviewState()
    state = reducePreview(state, { type: 'start', id: 'a', at: 0 })
    const same = reducePreview(state, { type: 'start', id: 'a', at: 500 })
    expect(same).toBe(state)
  })

  it('stops on leave, hidden tab and leaving the viewport', () => {
    const started = reducePreview(createPreviewState(), { type: 'start', id: 'a', at: 0 })
    expect(reducePreview(started, { type: 'stop', id: 'a', at: 10 }).activeId).toBeNull()
    expect(reducePreview(started, { type: 'hidden', at: 10 }).activeId).toBeNull()
    expect(reducePreview(started, { type: 'outOfView', id: 'a', at: 10 }).activeId).toBeNull()
    // A stop for a different card never stops the active one.
    expect(reducePreview(started, { type: 'stop', id: 'b', at: 10 }).activeId).toBe('a')
  })

  it('exhausts the budget and re-arms on the next start', () => {
    let state = reducePreview(createPreviewState(), { type: 'start', id: 'a', at: 0 })
    state = reducePreview(state, { type: 'exhausted', id: 'a', at: MAX_PREVIEW_MS })
    expect(state.activeId).toBeNull()
    expect(state.exhausted.has('a')).toBe(true)
    // Hovering again clears the exhausted flag and starts fresh.
    state = reducePreview(state, { type: 'start', id: 'a', at: 9000 })
    expect(state.exhausted.has('a')).toBe(false)
    expect(state.activeId).toBe('a')
  })

  it('counts down the remaining budget', () => {
    const state = reducePreview(createPreviewState(), { type: 'start', id: 'a', at: 1000 })
    expect(remainingBudget(state, 1500)).toBe(MAX_PREVIEW_MS - 500)
    expect(remainingBudget(state, 999999)).toBe(0)
    expect(remainingBudget(createPreviewState(), 100)).toBe(0)
  })

  describe('canStart', () => {
    it('requires hover, viewport and a visible tab', () => {
      expect(canStart(gate())).toBe(true)
      expect(canStart(gate({ hovered: false }))).toBe(false)
      expect(canStart(gate({ visible: false }))).toBe(false)
      expect(canStart(gate({ pageVisible: false }))).toBe(false)
    })

    it('is absolute about reduced motion and save data', () => {
      expect(canStart(gate({ reducedMotion: true }))).toBe(false)
      expect(canStart(gate({ saveData: true }))).toBe(false)
      // Not even a tap overrides them.
      expect(canStart(gate({ reducedMotion: true, tapped: true }))).toBe(false)
    })

    it('needs a tap on touch devices', () => {
      expect(canStart(gate({ coarsePointer: true }))).toBe(false)
      expect(canStart(gate({ coarsePointer: true, tapped: true }))).toBe(true)
    })
  })
})
