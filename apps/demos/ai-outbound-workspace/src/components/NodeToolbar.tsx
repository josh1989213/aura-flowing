import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  FileEdit,
  FileText,
  Gauge,
  GitBranch,
  Globe,
  Hand,
  Mail,
  MessagesSquare,
  Repeat,
  Send,
  ShieldAlert,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { categoryForNode, TOOLBAR_CATEGORIES, type LucideIconName, type ToolbarItem } from '../domain/toolbar'
import type { NodeId } from '../domain/types'

const ICONS: Record<LucideIconName, LucideIcon> = {
  Crosshair,
  Copy,
  UserCheck,
  Gauge,
  ShieldAlert,
  FileEdit,
  Hand,
  Send,
  Mail,
  MessagesSquare,
  FileText,
  Globe,
  Repeat,
  GitBranch,
}

type GhostState = {
  x: number
  y: number
  title: string
  icon: LucideIconName
}

type Props = {
  activeNode: NodeId | null
  onSelect: (id: NodeId) => void
  onClose?: () => void
  showClose?: boolean
  className?: string
  collapsed?: boolean
  onToggleCollapse?: () => void
  showCollapse?: boolean
}

export function NodeToolbar({
  activeNode,
  onSelect,
  onClose,
  showClose,
  className,
  collapsed = false,
  onToggleCollapse,
  showCollapse,
}: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'data-definition': true,
    'scoring-logic': false,
    'content-review': false,
    'tools-delivery': false,
  })
  const [hint, setHint] = useState<string | null>(null)
  const [ghost, setGhost] = useState<GhostState | null>(null)
  const dragRef = useRef<{
    item: ToolbarItem
    startX: number
    startY: number
    rect: DOMRect
    active: boolean
  } | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)
  const hintTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!activeNode) return
    const cat = categoryForNode(activeNode)
    if (!cat) return
    setExpanded((prev) => (prev[cat] ? prev : { ...prev, [cat]: true }))
  }, [activeNode])

  useEffect(() => () => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
  }, [])

  const showDemoHint = () => {
    setHint('Demo item — cannot be placed on canvas')
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHint(null), 3000)
  }

  const snapBack = (rect: DOMRect) => {
    const el = ghostRef.current
    if (!el) {
      setGhost(null)
      return
    }
    gsap.to(el, {
      x: rect.left + rect.width / 2 - 90,
      y: rect.top + rect.height / 2 - 18,
      opacity: 0,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: () => setGhost(null),
    })
  }

  const onDemoPointerDown = (e: React.PointerEvent<HTMLDivElement>, item: ToolbarItem) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    dragRef.current = { item, startX: e.clientX, startY: e.clientY, rect, active: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onDemoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
      drag.active = true
      setGhost({ x: e.clientX, y: e.clientY, title: drag.item.title, icon: drag.item.icon })
      return
    }
    if (drag.active) {
      setGhost({ x: e.clientX, y: e.clientY, title: drag.item.title, icon: drag.item.icon })
    }
  }

  const onDemoPointerUp = (cancelled: boolean) => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag || !drag.active) return
    if (cancelled) {
      setGhost(null)
      return
    }
    snapBack(drag.rect)
    showDemoHint()
  }

  const onRealSelect = (id: NodeId) => {
    onSelect(id)
    onClose?.()
  }

  const classes = ['node-toolbar']
  if (className) classes.push(className)
  if (collapsed) classes.push('collapsed')

  return (
    <aside className={classes.join(' ')} aria-label="Node toolbar">
      <div className="toolbar-head">
        <span className="toolbar-head-title">NODE TOOLBAR</span>
        {showCollapse && onToggleCollapse && (
          <button
            type="button"
            className="toolbar-collapse-button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand node toolbar' : 'Collapse node toolbar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand toolbar' : 'Collapse toolbar'}
          >
            {collapsed ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronLeft size={16} aria-hidden="true" />}
          </button>
        )}
        {showClose && onClose && (
          <button type="button" className="toolbar-close" onClick={onClose} aria-label="Close toolbar">
            ×
          </button>
        )}
      </div>
      <div className="toolbar-categories">
        {TOOLBAR_CATEGORIES.map((category, idx) => {
          const isOpen = Boolean(expanded[category.id])
          return (
            <section key={category.id} className="toolbar-category">
              {collapsed ? (
                <div className="toolbar-rail-group">
                  <span className="toolbar-rail-index">{String(idx + 1).padStart(2, '0')}</span>
                  {category.items.filter((i) => i.kind === 'real').map((item) => {
                    const Icon = ICONS[item.icon]
                    const isActive = activeNode === item.nodeId
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={isActive ? 'toolbar-rail-item active' : 'toolbar-rail-item'}
                        aria-pressed={isActive}
                        aria-label={item.title}
                        title={item.title}
                        onClick={() => onRealSelect(item.nodeId!)}
                        data-rail-node={item.nodeId}
                      >
                        <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="toolbar-icon" />
                      </button>
                    )
                  })}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className={isOpen ? 'toolbar-category-head open' : 'toolbar-category-head'}
                    aria-expanded={isOpen}
                    onClick={() => setExpanded((prev) => ({ ...prev, [category.id]: !prev[category.id] }))}
                  >
                    <span className="toolbar-category-index">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="toolbar-category-title">{category.title}</span>
                    <span className="toolbar-category-chevron" aria-hidden="true">▾</span>
                  </button>
                  {isOpen && (
                    <div className="toolbar-items">
                      {category.items.map((item) => {
                        const Icon = ICONS[item.icon]
                        if (item.kind === 'real' && item.nodeId) {
                          const isActive = activeNode === item.nodeId
                          return (
                            <button
                              key={item.key}
                              type="button"
                              className={isActive ? 'toolbar-item real active' : 'toolbar-item real'}
                              aria-pressed={isActive}
                              onClick={() => onRealSelect(item.nodeId!)}
                              data-toolbar-item={item.key}
                              data-node-id={item.nodeId}
                            >
                              <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="toolbar-icon" />
                              <span className="toolbar-item-text">
                                <span className="toolbar-item-title">{item.title}</span>
                                <span className="toolbar-item-sub">{item.subtitle}</span>
                              </span>
                            </button>
                          )
                        }
                        return (
                          <div
                            key={item.key}
                            className="toolbar-item demo"
                            role="presentation"
                            aria-disabled="true"
                            aria-label={`${item.title} — demo item, cannot be placed on canvas`}
                            tabIndex={-1}
                            data-toolbar-item={item.key}
                            onPointerDown={(e) => onDemoPointerDown(e, item)}
                            onPointerMove={onDemoPointerMove}
                            onPointerUp={() => onDemoPointerUp(false)}
                            onPointerCancel={() => onDemoPointerUp(true)}
                          >
                            <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="toolbar-icon" />
                            <span className="toolbar-item-text">
                              <span className="toolbar-item-title">{item.title}</span>
                              <span className="toolbar-item-sub">{item.subtitle}</span>
                            </span>
                            <span className="toolbar-demo-badge" aria-hidden="true">DEMO</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </section>
          )
        })}
      </div>
      {hint && <div className="toolbar-hint" role="status" aria-live="polite">{hint}</div>}
      {ghost && (
        <div
          ref={ghostRef}
          className="toolbar-ghost"
          role="presentation"
          aria-hidden="true"
          style={{ left: ghost.x - 90, top: ghost.y - 18 }}
        >
          {(() => {
            const Icon = ICONS[ghost.icon]
            return <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="toolbar-icon" />
          })()}
          <span>{ghost.title}</span>
          <span className="toolbar-demo-badge">DEMO</span>
        </div>
      )}
    </aside>
  )
}
