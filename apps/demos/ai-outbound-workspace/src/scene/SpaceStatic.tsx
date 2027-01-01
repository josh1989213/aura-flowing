import type { Camera, Point } from '../domain/camera'
import type { NodeId, WorkflowNode } from '../domain/types'

type Props = {
  camera: Camera
  viewW: number
  viewH: number
  activeNode: NodeId | null
  onNodeClick?: (id: NodeId) => void
  nodes?: WorkflowNode[]
}

function project(p: Point, cam: Camera, viewW: number, viewH: number): Point {
  return {
    x: (p.x + cam.panX) * cam.zoom + viewW / 2,
    y: (p.y + cam.panY) * cam.zoom + viewH / 2,
  }
}

/** SVG fallback for reduced-motion and WebGL failure. Uses the same world→screen projection. */
export function SpaceStatic({ camera, viewW, viewH, activeNode, onNodeClick, nodes = [] }: Props) {
  return (
    <svg
      className="space-static"
      width={viewW}
      height={viewH}
      viewBox={`0 0 ${viewW} ${viewH}`}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {nodes.map((node) => {
        const p = project({ x: node.x, y: node.y }, camera, viewW, viewH)
        const w = node.w * camera.zoom
        const h = node.h * camera.zoom
        const isActive = activeNode === node.id
        return (
          <g
            key={node.id}
            onClick={() => onNodeClick?.(node.id)}
            style={{ pointerEvents: onNodeClick ? 'auto' : 'none', cursor: 'pointer' }}
          >
            <rect
              x={p.x}
              y={p.y}
              width={w}
              height={h}
              fill="var(--sheet)"
              stroke={isActive ? 'var(--blueprint)' : 'var(--sheet-border)'}
              strokeWidth={isActive ? 2 : 1}
            />
            <text
              x={p.x + 10 * camera.zoom}
              y={p.y + 22 * camera.zoom}
              fill="var(--blueprint-deep)"
              fontFamily="var(--font-mono)"
              fontSize={11 * camera.zoom}
            >
              {node.code}
            </text>
            <text
              x={p.x + 10 * camera.zoom}
              y={p.y + 44 * camera.zoom}
              fill="var(--ink)"
              fontFamily="var(--font-display)"
              fontSize={13 * camera.zoom}
            >
              {node.title}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
