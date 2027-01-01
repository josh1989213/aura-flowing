import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { BarChart3, Filter, GitMerge, Layers, SlidersHorizontal } from 'lucide-react'
import { diffReports, type ReportData, type ReportSnapshot } from '../domain/reports'
import type { NodeId, Params } from '../domain/types'

type Props = {
  report: ReportData
  prevSnapshot: ReportSnapshot | null
  reducedMotion: boolean
  onJump: (node: NodeId) => void
  params: Params
  onChange: (next: Params) => void
}

const REASON_LABELS: Record<string, string> = {
  unsubscribe: 'Unsubscribe',
  do_not_contact: 'Do not contact',
  compliance_flag: 'Compliance flag',
  risk_gate: 'Risk gate',
  below_threshold: 'Below threshold',
}

type Control = {
  key: 'threshold' | 'fitWeight' | 'intentWeight' | 'timingWeight' | 'accessWeight'
  label: string
  min: number
  max: number
  read: (p: Params) => number
  write: (p: Params, v: number) => Params
  format: (v: number) => string
}

const CONTROLS: Control[] = [
  {
    key: 'threshold',
    label: 'Qualified threshold',
    min: 30,
    max: 95,
    read: (p) => p.threshold,
    write: (p, v) => ({ ...p, threshold: v }),
    format: (v) => String(Math.round(v)),
  },
  {
    key: 'fitWeight',
    label: 'Fit weight',
    min: 0,
    max: 100,
    read: (p) => Math.round(p.fitWeight * 100),
    write: (p, v) => ({ ...p, fitWeight: v / 100 }),
    format: (v) => `${Math.round(v)}%`,
  },
  {
    key: 'intentWeight',
    label: 'Intent weight',
    min: 0,
    max: 100,
    read: (p) => Math.round(p.intentWeight * 100),
    write: (p, v) => ({ ...p, intentWeight: v / 100 }),
    format: (v) => `${Math.round(v)}%`,
  },
  {
    key: 'timingWeight',
    label: 'Timing weight',
    min: 0,
    max: 100,
    read: (p) => Math.round(p.timingWeight * 100),
    write: (p, v) => ({ ...p, timingWeight: v / 100 }),
    format: (v) => `${Math.round(v)}%`,
  },
  {
    key: 'accessWeight',
    label: 'Access weight',
    min: 0,
    max: 100,
    read: (p) => Math.round(p.accessWeight * 100),
    write: (p, v) => ({ ...p, accessWeight: v / 100 }),
    format: (v) => `${Math.round(v)}%`,
  },
]

export function ReportsView({ report, prevSnapshot, reducedMotion, onJump, params, onChange }: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const diff = diffReports(prevSnapshot, report)
  const maxFunnel = Math.max(1, report.funnel[0].value)
  const maxBin = Math.max(1, ...report.histogram.map((b) => b.count))
  const maxReason = Math.max(1, ...Object.values(report.suppressionBreakdown))
  const sortedReasons = useMemo(
    () => Object.entries(report.suppressionBreakdown).sort((a, b) => b[1] - a[1]),
    [report.suppressionBreakdown]
  )

  // Entrance stagger only on first mount.
  useEffect(() => {
    if (reducedMotion) return
    const el = rootRef.current
    if (!el) return
    const bars = el.querySelectorAll<HTMLElement>('.report-bar-fill')
    const tween = gsap.fromTo(
      bars,
      { scaleX: 0, opacity: 0.3 },
      { scaleX: 1, opacity: 1, duration: 0.3, stagger: 0.04, ease: 'power2.out', transformOrigin: 'left center' }
    )
    return () => {
      tween.kill()
    }
  }, [reducedMotion])

  // Live parameter theater: tween bars, numbers, histogram and threshold marker on every report change.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const funnelBars = Array.from(el.querySelectorAll<HTMLElement>('[data-funnel-stage] .report-bar-fill'))
    const funnelValues = Array.from(el.querySelectorAll<HTMLElement>('[data-funnel-stage] .report-funnel-value'))
    const funnelLosses = Array.from(el.querySelectorAll<HTMLElement>('[data-funnel-stage] .report-funnel-loss'))
    const reasonBars = Array.from(el.querySelectorAll<HTMLElement>('[data-suppression-reason] .report-bar-fill'))
    const reasonCounts = Array.from(el.querySelectorAll<HTMLElement>('[data-suppression-reason] .report-reason-count'))
    const histBars = Array.from(el.querySelectorAll<SVGRectElement>('[data-histogram-bin]'))
    const thresholdLine = el.querySelector<SVGLineElement>('[data-testid="threshold-marker"]')
    const thresholdLabel = el.querySelector<SVGTextElement>('[data-threshold-label]')

    const apply = () => {
      funnelBars.forEach((bar, i) => {
        const stage = report.funnel[i]
        if (!stage) return
        bar.style.width = `${(stage.value / maxFunnel) * 100}%`
        const num = funnelValues[i]
        if (num) num.textContent = String(Math.round(Number(num.dataset.value ?? stage.value)))
        const loss = funnelLosses[i]
        if (loss) loss.textContent = stage.key === 'raw' ? '—' : `−${Math.round(Number(loss.dataset.value ?? stage.lost))}`
      })
      reasonBars.forEach((bar, i) => {
        const entry = sortedReasons[i]
        if (!entry) return
        bar.style.width = `${(Number(bar.dataset.value ?? entry[1]) / maxReason) * 100}%`
        const count = reasonCounts[i]
        if (count) count.textContent = String(Math.round(Number(count.dataset.value ?? entry[1])))
      })
      histBars.forEach((bar) => {
        const target = Number(bar.dataset.target ?? 0)
        const h = (target / maxBin) * 100
        bar.setAttribute('y', String(110 - h))
        bar.setAttribute('height', String(h))
      })
      if (thresholdLine) {
        const x = (Number(thresholdLine.dataset.value ?? report.threshold) / 100) * 320
        thresholdLine.setAttribute('x1', String(x))
        thresholdLine.setAttribute('x2', String(x))
      }
      if (thresholdLabel) {
        const v = Number(thresholdLabel.dataset.value ?? report.threshold)
        thresholdLabel.textContent = String(Math.round(v))
        thresholdLabel.setAttribute('x', String(Math.min(300, (v / 100) * 320 + 4)))
      }
    }

    if (reducedMotion) {
      funnelBars.forEach((bar, i) => {
        const stage = report.funnel[i]
        if (stage) bar.style.width = `${(stage.value / maxFunnel) * 100}%`
        const num = funnelValues[i]
        if (num && stage) { num.dataset.value = String(stage.value); num.textContent = String(stage.value) }
        const loss = funnelLosses[i]
        if (loss && stage) {
          loss.dataset.value = String(stage.lost)
          loss.textContent = stage.key === 'raw' ? '—' : `−${stage.lost}`
        }
      })
      reasonBars.forEach((bar, i) => {
        const entry = sortedReasons[i]
        if (!entry) return
        bar.dataset.value = String(entry[1])
        bar.style.width = `${(entry[1] / maxReason) * 100}%`
        const count = reasonCounts[i]
        if (count) { count.dataset.value = String(entry[1]); count.textContent = String(entry[1]) }
      })
      histBars.forEach((bar) => {
        const bin = report.histogram.find((b) => String(b.from) === bar.getAttribute('data-histogram-bin'))
        const h = ((bin?.count ?? 0) / maxBin) * 100
        bar.dataset.target = String(bin?.count ?? 0)
        bar.setAttribute('y', String(110 - h))
        bar.setAttribute('height', String(h))
      })
      if (thresholdLine) {
        thresholdLine.dataset.value = String(report.threshold)
        const x = (report.threshold / 100) * 320
        thresholdLine.setAttribute('x1', String(x))
        thresholdLine.setAttribute('x2', String(x))
      }
      if (thresholdLabel) {
        thresholdLabel.dataset.value = String(report.threshold)
        thresholdLabel.textContent = String(report.threshold)
        thresholdLabel.setAttribute('x', String(Math.min(300, (report.threshold / 100) * 320 + 4)))
      }
      return
    }

    const proxies: Record<string, { value: number }> = {}
    const tweens: gsap.core.Tween[] = []

    funnelBars.forEach((bar, i) => {
      const stage = report.funnel[i]
      if (!stage) return
      const target = (stage.value / maxFunnel) * 100
      const current = Number.parseFloat(bar.style.width) || target
      tweens.push(gsap.to({ p: current }, {
        p: target,
        duration: 0.34,
        ease: 'power2.out',
        onUpdate() { bar.style.width = `${this.targets()[0].p}%` },
      }))

      const num = funnelValues[i]
      if (num) {
        const key = `funnel-val-${stage.key}`
        const proxy = proxies[key] ?? { value: Number(num.dataset.value ?? stage.value) }
        proxies[key] = proxy
        num.dataset.value = String(stage.value)
        tweens.push(gsap.to(proxy, {
          value: stage.value,
          duration: 0.34,
          ease: 'power2.out',
          onUpdate() { num.textContent = String(Math.round(proxy.value)) },
        }))
      }

      const loss = funnelLosses[i]
      if (loss && stage.key !== 'raw') {
        const key = `funnel-loss-${stage.key}`
        const proxy = proxies[key] ?? { value: Number(loss.dataset.value ?? stage.lost) }
        proxies[key] = proxy
        loss.dataset.value = String(stage.lost)
        tweens.push(gsap.to(proxy, {
          value: stage.lost,
          duration: 0.34,
          ease: 'power2.out',
          onUpdate() { loss.textContent = `−${Math.round(proxy.value)}` },
        }))
      }
    })

    reasonBars.forEach((bar, i) => {
      const entry = sortedReasons[i]
      if (!entry) return
      const target = (entry[1] / maxReason) * 100
      const current = Number.parseFloat(bar.style.width) || target
      tweens.push(gsap.to({ p: current }, {
        p: target,
        duration: 0.34,
        ease: 'power2.out',
        onUpdate() { bar.style.width = `${this.targets()[0].p}%` },
      }))

      const count = reasonCounts[i]
      if (count) {
        const key = `reason-${entry[0]}`
        const proxy = proxies[key] ?? { value: Number(count.dataset.value ?? entry[1]) }
        proxies[key] = proxy
        count.dataset.value = String(entry[1])
        tweens.push(gsap.to(proxy, {
          value: entry[1],
          duration: 0.34,
          ease: 'power2.out',
          onUpdate() { count.textContent = String(Math.round(proxy.value)) },
        }))
      }
    })

    histBars.forEach((bar) => {
      const bin = report.histogram.find((b) => String(b.from) === bar.getAttribute('data-histogram-bin'))
      const target = bin?.count ?? 0
      bar.dataset.target = String(target)
      const current = Number(bar.dataset.current ?? target)
      const proxy = { value: current }
      tweens.push(gsap.to(proxy, {
        value: target,
        duration: 0.34,
        ease: 'power2.out',
        onUpdate() {
          const h = (proxy.value / maxBin) * 100
          bar.setAttribute('y', String(110 - h))
          bar.setAttribute('height', String(h))
          bar.dataset.current = String(proxy.value)
        },
      }))
    })

    if (thresholdLine) {
      const current = Number(thresholdLine.dataset.value ?? report.threshold)
      thresholdLine.dataset.value = String(report.threshold)
      const proxy = { value: current }
      tweens.push(gsap.to(proxy, {
        value: report.threshold,
        duration: 0.34,
        ease: 'power2.out',
        onUpdate() {
          const x = (proxy.value / 100) * 320
          thresholdLine.setAttribute('x1', String(x))
          thresholdLine.setAttribute('x2', String(x))
          if (thresholdLabel) {
            thresholdLabel.textContent = String(Math.round(proxy.value))
            thresholdLabel.setAttribute('x', String(Math.min(300, x + 4)))
          }
        },
      }))
    }

    apply()
    return () => {
      tweens.forEach((t) => t.kill())
    }
  }, [report, sortedReasons, maxFunnel, maxBin, maxReason, reducedMotion])

  return (
    <div ref={rootRef} className="reports-view" aria-label="Reports view">
      <div className="reports-head">
        <div>
          <div className="reports-kicker">SIGNALDESK · DETERMINISTIC PROJECTION</div>
          <h2 className="reports-title">Pipeline reports</h2>
        </div>
        <div className="reports-meta">
          threshold ≥ {report.threshold} · {report.keptCount} kept · {report.blockedCount} blocked
        </div>
      </div>

      <div className="report-controls" data-testid="reports-controls">
        <div className="report-controls-head">
          <SlidersHorizontal size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>Live parameter theater</span>
          <span className="report-controls-note">drag → recompute → tween</span>
        </div>
        {CONTROLS.map((ctrl) => {
          const value = ctrl.read(params)
          return (
            <div key={ctrl.key} className="report-control">
              <label className="report-control-label" htmlFor={`report-${ctrl.key}`}>
                <span>{ctrl.label}</span>
                <strong>{ctrl.format(value)}</strong>
              </label>
              <input
                id={`report-${ctrl.key}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={value}
                data-report-param={ctrl.key}
                onChange={(e) => onChange(ctrl.write(params, Number(e.target.value)))}
              />
            </div>
          )
        })}
      </div>

      <div className="reports-grid">
        <button type="button" className="report-card" onClick={() => onJump('dedupe')} data-report-section="funnel">
          <div className="report-card-head">
            <Layers size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Pipeline funnel</span>
            <span className="report-card-hint">jump → N-02</span>
          </div>
          <div className="report-funnel">
            {report.funnel.map((stage) => (
              <div key={stage.key} className="report-funnel-row" data-funnel-stage={stage.key}>
                <div className="report-funnel-label">{stage.label}</div>
                <div className="report-bar-track">
                  <div className="report-bar-ghost" aria-hidden="true" />
                  <div
                    className="report-bar-fill"
                    style={{ width: `${(stage.value / maxFunnel) * 100}%` }}
                  />
                </div>
                <div className="report-funnel-value" data-value={stage.value}>{stage.value}</div>
                <div className="report-funnel-loss" data-value={stage.lost}>
                  {stage.key === 'raw' ? '—' : `−${stage.lost}`}
                </div>
              </div>
            ))}
          </div>
        </button>

        <button type="button" className="report-card" onClick={() => onJump('score')} data-report-section="histogram">
          <div className="report-card-head">
            <BarChart3 size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Score distribution</span>
            <span className="report-card-hint">jump → N-04</span>
          </div>
          <svg className="report-histogram" viewBox="0 0 320 140" role="img" aria-label="Score distribution histogram">
            {report.histogram.map((bin, i) => {
              const h = (bin.count / maxBin) * 100
              return (
                <g key={bin.from}>
                  <rect
                    className="report-hist-bar"
                    x={i * 32 + 4}
                    y={110 - h}
                    width={24}
                    height={h}
                    data-histogram-bin={bin.from}
                    data-target={bin.count}
                    data-current={bin.count}
                  />
                  <text className="report-axis-label" x={i * 32 + 16} y={128} textAnchor="middle">
                    {bin.from}
                  </text>
                </g>
              )
            })}
            <line
              className="report-threshold-ghost"
              x1={(prevSnapshot?.threshold ?? report.threshold) / 100 * 320}
              y1={4}
              x2={(prevSnapshot?.threshold ?? report.threshold) / 100 * 320}
              y2={112}
            />
            <line
              className="report-threshold-line"
              data-testid="threshold-marker"
              data-value={report.threshold}
              x1={(report.threshold / 100) * 320}
              y1={4}
              x2={(report.threshold / 100) * 320}
              y2={112}
            />
            <text
              className="report-threshold-label"
              data-threshold-label
              data-value={report.threshold}
              x={Math.min(300, (report.threshold / 100) * 320 + 4)}
              y={14}
            >
              {report.threshold}
            </text>
          </svg>
        </button>

        <button type="button" className="report-card" onClick={() => onJump('suppression')} data-report-section="suppression">
          <div className="report-card-head">
            <Filter size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Suppression breakdown</span>
            <span className="report-card-hint">jump → N-05</span>
          </div>
          <div className="report-suppression">
            {sortedReasons.map(([reason, count]) => (
              <div key={reason} className="report-suppression-row" data-suppression-reason={reason}>
                <span className="report-reason-label">{REASON_LABELS[reason] ?? reason}</span>
                <div className="report-bar-track">
                  <div className="report-bar-ghost" aria-hidden="true" />
                  <div
                    className="report-bar-fill"
                    data-value={count}
                    style={{ width: `${(count / maxReason) * 100}%` }}
                  />
                </div>
                <span className="report-reason-count" data-value={count}>{count}</span>
              </div>
            ))}
          </div>
        </button>

        <div className="report-card report-diff" data-report-section="diff">
          <div className="report-card-head">
            <GitMerge size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Previous run comparison</span>
          </div>
          {diff ? (
            <>
              <div className="report-diff-summary">
                <div data-testid="diff-kept">Δ kept <strong>{diff.keptDelta >= 0 ? '+' : ''}{diff.keptDelta}</strong></div>
                <div data-testid="diff-blocked">Δ blocked <strong>{diff.blockedDelta >= 0 ? '+' : ''}{diff.blockedDelta}</strong></div>
              </div>
              <div className="report-diff-rows">
                {diff.funnelDeltas.map((d) => (
                  <div key={d.key} className="report-diff-row">
                    <span>{d.label}</span>
                    <strong>{d.delta >= 0 ? '+' : ''}{d.delta}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="report-diff-placeholder">Run pipeline once to compare</div>
          )}
        </div>
      </div>
    </div>
  )
}
