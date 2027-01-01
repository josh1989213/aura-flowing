import { useEffect, useRef } from 'react'

type Props = {
  skip: boolean
  onDone: () => void
}

/**
 * Stage-2 blueprint drawing entrance (<=600ms).
 * Grid lines scaleX from left, 8 node stamps stagger 40ms.
 * Any click/keydown jumps immediately to the final state; never blocks input.
 */
export function EntranceOverlay({ skip, onDone }: Props) {
  const doneRef = useRef(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (skip) {
      doneRef.current = true
      onDone()
      return
    }
    const finish = () => {
      if (doneRef.current) return
      doneRef.current = true
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      onDone()
    }
    const onInput = () => finish()
    window.addEventListener('pointerdown', onInput, { capture: true })
    window.addEventListener('keydown', onInput, { capture: true })
    timerRef.current = window.setTimeout(finish, 600)
    return () => {
      window.removeEventListener('pointerdown', onInput, { capture: true })
      window.removeEventListener('keydown', onInput, { capture: true })
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [skip, onDone])

  if (skip || doneRef.current) return null

  return (
    <div className="entrance-overlay" aria-hidden="true" data-motion="seep">
      <div className="entrance-major-line line-h" />
      <div className="entrance-major-line line-v" />
      <div className="entrance-node-stamps" />
    </div>
  )
}
