import type { Camera } from '../domain/camera'
import { buildWire, portPoint, portSides, project } from '../domain/ports'
import { INITIAL_EDGES, type NodeId, type WorkflowNode } from '../domain/types'

type Props = {
  nodes: WorkflowNode[]
  camera: Camera
  viewW: number
  viewH: number
  step: number
  running: boolean
  command: boolean
  reducedMotion: boolean
}

const NODE_ORDER: NodeId[] = INITIAL_EDGES.slice(0, 7).map((e) => e.from).concat('delivery')

/** DOM SVG overlay between the Three canvas and node cards: port pins + flowing dashed wires. */
export function WireLayer({ nodes, camera, viewW, viewH, step, running, command, reducedMotion }: Props) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const portSquares: { key: string; x: number; y: number; active: boolean; out: boolean }[] = []

  for (const node of nodes) {
    const inIds = INITIAL_EDGES.filter((e) => e.to === node.id)
    const outIds = INITIAL_EDGES.filter((e) => e.from === node.id)
    const inSide = inIds[0] ? portSides(byId.get(inIds[0].from)!, node, inIds[0].feedback).in : 'left'
    const outSide = outIds[0] ? portSides(node, byId.get(outIds[0].to)!, outIds[0].feedback).out : 'right'
    const inP = project(portPoint(node, inSide).pos, camera, viewW, viewH)
    const outP = project(portPoint(node, outSide).pos, camera, viewW, viewH)
    const index = NODE_ORDER.indexOf(node.id) + 1
    const active = (step > 0 && index <= step) || running
    portSquares.push({ key: `${node.id}-in`, x: inP.x, y: inP.y, active, out: false })
    portSquares.push({ key: `${node.id}-out`, x: outP.x, y: outP.y, active, out: true })
  }

  return (
    <svg
      className={`wire-layer${command ? ' command' : ''}${reducedMotion ? ' reduced' : ''}`}
      width={viewW}
      height={viewH}
      viewBox={`0 0 ${viewW} ${viewH}`}
      aria-hidden="true"
      data-testid="wire-layer"
    >
      {INITIAL_EDGES.map((edge, i) => {
        const from = byId.get(edge.from)
        const to = byId.get(edge.to)
        if (!from || !to) return null
        const wire = buildWire(from, to, edge, camera, viewW, viewH)
        const active = step > 0 && i < step
        const current = step > 0 && i === step - 1
        const cls = [
          'wire',
          edge.feedback ? 'wire-feedback' : '',
          active ? 'wire-active' : '',
          current ? 'wire-current' : '',
          running ? 'wire-running' : '',
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <g key={`${edge.from}-${edge.to}`} className={cls}>
            <path className="wire-track" d={wire.d} />
            <path className="wire-dash" d={wire.d} />
          </g>
        )
      })}
      {portSquares.map((p) => (
        <rect
          key={p.key}
          className={`port-pin${p.active ? ' active' : ''}${p.out ? ' out' : ' in'}`}
          x={p.x - 3.5}
          y={p.y - 3.5}
          width={7}
          height={7}
        />
      ))}
    </svg>
  )
}
