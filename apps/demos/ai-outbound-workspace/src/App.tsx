import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { Wrench } from 'lucide-react'
import { DATASET } from './data/accounts'
import { buildDraft, markSent, reviseDraft, skipDraft, approveDraft } from './domain/drafts'
import { scoreAccounts } from './domain/scoring'
import { buildTerminalLines } from './domain/terminal'
import { suppressAccounts } from './domain/suppression'
import { clampCamera, cameraForNode as cameraForAvailableNode, panCamera, toViewportPoint, zoomCamera, type AvailableRect, type Camera, type Point } from './domain/camera'
import { zoomFromSlider } from './domain/floating'
import { decisionCardFor, type DecisionCard } from './domain/decision-card'
import { buildReport, snapshotOf, type ReportSnapshot } from './domain/reports'
import {
  INITIAL_EDGES,
  INITIAL_NODES,
  INITIAL_PARAMS,
  type ApprovalAction,
  type Draft,
  type MobileTab,
  type NodeId,
  type Params,
  type WorkflowNode,
} from './domain/types'
import { CommandOverview } from './components/CommandOverview'
import { DecisionFlipCard } from './components/DecisionFlipCard'
import { EntranceOverlay } from './components/EntranceOverlay'
import { Inspector } from './components/Inspector'
import { MobileTabs } from './components/MobileTabs'
import { NodeCard } from './components/NodeCard'
import { NodeToolbar } from './components/NodeToolbar'
import { ReportsView } from './components/ReportsView'
import { TerminalDrawer } from './components/TerminalDrawer'
import { TopBar, type WorkspaceView } from './components/TopBar'
import { ZoomControls } from './components/ZoomControls'
import { SpaceLayer } from './scene/SpaceLayer'
import { SpaceStatic } from './scene/SpaceStatic'
import { WireLayer } from './scene/WireLayer'

const query = new URLSearchParams(window.location.search)
const PREVIEW = query.get('preview') === '1'
const REDUCED_MOTION =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SKIP_ENTRANCE = PREVIEW || REDUCED_MOTION
const SVG_ONLY = query.get('svg') === '1'
const RUN_ID = 'RUN-0042'
const NODE_ORDER: NodeId[] = INITIAL_EDGES.slice(0, 7).map((e) => e.from).concat('delivery')

const DESKTOP_TOOLBAR_W = 232
const COLLAPSED_TOOLBAR_W = 56
const TOPBAR_H = 52
const INSPECTOR_W = 300
const TERMINAL_H = 168
const MOBILE_TABS_H = 48

function cameraForNode(node: WorkflowNode, rect: AvailableRect, zoom: number, viewW: number, viewH: number): Camera {
  return cameraForAvailableNode(node, rect, zoom, { width: viewW, height: viewH })
}

export function App() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('canvas')
  const [nodes, setNodes] = useState<WorkflowNode[]>(INITIAL_NODES)
  const [params, setParams] = useState<Params>(INITIAL_PARAMS)
  const [camera, setCamera] = useState<Camera>(() =>
    clampCamera({ panX: -720, panY: -220, zoom: 0.68 })
  )
  const [activeNode, setActiveNode] = useState<NodeId | null>(null)
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(false)
  const [gateOpen, setGateOpen] = useState(false)
  const [approvalAction, setApprovalAction] = useState<ApprovalAction | null>(null)
  const [decisionCard, setDecisionCard] = useState<DecisionCard | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [terminalCollapsed, setTerminalCollapsed] = useState(false)
  const [entranceDone, setEntranceDone] = useState(SKIP_ENTRANCE)
  const [spaceReady, setSpaceReady] = useState(false)
  const [spaceFailed, setSpaceFailed] = useState(false)
  const [draggingNode, setDraggingNode] = useState(false)
  const [view, setView] = useState({ w: 1024, h: 700 })
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)
  const [tablet, setTablet] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1024)
  const [runCount, setRunCount] = useState(0)
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('command')
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false)
  const [prevSnapshot, setPrevSnapshot] = useState<ReportSnapshot | null>(null)
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false)
  const [inspectorDismissed, setInspectorDismissed] = useState(false)
  const [statsExpanded, setStatsExpanded] = useState(false)

  const viewportRef = useRef<HTMLDivElement | null>(null)
  const readySent = useRef(false)
  const dragRef = useRef<Point | null>(null)
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchRef = useRef<{ distance: number; anchor: Point } | null>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const cameraProxy = useRef({ panX: camera.panX, panY: camera.panY, zoom: camera.zoom })
  const paramsRef = useRef(params)
  const stepRef = useRef(0)
  paramsRef.current = params
  stepRef.current = step

  const computed = useMemo(() => {
    const scored = scoreAccounts(DATASET.accounts, params)
    const { kept, blocked } = suppressAccounts(scored)
    const top = kept[0] ?? scored[0]
    return { scored, kept, blocked, top }
  }, [params])

  const report = useMemo(
    () =>
      buildReport({
        rawCount: DATASET.rawCount,
        uniqueCount: DATASET.uniqueCount,
        scored: computed.scored,
        kept: computed.kept,
        blocked: computed.blocked,
        draft,
        threshold: params.threshold,
      }),
    [computed, draft, params.threshold]
  )

  const stageLines = useMemo(
    () =>
      buildTerminalLines({
        runId: `${RUN_ID}.${runCount + 1}`,
        rawCount: DATASET.rawCount,
        uniqueCount: DATASET.uniqueCount,
        qualifiedCount: computed.kept.length,
        blockedCount: computed.blocked.length,
        activeNode: activeNode ?? 'icp',
        company: computed.top.account.company,
        score: computed.top.total,
        breakdown: computed.top.breakdown,
      }),
    [computed, activeNode, runCount]
  )

  const visibleLines = useMemo(() => {
    if (REDUCED_MOTION) return stageLines
    return stageLines.slice(0, Math.max(1, step + 1))
  }, [stageLines, step])

  // First meaningful DOM frame → ready, never waiting for Three.js or entrance.
  useLayoutEffect(() => {
    if (readySent.current) return
    readySent.current = true
    window.parent?.postMessage({ type: 'ready' }, '*')
  }, [])

  // ResizeObserver with rAF throttle.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    let raf = 0
    const measure = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) setView({ w: rect.width, h: rect.height })
      })
    }
    measure()
    const ro = new ResizeObserver(() => {
      setNarrow(window.innerWidth < 768)
      setTablet(window.innerWidth >= 768 && window.innerWidth < 1024)
      measure()
    })
    ro.observe(document.body)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  // Close drawer / dismiss inspector on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToolsDrawerOpen(false)
        setInspectorDismissed(true)
        setStatsExpanded(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Visibility: pause GSAP timeline on hidden tab.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) tlRef.current?.pause()
      else if (running && !gateOpen) tlRef.current?.resume()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [running, gateOpen])

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      tlRef.current?.kill()
      tlRef.current = null
    }
  }, [])

  const availableRect = useMemo<AvailableRect>(() => {
    const toolbarW = narrow || tablet ? 0 : toolbarCollapsed ? COLLAPSED_TOOLBAR_W : DESKTOP_TOOLBAR_W
    const inspectorW = narrow || tablet || inspectorDismissed ? 0 : INSPECTOR_W + 12
    const terminalH = narrow
      ? MOBILE_TABS_H
      : workspaceView === 'reports'
        ? 0
        : terminalCollapsed
          ? 32
          : TERMINAL_H
    return {
      left: toolbarW + 16,
      right: Math.max(toolbarW + 32, view.w - inspectorW - 16),
      top: TOPBAR_H + 16,
      bottom: Math.max(TOPBAR_H + 32, view.h - terminalH - 16),
    }
  }, [narrow, tablet, toolbarCollapsed, inspectorDismissed, terminalCollapsed, view, workspaceView])

  const flyToNode = useCallback(
    (id: NodeId, duration = 0.6) => {
      const node = nodes.find((n) => n.id === id)
      if (!node) return
      const target = cameraForNode(node, availableRect, view.w < 768 ? 0.75 : 0.9, view.w, view.h)
      tlRef.current?.kill()
      cameraProxy.current = { ...camera }
      const tl = gsap.timeline({
        onUpdate: () =>
          setCamera({
            panX: cameraProxy.current.panX,
            panY: cameraProxy.current.panY,
            zoom: cameraProxy.current.zoom,
          }),
      })
      tl.to(cameraProxy.current, { ...target, duration: REDUCED_MOTION ? 0 : duration, ease: 'power2.out' })
      tlRef.current = tl
    },
    [camera, nodes, availableRect, view]
  )

  const zoomAt = useCallback(
    (factor: number, anchorX: number, anchorY: number) => {
      tlRef.current?.kill()
      setCamera((c) => zoomCamera(c, factor, anchorX, anchorY, view.w, view.h))
    },
    [view]
  )

  const locateNode = useCallback(
    (id: NodeId) => {
      setWorkspaceView('command')
      setActiveNode(id)
      setInspectorDismissed(false)
      setToolsDrawerOpen(false)
      setStatsExpanded(false)
      setMobileTab('canvas')
      flyToNode(id, 0.45)
    },
    [flyToNode]
  )

  const runPipeline = useCallback(() => {
    setPrevSnapshot((prev) => prev ?? snapshotOf(report))
    tlRef.current?.kill()
    setRunning(true)
    setGateOpen(false)
    setApprovalAction(null)
    setDecisionCard(null)
    setStep(1)
    setActiveNode(NODE_ORDER[0])
    setInspectorDismissed(false)
    setDraft(null)
    setRunCount((c) => c + 1)

    if (REDUCED_MOTION) {
      setStep(NODE_ORDER.length)
      setActiveNode('approval')
      setGateOpen(true)
      setDraft(buildDraft(computed.top.account, paramsRef.current.tone, false))
      setRunning(false)
      window.setTimeout(() => document.getElementById('approval-approve')?.focus(), 0)
      return
    }

    const state = { index: 1 }
    const tl = gsap.timeline({
      onUpdate: () => {
        const idx = Math.max(1, Math.min(NODE_ORDER.length, Math.round(state.index)))
        setStep(idx)
        setActiveNode(NODE_ORDER[idx - 1])
        setInspectorDismissed(false)
      },
      onComplete: () => {
        setRunning(false)
        setGateOpen(true)
        setDraft(buildDraft(computed.top.account, paramsRef.current.tone, false))
        window.setTimeout(() => document.getElementById('approval-approve')?.focus(), REDUCED_MOTION ? 0 : 320)
      },
    })
    // Steps 1..6 then stop at Human Approval (index 7) for the gate.
    tl.to(state, { index: 7, duration: 3.3, ease: 'none' })
    tlRef.current = tl
  }, [computed.top.account, report])

  const onApproval = useCallback(
    (action: ApprovalAction) => {
      if (!gateOpen || !draft) return
      setApprovalAction(action)
      setGateOpen(false)
      let next = draft
      if (action === 'approve') next = markSent(approveDraft(draft))
      else if (action === 'revise') next = reviseDraft(draft, paramsRef.current.tone, computed.top.account)
      else next = skipDraft(draft)
      setDraft(next)
      setDecisionCard(decisionCardFor(action, next, `${RUN_ID}.${runCount + 1}`))
      setPrevSnapshot(snapshotOf(report))
      setStep(NODE_ORDER.length)
      setActiveNode('delivery')
      setInspectorDismissed(false)
      setMobileTab('canvas')
      flyToNode('delivery', 0.45)
    },
    [gateOpen, draft, computed.top.account, flyToNode, runCount, report]
  )

  const onDone = useCallback(() => setEntranceDone(true), [])

  const onViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.node-card, button, a, input, select')) return
    setInspectorDismissed(true)
    setStatsExpanded(false)
    const rect = e.currentTarget.getBoundingClientRect()
    const pt = toViewportPoint({ x: e.clientX, y: e.clientY }, rect)
    pointersRef.current.set(e.pointerId, pt)
    e.currentTarget.setPointerCapture(e.pointerId)
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()]
      pinchRef.current = {
        distance: Math.hypot(b.x - a.x, b.y - a.y),
        anchor: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      }
      dragRef.current = null
      return
    }
    if (pointersRef.current.size === 1) dragRef.current = pt
  }
  const onViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const pt = toViewportPoint({ x: e.clientX, y: e.clientY }, rect)
    if (!pointersRef.current.has(e.pointerId)) return
    pointersRef.current.set(e.pointerId, pt)
    if (pointersRef.current.size >= 2) {
      const [p1, p2] = [...pointersRef.current.values()]
      const distance = Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y))
      const anchor = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
      const pinch = pinchRef.current
      if (pinch) {
        zoomAt(distance / Math.max(1, pinch.distance), anchor.x, anchor.y)
      }
      pinchRef.current = { distance, anchor }
      return
    }
    const drag = dragRef.current
    if (!drag) return
    const dx = pt.x - drag.x
    const dy = pt.y - drag.y
    dragRef.current = pt
    setCamera((c) => panCamera(c, dx, dy))
  }
  const onViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 1) {
      dragRef.current = [...pointersRef.current.values()][0]
    } else if (pointersRef.current.size === 0) {
      dragRef.current = null
    }
  }

  const zoomTo = useCallback(
    (nextZoom: number) => {
      tlRef.current?.kill()
      setCamera((c) => zoomCamera(c, nextZoom / c.zoom, view.w / 2, view.h / 2, view.w, view.h))
    },
    [view]
  )

  const fitView = useCallback(() => {
    tlRef.current?.kill()
    setCamera(
      clampCamera(
        { panX: -(INITIAL_NODES[0].x + 820), panY: -300, zoom: view.w < 768 ? 0.6 : 0.68 }
      )
    )
  }, [view])

  // Keyboard zoom shortcuts (+ / - / 0) while canvas is visible.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        zoomAt(1.2, view.w / 2, view.h / 2)
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        zoomAt(1 / 1.2, view.w / 2, view.h / 2)
      } else if (e.key === '0') {
        e.preventDefault()
        fitView()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomAt, fitView, view])

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const anchor = toViewportPoint({ x: e.clientX, y: e.clientY }, e.currentTarget.getBoundingClientRect())
    zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, anchor.x, anchor.y)
  }

  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.node-card, button, a')) return
    const anchor = toViewportPoint({ x: e.clientX, y: e.clientY }, e.currentTarget.getBoundingClientRect())
    zoomAt(1.2, anchor.x, anchor.y)
  }

  const onMoveNode = (id: NodeId, center: Point) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, x: center.x - n.w / 2, y: center.y - n.h / 2 } : n))
    )
  }

  // ?preview=1 auto-loops the Run for 3s card video capture.
  useEffect(() => {
    if (!PREVIEW || !entranceDone) return
    runPipeline()
  }, [PREVIEW, entranceDone, runPipeline])

  const currentNode = nodes.find((n) => n.id === activeNode) ?? INITIAL_NODES[0]
  const currentStep = NODE_ORDER.indexOf(currentNode.id) + 1
  const inspectorStage = {
    nodeId: currentNode.id,
    step,
    reached: Boolean(activeNode) && step >= currentStep,
    gateOpen,
    hasDraft: draft !== null,
    decision: approvalAction,
  }
  const decisionBadge = approvalAction
    ? decisionCardFor(approvalAction, draft ?? {
        accountId: 'a1', company: computed.top.account.company, tone: params.tone, version: 1,
        subject: '', body: '', evidenceSentence: '', blocked: false, status: 'pending',
      }, `${RUN_ID}.${runCount + 1}`).badge
    : ''

  const showCanvas = narrow ? mobileTab === 'canvas' : true
  const showInspect = narrow ? mobileTab === 'inspect' : !inspectorDismissed
  const showLogs = narrow ? mobileTab === 'logs' : true
  const showReports = workspaceView === 'reports' && showCanvas

  const onApprovalPending = useCallback(() => {
    locateNode('approval')
    if (narrow) setMobileTab('inspect')
    if (gateOpen) {
      window.setTimeout(() => document.getElementById('approval-approve')?.focus(), REDUCED_MOTION ? 0 : 260)
    }
  }, [locateNode, narrow, gateOpen])

  return (
    <div className={toolbarCollapsed ? 'command-mode app-root toolbar-collapsed' : 'command-mode app-root'}>
      <TopBar
        onRun={runPipeline}
        running={running}
        runId={`${RUN_ID}.${runCount + 1}`}
        gateOpen={gateOpen}
        onApprovalPending={onApprovalPending}
        view={workspaceView}
        onViewChange={setWorkspaceView}
      />
      {!narrow && !tablet && (
        <NodeToolbar
          activeNode={activeNode}
          onSelect={locateNode}
          className="side-node-toolbar"
          collapsed={toolbarCollapsed}
          onToggleCollapse={() => setToolbarCollapsed((c) => !c)}
          showCollapse
        />
      )}

      {showReports && (
        <div className="reports-shell" data-testid="reports-shell">
          <ReportsView
            report={report}
            prevSnapshot={prevSnapshot}
            reducedMotion={REDUCED_MOTION}
            onJump={locateNode}
            params={params}
            onChange={setParams}
          />
        </div>
      )}

      <div
        ref={viewportRef}
        className={dragRef.current || draggingNode ? 'canvas-viewport dragging' : 'canvas-viewport'}
        style={{ display: showCanvas && !showReports ? undefined : 'none', background: 'var(--navy)' }}
        onPointerDown={onViewportPointerDown}
        onPointerMove={onViewportPointerMove}
        onPointerUp={onViewportPointerUp}
        onPointerCancel={onViewportPointerUp}
        onWheel={onWheel}
        onDoubleClick={onDoubleClick}
      >
        <div
          className={
            spaceFailed || REDUCED_MOTION || SVG_ONLY
              ? 'canvas-layer svg-fallback'
              : 'canvas-layer'
          }
          style={
            spaceFailed || REDUCED_MOTION || SVG_ONLY
              ? {
                  backgroundSize: `${24 * camera.zoom}px ${24 * camera.zoom}px, ${24 * camera.zoom}px ${24 * camera.zoom}px, ${120 * camera.zoom}px ${120 * camera.zoom}px, ${120 * camera.zoom}px ${120 * camera.zoom}px`,
                  backgroundPosition: `${view.w / 2 + camera.panX * camera.zoom}px ${view.h / 2 + camera.panY * camera.zoom}px`,
                }
              : undefined
          }
        >
          <div className="canvas-minor-grid" />
          <div className="canvas-major-grid" />
        </div>
        <CommandOverview
          flowCount={computed.kept.length}
          pendingCount={gateOpen ? 1 : 0}
          blockedCount={computed.blocked.length}
          compact={narrow}
          expanded={statsExpanded}
          onToggleExpanded={() => setStatsExpanded((v) => !v)}
          onJump={locateNode}
        />
      {!REDUCED_MOTION && !SVG_ONLY && (
          <SpaceLayer
            enabled
            camera={camera}
            viewW={view.w}
            viewH={view.h}
            nodes={nodes}
            accounts={computed.scored}
            activeNode={activeNode}
            running={running}
            onReady={() => setSpaceReady(true)}
            onFail={() => setSpaceFailed(true)}
          />
        )}
        <WireLayer
          nodes={nodes}
          camera={camera}
          viewW={view.w}
          viewH={view.h}
          step={step}
          running={running}
          command={true}
          reducedMotion={REDUCED_MOTION}
        />
        {(REDUCED_MOTION || SVG_ONLY || spaceFailed) && (
          <div className={spaceReady && !spaceFailed ? 'space-layer visible' : 'space-layer'}>
            <SpaceStatic
              camera={camera}
              viewW={view.w}
              viewH={view.h}
              activeNode={activeNode}
              onNodeClick={locateNode}
              nodes={nodes}
            />
          </div>
        )}
        <div className="node-layer">
          {nodes.map((n) => (
            <NodeCard
              key={n.id}
              node={n}
              camera={camera}
              viewW={view.w}
              viewH={view.h}
              stepIndex={NODE_ORDER.indexOf(n.id) + 1}
              active={activeNode === n.id}
              gateActive={gateOpen && n.id === 'approval'}
              selected={activeNode === n.id}
              reducedMotion={REDUCED_MOTION}
              onSelect={(id) => {
                setActiveNode(id)
                setInspectorDismissed(false)
              }}
              onMove={onMoveNode}
              onDragState={setDraggingNode}
            />
          ))}
        </div>
      </div>

      <div className="blueprint-stamp" data-testid="blueprint-stamp">
        <div>SIGNALDESK · {`${RUN_ID}.${runCount + 1}`}</div>
        <div className="stamp-disclaimer">Fictional product demo · no real data</div>
      </div>

      {showInspect && (
        <Inspector
          onClose={() => setInspectorDismissed(true)}
          nodeCode={currentNode.code}
          nodeTitle={currentNode.title}
          nodeSubtitle={currentNode.subtitle}
          stage={inspectorStage}
          params={params}
          onChange={setParams}
          topAccount={computed.top}
          activeDraft={draft}
          score={computed.top.total}
          breakdown={computed.top.breakdown}
          account={computed.top.account}
          keptCount={computed.kept.length}
          blockedCount={computed.blocked.length}
          decisionBadge={decisionBadge}
          onApproval={onApproval}
        />
      )}

      <div style={{ display: showLogs ? undefined : 'none' }}>
        <TerminalDrawer
          lines={visibleLines}
          collapsed={terminalCollapsed}
          onToggle={() => setTerminalCollapsed((c) => !c)}
          onLocate={locateNode}
        />
      </div>

      <ZoomControls
        zoom={camera.zoom}
        onZoomTo={(slider) => zoomTo(zoomFromSlider(slider))}
        onFit={fitView}
        canvasRef={viewportRef}
        initial={{ x: 12, y: Math.max(8, view.h - 216) }}
      />
      <button type="button" className="mobile-fit-button" onClick={fitView} aria-label="Fit canvas">
        Fit
      </button>

      <button
        type="button"
        className="mobile-tool-handle"
        onClick={() => setToolsDrawerOpen(true)}
        aria-label="Open node toolbar"
      >
        <Wrench size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>Tools</span>
      </button>

      {toolsDrawerOpen && (narrow || tablet) && (
        <>
          <button
            type="button"
            className="toolbar-scrim"
            aria-label="Close toolbar"
            onClick={() => setToolsDrawerOpen(false)}
          />
          <div className={narrow ? 'toolbar-drawer mobile' : 'toolbar-drawer tablet'}>
            <NodeToolbar
              activeNode={activeNode}
              onSelect={locateNode}
              onClose={() => setToolsDrawerOpen(false)}
              showClose
            />
          </div>
        </>
      )}

      <DecisionFlipCard card={decisionCard} onDone={() => setDecisionCard(null)} />

      <MobileTabs active={mobileTab} onChange={setMobileTab} />

      {!entranceDone && <EntranceOverlay skip={SKIP_ENTRANCE} onDone={onDone} />}
    </div>
  )
}

void INITIAL_EDGES
void SVG_ONLY
