'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { MOTION } from '@/lib/motion/config'
import { convergeProgress, sealAnchorToShader } from '@/lib/motion/converge'
import { useReducedMotion } from '@/lib/motion/reduced-motion'

import { InkStatic } from './InkStatic'

/** Reads a design token from the document; the fallback stays a CSS keyword. */
function cssColor(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

/** expo-out segment: 0 before `start`, 1 after `end`, eased in between. */
function segment(t: number, start: number, end: number): number {
  const x = Math.min(Math.max((t - start) / (end - start), 0), 1)
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x)
}

/**
 * Hero ink scene (MASTER 6.2 layer 3).
 *
 * The canvas is a viewport-fixed layer portalled to document.body, so the ink
 * is not confined to the hero column: it can seep under any section. three.js
 * is imported dynamically and only on a wide, non-reduced-motion viewport;
 * everywhere else the static SVG renders and three.js is never requested.
 *
 * The concentric rings are drawn in the same distance field as the ink. A
 * single deformation amount wrinkles both of them over time, and the ink
 * front eats the rings one by one, so the rings visibly become the ink.
 * Scroll speed feeds extra radius (any direction); it decays back to the
 * baseline when scrolling stops.
 *
 * Everything is disposed on unmount: geometry, material, renderer, frame and
 * listeners.
 */
export function InkScene() {
  const canvasHost = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [live, setLive] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (reduced) {
      setLive(false)
      return
    }
    const mql = window.matchMedia('(min-width: 768px)')
    const sync = () => setLive(mql.matches)
    sync()
    mql.addEventListener('change', sync)
    return () => mql.removeEventListener('change', sync)
  }, [reduced])

  useEffect(() => {
    const el = canvasHost.current
    if (!live || !el) return

    const cleanup: { dispose?: () => void } = {}
    let cancelled = false

    void (async () => {
      const THREE = await import('three')
      if (cancelled || !el) return

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      const mobile = window.innerWidth < 768
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2))
      renderer.setSize(el.clientWidth, el.clientHeight)
      el.appendChild(renderer.domElement)
      const fade = renderer.domElement.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: MOTION.enter * 1000,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards',
      })

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(45, el.clientWidth / el.clientHeight, 0.1, 100)
      camera.position.z = 3

      const uniforms = {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uDeform: { value: 0 },
        uRingIn: { value: 0 },
        uFeed: { value: 0 },
        uScroll: { value: 0 },
        uVelocity: { value: 0 },
        // CTA seal convergence: the blot gathers into the stamp on the right.
        uConverge: { value: 0 },
        uSealCenter: { value: new THREE.Vector2(0, 0) },
        uSealSize: { value: 0.15 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        // Token values, read from the document so no hex is hard-coded here.
        uInk: { value: new THREE.Color(cssColor('--indigo-300', 'white')) },
        uRing: { value: new THREE.Color(cssColor('--indigo-200', 'white')) },
        uPaper: { value: new THREE.Color(cssColor('--sumi-900', 'black')) },
        uSeal: { value: new THREE.Color(cssColor('--vermilion', 'white')) },
      }

      const geometry = new THREE.PlaneGeometry(2, 2, 1, 1)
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
          uniform float uProgress;
          uniform float uDeform;
          uniform float uRingIn;
          uniform float uFeed;
          uniform float uScroll;
          uniform float uVelocity;
          uniform float uConverge;
          uniform vec2 uSealCenter;
          uniform float uSealSize;
          uniform vec2 uPointer;
          uniform vec3 uInk;
          uniform vec3 uRing;
          uniform vec3 uPaper;
          uniform vec3 uSeal;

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

          // Horizontal wander: driven by time alone, so it drifts even when
          // the reader is still. Vertical position follows the scroll.
          float pathX(float time) {
            float slow = fbm(vec2(time * 0.18, 3.7));
            float fast = fbm(vec2(time * 0.55, 8.1)) - 0.5;
            return (slow - 0.5) * 2.4 + fast * 0.6;
          }
          float pathY(float t) {
            // Centre the ink a little below the middle so the rings-to-ink
            // handover stays in view; fract() keeps it wrapping at the end.
            return (fract(t) - 0.5) * -2.0 - 0.15;
          }
          float pathScale(float t) {
            return 0.75 + fbm(vec2(t * 2.3, 9.1)) * 0.6;
          }

          void main() {
            // Normalized coordinates: 1.0 is the shorter side, so the ink stays
            // round on wide canvases instead of stretching into an ellipse.
            vec2 p = (vUv - 0.5) * vec2(2.2, 1.4);
            p += uPointer * 0.08;
            p.x -= 0.45; // the ink lives on the right side of the page

            // Domain warp ramps in with uDeform: the rings start as clean
            // circles and are slowly wrinkled by the same ink breath that
            // shapes the final blot, instead of snapping into an irregular
            // shape on the first frame.
            float warp = fbm(p * 1.6 + uTime * 0.05);
            vec2 q = p + vec2(warp, fbm(p * 1.6 + 4.2)) * 0.55 * uDeform;

            // The stamp's centre in the same pre-warp space as p, then pushed
            // through the same warp as q. Without this the mark sits a warp
            // offset away from the stamp (the warp is always positive, so it
            // always lands left and below it).
            vec2 sealP = uSealCenter + uPointer * 0.08;
            vec2 sealQ = sealP
              + vec2(fbm(sealP * 1.6 + uTime * 0.05), fbm(sealP * 1.6 + 4.2)) * 0.55 * uDeform;

            float t = uScroll;
            float conv = clamp(uConverge, 0.0, 1.0);
            // Tail sampling gets coarser as the reader scrolls faster.
            float stepSize = 0.12 * (1.0 + uVelocity * 2.0);
            float head = mix(0.14, 0.48, uProgress) + uFeed * 0.4;

            // Brush trail: each sample further back is older ink, so it is
            // wider (it has spread), fainter (it has soaked in) and fed by a
            // different noise field (it frays into strands).
            float trail = 0.0;
            float weight = 1.0;
            vec2 headCenter = vec2(0.0);
            for (int k = 0; k < 6; k++) {
              float tk = t - float(k) * stepSize;               // y: back along the scroll
              float timeK = uTime - float(k) * 0.35;            // x: back along time
              vec2 c = vec2(pathX(timeK), pathY(tk));
              // At the CTA every sample is pulled toward the seal anchor, but
              // each keeps its own offset and radius so the mark stays an
              // irregular round spill instead of one solid disc.
              vec2 jitter = vec2(sin(float(k) * 2.1), cos(float(k) * 1.7)) * uSealSize * 0.22;
              c = mix(c, sealQ + jitter, conv);
              if (k == 0) headCenter = c;
              float r = mix(head + float(k) * 0.05, uSealSize * (0.85 + 0.15 * float(k) / 5.0), conv);
              float dRound = length(q - c);
              // A frayed rim: fbm wrinkles the edge only as it converges. The
              // amplitude is a fraction of r, so it can never eat the whole
              // blob (a fixed amplitude is larger than the converged radius).
              float fray = (fbm(q * 5.0 + uTime * 0.06) - 0.5) * r * mix(0.0, 1.4, conv);
              // The soft edge has to shrink with r too: a fixed 0.35 is wider
              // than the converged radius and drives the centre to zero.
              float soft = mix(0.55, max(r * 0.7, 0.015), conv);
              float scale = mix(pathScale(tk), 1.0, conv);
              float blob = smoothstep(r, r - soft, (dRound + fray) / scale);
              trail += blob * weight;
              weight *= 0.62;
            }
            float ink = clamp(trail, 0.0, 1.0);

            // Concentric rings around the head, in the same field as the ink.
            float dHead = length(q - headCenter) / pathScale(t);
            float ring = 0.0;
            for (int i = 1; i <= 5; i++) {
              float r = 0.25 + float(i) * 0.2;
              float w = 0.008;
              float band = smoothstep(w, 0.0, abs(dHead - r));
              float stagger = float(i) * 0.04;
              float consumed = smoothstep(head - 0.1 + stagger, head + 0.05 + stagger, dHead);
              ring += band * consumed;
            }
            ring *= (1.0 - uProgress) * 0.85 * uRingIn;

            // Paper grain, only visible inside the ink.
            float grain = noise(vUv * 420.0) * 0.06;
            ink = clamp(ink + grain * ink, 0.0, 1.0);

            vec3 inkColor = mix(uInk, uSeal, conv);
            vec3 color = mix(uPaper, inkColor, ink);
            color = mix(color, uRing, ring);
            // The ink is deliberately faint: it is atmosphere behind the copy.
            // Converged, it holds a visible vermilion spill around the stamp,
            // so the solid DOM seal reads as the pressed mark and this as runoff.
            float alpha = clamp(mix(ink * 0.5, ink * 0.5, conv) + ring, 0.0, 1.0);
            gl_FragColor = vec4(color, alpha);
          }
        `,
      })
      const mesh = new THREE.Mesh(geometry, material)
      scene.add(mesh)

      const pointer = { x: 0, y: 0 }
      const target = { x: 0, y: 0 }
      const onPointer = (event: PointerEvent) => {
        target.x = (event.clientX / window.innerWidth - 0.5) * 2
        target.y = (event.clientY / window.innerHeight - 0.5) * 2
      }
      const onResize = () => {
        if (!el) return
        camera.aspect = el.clientWidth / el.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(el.clientWidth, el.clientHeight)
      }
      // pointer-events-none on the canvas: listen on the window instead.
      window.addEventListener('pointermove', onPointer, { passive: true })
      window.addEventListener('resize', onResize)

      let frame = 0
      let lastY = window.scrollY
      let energy = 0
      // CTA seal: the rects are measured every 6 frames, not per frame
      // (getBoundingClientRect forces layout), and only while it is relevant.
      let frameCount = 0
      let convergeTarget = 0
      // Once per gather: the seal waits for this before it presses down.
      let convergedAnnounced = false
      const sealAnchor = document.querySelector<HTMLElement>('[data-seal-anchor]')
      const clock = new THREE.Clock()
      const tick = () => {
        const elapsed = clock.getElapsedTime()

        // Feed-only: any scroll direction feeds the ink, faster scroll feeds
        // more. It decays every frame, so stopping lets the blot settle back.
        const dy = Math.abs(window.scrollY - lastY)
        lastY = window.scrollY
        energy = Math.min(energy * 0.96 + Math.min(dy * 0.0015, 0.08), 1.5)
        const feed = (1 - Math.exp(-energy * 4)) * 0.45
        uniforms.uFeed.value += (feed - uniforms.uFeed.value) * MOTION.damping

        // Page scroll position (0..1) drives the wandering path; the reader's
        // scroll speed stretches the tail.
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        const scrollRatio = Math.min(window.scrollY / Math.max(maxScroll, 1), 1)
        uniforms.uScroll.value += (scrollRatio - uniforms.uScroll.value) * 0.08
        uniforms.uVelocity.value = energy

        pointer.x += (target.x - pointer.x) * MOTION.damping
        pointer.y += (target.y - pointer.y) * MOTION.damping
        uniforms.uPointer.value.set(pointer.x, pointer.y)

        // CTA convergence: the stamp's own rect both places the ink and drives
        // the progress, so the blot gathers exactly where the seal will press.
        // The rect is measured every 6 frames (getBoundingClientRect forces
        // layout) and the value is damped toward its target every frame.
        if (frameCount++ % 6 === 0 && sealAnchor) {
          const rect = sealAnchor.getBoundingClientRect()
          const anchor = sealAnchorToShader(rect, window.innerWidth, window.innerHeight)
          uniforms.uSealCenter.value.set(anchor.x, anchor.y)
          uniforms.uSealSize.value = anchor.size
          convergeTarget = convergeProgress(rect.top + rect.height / 2, window.innerHeight)
        }
        uniforms.uConverge.value += (convergeTarget - uniforms.uConverge.value) * 0.08
        // Announce the gathered state once; re-arm only after it fully lets go.
        if (uniforms.uConverge.value >= 0.95 && !convergedAnnounced) {
          convergedAnnounced = true
          window.dispatchEvent(new CustomEvent('ink:seal-converged'))
        } else if (uniforms.uConverge.value < 0.5) {
          convergedAnnounced = false
        }

        // Three overlapping expo-out stages: rings appear, the field
        // wrinkles, the ink front consumes the rings. After ~3.2s only the
        // slow uTime drift remains.
        uniforms.uRingIn.value = segment(elapsed, 0, 0.6)
        uniforms.uDeform.value = segment(elapsed, 0.4, 2.6)
        uniforms.uProgress.value = segment(elapsed, 1.0, 3.2)
        uniforms.uTime.value = elapsed

        renderer.render(scene, camera)
        frame = requestAnimationFrame(tick)
      }
      tick()

      cleanup.dispose = () => {
        cancelAnimationFrame(frame)
        fade.cancel()
        window.removeEventListener('pointermove', onPointer)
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
  }, [live])

  return (
    <div aria-hidden="true" className="relative h-full min-h-[320px] w-full">
      {mounted && live
        ? createPortal(
            // Fixed to the viewport and behind content (-z-10), so the ink
            // seeps under any section instead of being clipped by the hero.
            <div ref={canvasHost} data-ink-layer className="pointer-events-none fixed inset-0 -z-10" />,
            document.body,
          )
        : null}
      {/* Desktop leaves the column empty while three.js loads (the shader
          redraws the rings itself); the SVG is the reduced-motion / narrow
          fallback only. */}
      {live ? null : <InkStatic />}
    </div>
  )
}
