'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react'

import { useReducedMotion } from '@/lib/motion/reduced-motion'
import {
  MAX_PREVIEW_MS,
  canStart,
  createPreviewState,
  reducePreview,
} from '@/lib/preview-arbiter'

/**
 * Single-preview arbiter for the inspiration wall.
 *
 * Every card shares ONE active id, so hovering a second card evicts the
 * first. Three independent gates decide whether a preview may run, and any
 * one of them failing stops it immediately:
 *
 *   1. pointer is over the card (hover) or it was tapped (touch)
 *   2. the card is inside the viewport (IntersectionObserver)
 *   3. the tab is visible (visibilitychange)
 *
 * On top of that the preview has a hard time budget and is never created at
 * all under reduced motion or save-data.
 */
type PreviewContextValue = {
  activeId: string | null
  disabled: boolean
  coarsePointer: boolean
  request: (id: string) => void
  release: (id: string) => void
  toggleTap: (id: string) => void
  tappedId: string | null
  observe: (id: string, element: HTMLElement) => () => void
  /** Bumped when a preview should restart from frame zero. */
  runKey: number
}

const PreviewContext = createContext<PreviewContextValue | null>(null)

function useSaveData(): boolean {
  const [saveData, setSaveData] = useState(false)
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    setSaveData(Boolean(connection?.saveData))
  }, [])
  return saveData
}

function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(false)
  useEffect(() => {
    const mql = window.matchMedia('(pointer: coarse)')
    setCoarse(mql.matches)
    const onChange = (event: MediaQueryListEvent) => setCoarse(event.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])
  return coarse
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === 'visible')
    onChange()
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return visible
}

export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const reducedMotion = useReducedMotion()
  const saveData = useSaveData()
  const coarsePointer = useCoarsePointer()
  const pageVisible = usePageVisible()

  const [state, dispatch] = useReducer(reducePreview, undefined, createPreviewState)
  const [visibleIds, setVisibleIds] = useState<ReadonlySet<string>>(new Set())
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [tappedId, setTappedId] = useState<string | null>(null)
  const [runKey, setRunKey] = useState(0)

  const disabled = reducedMotion || saveData

  // Gate 3: the tab went to the background. Everything stops, including the
  // running preview, and coming back starts from nothing.
  useEffect(() => {
    if (!pageVisible) {
      setHoveredId(null)
      setTappedId(null)
      dispatch({ type: 'hidden', at: performance.now() })
    }
  }, [pageVisible])

  // Budget: when the preview has run for MAX_PREVIEW_MS it stops itself.
  const startedAt = state.startedAt
  const activeId = state.activeId
  useEffect(() => {
    if (startedAt === null || !activeId) return
    const remaining = MAX_PREVIEW_MS - (performance.now() - startedAt)
    const timer = setTimeout(
      () => dispatch({ type: 'exhausted', id: activeId, at: performance.now() }),
      Math.max(0, remaining),
    )
    return () => clearTimeout(timer)
  }, [startedAt, activeId])

  // Re-evaluate the gates whenever one of them changes. This is the single
  // place that decides to start or stop, so a card cannot start itself.
  useEffect(() => {
    const id = hoveredId ?? tappedId
    const allowed =
      id !== null &&
      canStart({
        hovered: hoveredId !== null,
        visible: visibleIds.has(id),
        pageVisible,
        reducedMotion,
        saveData,
        coarsePointer,
        tapped: tappedId === id,
      })

    if (allowed && id) dispatch({ type: 'start', id, at: performance.now() })
    else if (activeId) dispatch({ type: 'stop', id: activeId, at: performance.now() })
  }, [hoveredId, tappedId, visibleIds, pageVisible, reducedMotion, saveData, coarsePointer, activeId])

  const observe = useCallback((id: string, element: HTMLElement) => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setVisibleIds((current) => {
            const next = new Set(current)
            if (entry.isIntersecting) next.add(id)
            else next.delete(id)
            return next
          })
          if (!entry.isIntersecting) dispatch({ type: 'outOfView', id, at: performance.now() })
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const request = useCallback((id: string) => setHoveredId(id), [])
  const release = useCallback((id: string) => {
    setHoveredId((current) => (current === id ? null : current))
  }, [])

  // Tap-to-play on touch: the first tap starts, a second tap stops.
  const toggleTap = useCallback((id: string) => {
    setTappedId((current) => {
      if (current === id) return null
      setRunKey((key) => key + 1)
      return id
    })
  }, [])

  // A fresh start (new hover target or a new tap) replays from the beginning.
  useEffect(() => {
    if (startedAt !== null) setRunKey((key) => key + 1)
  }, [startedAt])

  const value = useMemo<PreviewContextValue>(
    () => ({
      activeId: disabled ? null : activeId,
      disabled,
      coarsePointer,
      request,
      release,
      toggleTap,
      tappedId,
      observe,
      runKey,
    }),
    [disabled, activeId, coarsePointer, request, release, toggleTap, tappedId, observe, runKey],
  )

  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>
}

export function usePreview(): PreviewContextValue {
  const value = useContext(PreviewContext)
  if (!value) throw new Error('usePreview must be used inside PreviewProvider')
  return value
}
