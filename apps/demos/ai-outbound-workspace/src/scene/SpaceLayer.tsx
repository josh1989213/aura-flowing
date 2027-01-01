import { useEffect, useRef } from 'react'
import type { Camera, Point } from '../domain/camera'
import { INITIAL_EDGES, type NodeId, type ScoredAccount, type WorkflowNode } from '../domain/types'

type Props = {
  enabled: boolean
  camera: Camera
  viewW: number
  viewH: number
  nodes: WorkflowNode[]
  accounts: ScoredAccount[]
  activeNode: NodeId | null
  running: boolean
  onReady: () => void
  onFail: () => void
}

function project(p: Point, cam: Camera, viewW: number, viewH: number): Point {
  return {
    x: (p.x + cam.panX) * cam.zoom + viewW / 2,
    y: (p.y + cam.panY) * cam.zoom + viewH / 2,
  }
}

const MAX_PACKETS = 120

/**
 * Lazy-loaded Three.js space layer: dual grid shader, single BufferGeometry edges,
 * single InstancedMesh data packets (<=120), account clusters & risk tint.
 * Bright sheet uses normal-blending solid dark lines/points (no additive glow)
 * so SVG fallback matches visually. RAF only runs while dirty.
 */
export function SpaceLayer({
  enabled,
  camera,
  viewW,
  viewH,
  nodes,
  accounts,
  activeNode,
  running,
  onReady,
  onFail,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const readyRef = useRef(onReady)
  const failRef = useRef(onFail)
  readyRef.current = onReady
  failRef.current = onFail

  const stateRef = useRef({
    camera, viewW, viewH, nodes, accounts, activeNode, running,
  })
  stateRef.current = { camera, viewW, viewH, nodes, accounts, activeNode, running }

  const markDirtyRef = useRef<(() => void) | null>(null)
  const resizeRef = useRef<((w: number, h: number) => void) | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let raf = 0
    let dirty = true
    let frameId = 0
    let lastTime = 0
    let renderer: import('three').WebGLRenderer | null = null
    const gridUniformsRef: { current: { uResolution: { value: import('three').Vector2 } } | null } = {
      current: null,
    }
    const disposables: { dispose: () => void }[] = []
    let cleanupListeners: (() => void) | null = null

    const markDirty = () => {
      dirty = true
    }
    void markDirty
    markDirtyRef.current = markDirty

    import('three')
      .then((THREE) => {
        if (cancelled || !hostRef.current) return

        let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
        try {
          const test = document.createElement('canvas')
          gl = test.getContext('webgl2') || test.getContext('webgl')
        } catch {
          gl = null
        }
        if (!gl) {
          failRef.current()
          return
        }

        renderer = new THREE.WebGLRenderer({
          antialias: false,
          alpha: true,
          powerPreference: 'low-power',
        })
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        renderer.setPixelRatio(dpr)
        renderer.setSize(viewW, viewH, false)
        renderer.setClearColor(0x000000, 0)
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        hostRef.current.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const cam3 = new THREE.OrthographicCamera(-viewW / 2, viewW / 2, viewH / 2, -viewH / 2, -100, 100)
        cam3.position.z = 10

        const resize = (w: number, h: number) => {
          if (!renderer) return
          renderer.setSize(w, h, false)
          cam3.left = -w / 2
          cam3.right = w / 2
          cam3.top = h / 2
          cam3.bottom = -h / 2
          cam3.updateProjectionMatrix()
          gridUniformsRef.current?.uResolution.value.set(w, h)
          markDirty()
        }
        resizeRef.current = resize

        // Dual-layer blueprint grid shader: analytic 1-CSS-pixel lines, no fwidth
        // dependency (works on WebGL1 and high-DPI Surface devices).
        const gridUniforms = {
          uMinor: { value: new THREE.Vector3(24, 24, 1) },
          uMajor: { value: new THREE.Vector3(120, 120, 1) },
          uMinorColor: { value: new THREE.Color('#60A5FA') },
          uMajorColor: { value: new THREE.Color('#93C5FD') },
          uOpacity: { value: 0.5 },
          uPan: { value: new THREE.Vector2(0, 0) },
          uZoom: { value: 1 },
          uResolution: { value: new THREE.Vector2(viewW, viewH) },
          uPixelRatio: { value: dpr },
        }
        gridUniformsRef.current = gridUniforms
        const gridGeo = new THREE.PlaneGeometry(2, 2)
        const gridMat = new THREE.ShaderMaterial({
          uniforms: gridUniforms,
          transparent: true,
          depthWrite: false,
          vertexShader: `
            varying vec2 vUv;
            void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
          `,
          fragmentShader: `
            varying vec2 vUv;
            uniform vec3 uMinor; uniform vec3 uMajor;
            uniform vec3 uMinorColor; uniform vec3 uMajorColor;
            uniform float uOpacity; uniform vec2 uPan; uniform float uZoom;
            uniform vec2 uResolution; uniform float uPixelRatio;
            float gridLine(vec2 px, vec2 spacing, float linePx) {
              vec2 cell = px / spacing;
              vec2 distPx = abs(fract(cell - 0.5) - 0.5) * spacing * uZoom;
              vec2 aa = max(vec2(linePx * 0.5), vec2(1.0 / uPixelRatio));
              vec2 line = 1.0 - clamp((distPx - aa + 1.0 / uPixelRatio) / (2.0 / uPixelRatio), 0.0, 1.0);
              return max(line.x, line.y);
            }
            void main() {
              vec2 px = ((vUv - 0.5) * uResolution) / uZoom + uPan;
              float halfWidth = 0.5 / uPixelRatio;
              float minor = gridLine(px, uMinor.xy, max(1.0, halfWidth)) * 0.42;
              float major = gridLine(px, uMajor.xy, max(1.5, 1.0 / uPixelRatio)) * 0.75;
              vec3 col = mix(uMinorColor, uMajorColor, step(0.35, major));
              float a = max(minor, major) * uOpacity;
              gl_FragColor = vec4(col, a);
            }
          `,
        })
        const gridMesh = new THREE.Mesh(gridGeo, gridMat)
        gridMesh.frustumCulled = false
        scene.add(gridMesh)
        disposables.push(gridGeo, gridMat)

        // Account clusters: one Points geometry with per-vertex color.
        const clampedAccounts = accounts.slice(0, MAX_PACKETS)
        const clusterPos = new Float32Array(clampedAccounts.length * 3)
        const clusterCol = new Float32Array(clampedAccounts.length * 3)
        const clusterGeo = new THREE.BufferGeometry()
        clusterGeo.setAttribute('position', new THREE.BufferAttribute(clusterPos, 3))
        clusterGeo.setAttribute('color', new THREE.BufferAttribute(clusterCol, 3))
        const clusterMat = new THREE.PointsMaterial({
          size: 5,
          sizeAttenuation: false,
          vertexColors: true,
          transparent: true,
          opacity: 0.9,
          blending: THREE.NormalBlending,
        })
        const clusterPoints = new THREE.Points(clusterGeo, clusterMat)
        scene.add(clusterPoints)
        disposables.push(clusterGeo, clusterMat)

        // Data packets: single InstancedMesh <=120.
        const packetGeo = new THREE.PlaneGeometry(4, 4)
        const packetMat = new THREE.MeshBasicMaterial({
          color: '#0891B2',
          transparent: true,
          opacity: 0.85,
          blending: THREE.NormalBlending,
        })
        const packets = new THREE.InstancedMesh(packetGeo, packetMat, MAX_PACKETS)
        packets.count = 0
        packets.frustumCulled = false
        scene.add(packets)
        disposables.push(packetGeo, packetMat)

        const dummy = new THREE.Object3D()
        const color = new THREE.Color()

        const render = (time: number) => {
          if (cancelled || !renderer) return
          const clampedDt = Math.min(0.05, lastTime ? (time - lastTime) / 1000 : 0.016)
          lastTime = time
          void clampedDt
          const s = stateRef.current
          const { camera: cam, viewW: vw, viewH: vh } = s
          const command = true
          gridUniforms.uPan.value.set(-cam.panX * cam.zoom, cam.panY * cam.zoom)
          gridUniforms.uZoom.value = cam.zoom
          gridUniforms.uResolution.value.set(vw, vh)
          gridUniforms.uMinorColor.value.set(command ? '#60A5FA' : '#2563EB')
          gridUniforms.uMajorColor.value.set(command ? '#93C5FD' : '#1E3A8A')
          gridUniforms.uOpacity.value = command ? 0.5 : 0.32

          const byId = new Map(s.nodes.map((n) => [n.id, n]))

          // Cluster positions grouped by score band, risk tinted.
          s.accounts.slice(0, MAX_PACKETS).forEach((item, i) => {
            const band = Math.floor(i / 20)
            const col = band % 5
            const wx = 220 + col * 340 + ((item.total * 7) % 180)
            const wy = 340 + band * 180 + ((item.account.intent * 3) % 120)
            const p = project({ x: wx, y: wy }, cam, vw, vh)
            clusterPos[i * 3] = p.x - vw / 2
            clusterPos[i * 3 + 1] = vh / 2 - p.y
            clusterPos[i * 3 + 2] = 0
            color.set(item.account.risk >= 80 ? '#D97706' : command ? '#93C5FD' : '#1E3A8A')
            clusterCol[i * 3] = color.r
            clusterCol[i * 3 + 1] = color.g
            clusterCol[i * 3 + 2] = color.b
          })
          clusterGeo.setDrawRange(0, Math.min(s.accounts.length, MAX_PACKETS))
          ;(clusterGeo.attributes.position as import('three').BufferAttribute).needsUpdate = true
          ;(clusterGeo.attributes.color as import('three').BufferAttribute).needsUpdate = true

          // Packets only animate during Run.
          const packetCount = s.running ? Math.min(MAX_PACKETS, s.accounts.length) : 0
          packets.count = packetCount
          if (packetCount > 0) {
            const activeEdges = INITIAL_EDGES.slice(0, 7)
            for (let i = 0; i < packetCount; i++) {
              const edge = activeEdges[i % activeEdges.length]
              const a = byId.get(edge.from)
              const b = byId.get(edge.to)
              if (!a || !b) continue
              const u = ((time * 0.00035 + i * 0.13) % 1 + 1) % 1
              const p = project(
                {
                  x: a.x + a.w / 2 + (b.x - a.x) * u,
                  y: a.y + a.h / 2 + (b.y - a.y) * u,
                },
                cam,
                vw,
                vh
              )
              dummy.position.set(p.x - vw / 2, vh / 2 - p.y, 0)
              dummy.updateMatrix()
              packets.setMatrixAt(i, dummy.matrix)
            }
            packets.instanceMatrix.needsUpdate = true
          }

          renderer.render(scene, cam3)
          frameId = 0
          // Only keep rendering while the Run is active; otherwise stop on last frame.
          dirty = s.running
          if (dirty) frameId = requestAnimationFrame(render)
        }

        const schedule = () => {
          if (cancelled || frameId !== 0) return
          frameId = requestAnimationFrame(render)
        }
        markDirtyRef.current = () => {
          dirty = true
          schedule()
        }

        const onHidden = () => {
          if (document.hidden && frameId !== 0) {
            cancelAnimationFrame(frameId)
            frameId = 0
          } else if (!document.hidden && stateRef.current.running) {
            schedule()
          }
        }
        document.addEventListener('visibilitychange', onHidden)

        cleanupListeners = () => document.removeEventListener('visibilitychange', onHidden)

        readyRef.current()
        schedule()
      })
      .catch(() => {
        if (!cancelled) failRef.current()
      })

    return () => {
      cancelled = true
      markDirtyRef.current = null
      resizeRef.current = null
      if (raf) cancelAnimationFrame(raf)
      if (frameId) cancelAnimationFrame(frameId)
      cleanupListeners?.()
      for (const d of disposables) d.dispose()
      renderer?.dispose()
      renderer?.domElement.remove()
    }
    // Mount once; subsequent prop changes flow through stateRef + markDirty.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  useEffect(() => {
    resizeRef.current?.(viewW, viewH)
    markDirtyRef.current?.()
  }, [viewW, viewH])

  useEffect(() => {
    markDirtyRef.current?.()
  }, [camera, nodes, accounts, activeNode, running])

  return <div ref={hostRef} className="space-layer" data-testid="space-layer" />
}
