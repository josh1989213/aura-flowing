import type { TerminalLine } from '../domain/types'

type Props = {
  lines: TerminalLine[]
  collapsed: boolean
  onToggle: () => void
  onLocate: (node: TerminalLine['node']) => void
}

const MAX_LINES = 18

export function TerminalDrawer({ lines, collapsed, onToggle, onLocate }: Props) {
  const visible = lines.slice(-MAX_LINES)
  const hidden = lines.length - visible.length
  return (
    <section className={`terminal-drawer${collapsed ? ' collapsed' : ''}`} aria-label="Run terminal">
      <div className="terminal-header">
        <span>TERMINAL · SIGNALDESK</span>
        <span>{lines.length} events</span>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed}>
          {collapsed ? 'Expand ▲' : 'Collapse ▼'}
        </button>
      </div>
      {!collapsed && (
        <div className="terminal-lines">
          {hidden > 0 && <div className="terminal-line">＋{hidden} earlier events</div>}
          {visible.map((line) => (
            <button
              key={line.id}
              type="button"
              className={`terminal-line ${line.level}`}
              onClick={() => onLocate(line.node)}
              title={`Locate ${line.node}`}
            >
              <span className="ts">{line.ts}</span>
              <span className="node-tag">{line.node.toUpperCase()}</span>
              <span>{line.text}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
