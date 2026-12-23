'use client'

import { useEffect, useRef } from 'react'

import { useReducedMotion } from '@/lib/motion/reduced-motion'
import { PREVIEW_MAX_DPR } from '@/lib/preview-arbiter'

import type { DemoProps } from '../demo-types'

/** expo-out segment: 0 before `start`, 1 after `end`, eased in between. */
function segment(t: number, start: number, end: number): number {
  const x = Math.min(Math.max((t - start) / (end - start), 0), 1)
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x)
}

/**
 * RingToInk: the homepage ink scene, distilled.
 *
 * Three overlapping stages share one distance field:
 * 1. rings appear (clean concentric circles)
 * 2. domain warp wrinkles the field, so the circles turn irregular
 * 3. the ink front eats the rings, so the circles become the blot
 *
 * Hovering pushes the ink toward the pointer; `runKey` restarts the cycle.
 * three.js is imported inside the effect, so a page that never mounts this
 * demo never downloads it, and reduced motion never imports it at all.
 */
export default function RingToInk({ preview = false, budgetMs = 3000, runKey = 0 }: DemoProps) {
  const host = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = host.current
    if (!el || reduced) return

    let cancelled = false
    const cleanup: { dispose?: () => void } = {}

    void (async () => {
      const THREE = await import('three')
      if (cancelled || !el) return

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, preview ? PREVIEW_MAX_DPR : 2))
      renderer.setSize(el.clientWidth, el.clientHeight)
      el.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

      const readToken = (name: string, fallback: string) =>
        getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

      const uniforms = {
        uTime: { value: 0 },
        uRingIn: { value: 0 },
        uDeform: { value: 0 },
        uProgress: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uInk: { value: new THREE.Color(readToken('--indigo-300', 'white')) },
        uRing: { value: new THREE.Color(readToken('--indigo-200', 'white')) },
        uPaper: { value: new THREE.Color(readToken('--sumi-900', 'black')) },
      }

      const geometry = new THREE.PlaneGeometry(2, 2)
      const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision mediump float;
          varying vec2 vUv;
          uniform float uTime;
          uniform float uRingIn;
          uniform float uDeform;
          uniform float uProgress;
          uniform vec2 uPointer;
          uniform vec3 uInk;
          uniform vec3 uRing;
          uniform vec3 uPaper;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }
          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 5; i++) {
              v += a * noise(p);
              p *= 2.0;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            // 1.0 is the shorter side, so the ink stays round on any aspect.
            vec2 p = (vUv - 0.5) * 2.0;
            p += uPointer * 0.12;

            // Domain warp ramps in with uDeform: the same breath that shapes
            // the blot is what wrinkles the rings, so they never snap.
            float warp = fbm(p * 1.6 + uTime * 0.05);
            vec2 q = p + vec2(warp, fbm(p * 1.6 + 4.2)) * 0.35 * uDeform;

            // Ink: a soft, frayed disc whose radius grows with uProgress.
            float head = mix(0.06, 0.26, uProgress);
            float d = length(q);
            float fray = (fbm(q * 4.0 + uTime * 0.1) - 0.5) * head * mix(0.0, 1.2, uDeform);
            float ink = smoothstep(head, head - 0.28, d + fray);

            // Rings in the SAME field, consumed by the same front.
            float ring = 0.0;
            for (int i = 1; i <= 5; i++) {
              float r = 0.2 + float(i) * 0.16;
              float band = smoothstep(0.006, 0.0, abs(d - r));
              float stagger = float(i) * 0.03;
              float consumed = smoothstep(head - 0.04 + stagger, head + 0.06 + stagger, d);
              ring += band * consumed;
            }
            ring *= (1.0 - uProgress) * 0.9 * uRingIn;

            vec3 color = mix(uPaper, uInk, ink);
            color = mix(color, uRing, ring);
            float alpha = clamp(ink * 0.55 + ring, 0.0, 1.0);
            gl_FragColor = vec4(color, alpha);
          }
        `,
      })
      scene.add(new THREE.Mesh(geometry, material))

      const pointer = { x: 0, y: 0 }
      const target = { x: 0, y: 0 }
      const onPointer = (event: PointerEvent) => {
        const rect = el.getBoundingClientRect()
        target.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
        target.y = ((event.clientY - rect.top) / rect.height - 0.5) * -2
      }
      const onLeave = () => {
        target.x = 0
        target.y = 0
      }
      const onResize = () => {
        if (!el) return
        renderer.setSize(el.clientWidth, el.clientHeight)
      }
      el.addEventListener('pointermove', onPointer)
      el.addEventListener('pointerleave', onLeave)
      window.addEventListener('resize', onResize)

      let frame = 0
      const clock = new THREE.Clock()
      const started = performance.now()

      const tick = () => {
        const elapsed = clock.getElapsedTime()
        pointer.x += (target.x - pointer.x) * 0.08
        pointer.y += (target.y - pointer.y) * 0.08
        uniforms.uPointer.value.set(pointer.x, pointer.y)

        // Three overlapping expo-out stages: rings appear, the field
        // wrinkles, the ink front consumes the rings.
        uniforms.uRingIn.value = segment(elapsed, 0, 0.6)
        uniforms.uDeform.value = segment(elapsed, 0.4, 2.6)
        uniforms.uProgress.value = segment(elapsed, 1.0, 3.2)
        uniforms.uTime.value = elapsed

        renderer.render(scene, camera)
        if (preview && performance.now() - started >= budgetMs) return
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)

      cleanup.dispose = () => {
        cancelAnimationFrame(frame)
        el.removeEventListener('pointermove', onPointer)
        el.removeEventListener('pointerleave', onLeave)
        window.removeEventListener('resize', onResize)
        geometry.dispose()
        material.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })()

    return () => {
      cancelled = true
      cleanup.dispose?.()
    }
  }, [reduced, preview, budgetMs, runKey])

  return (
    <div
      ref={host}
      aria-hidden="true"
      className="relative aspect-[16/10] w-full overflow-hidden bg-sumi-900"
    />
  )
}
