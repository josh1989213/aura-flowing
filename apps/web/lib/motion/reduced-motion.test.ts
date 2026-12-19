import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useReducedMotion } from './reduced-motion'

type Listener = (event: MediaQueryListEvent) => void

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<Listener>()
  const mql = {
    matches,
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
  }
  vi.stubGlobal('matchMedia', () => mql)
  return {
    emit(next: boolean) {
      mql.matches = next
      for (const fn of listeners) fn({ matches: next } as MediaQueryListEvent)
    },
    listeners,
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('useReducedMotion', () => {
  it('reads the media query after mount', () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => useReducedMotion())
    expect(result.current).toBe(true)
  })

  it('reacts to changes and cleans up its listener', () => {
    const media = mockMatchMedia(false)
    const { result, unmount } = renderHook(() => useReducedMotion())
    expect(result.current).toBe(false)

    act(() => media.emit(true))
    expect(result.current).toBe(true)

    unmount()
    expect(media.listeners.size).toBe(0)
  })
})
