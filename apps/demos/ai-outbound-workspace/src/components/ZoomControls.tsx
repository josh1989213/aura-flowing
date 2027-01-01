import type { RefObject } from 'react'
import type { Point } from '../domain/camera'
import { sliderFromZoom } from '../domain/floating'
import { DraggableSurface } from './DraggableSurface'

type Props = {
  zoom: number
  onZoomTo: (zoom: number) => void
  onFit: () => void
  canvasRef: RefObject<HTMLElement | null>
  initial: Point
}

export function ZoomControls({ zoom, onZoomTo, onFit, canvasRef, initial }: Props) {
  return (
    <DraggableSurface
      canvasRef={canvasRef}
      initial={initial}
      size={{ w: 232, h: 30 }}
      className="zoom-pill"
      ariaLabel="Draggable canvas zoom control"
    >
      <span
        className="zoom-drag-handle"
        title="Drag zoom control"
        aria-label="Drag zoom control"
        role="button"
        tabIndex={-1}
      >
        ⠿
      </span>
      <input
        className="zoom-range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={sliderFromZoom(zoom)}
        aria-label="Canvas zoom slider"
        onChange={(e) => onZoomTo(Number(e.target.value))}
      />
      <button type="button" className="zoom-level" title="Fit canvas" onClick={onFit}>
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" className="zoom-fit" onClick={onFit}>
        Fit
      </button>
    </DraggableSurface>
  )
}
