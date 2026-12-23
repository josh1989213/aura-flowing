'use client'

import { useEffect, useRef } from 'react'

import { useReducedMotion } from '@/lib/motion/reduced-motion'
import { PREVIEW_MAX_DPR } from '@/lib/preview-arbiter'

import type { DemoProps } from '../demo-types'

/**
 * InkParticles: a three.js demo, so three.js is imported HERE, not at the top.
 * A page that never mounts this component never downloads the library.
 *
 * Resource contract (MASTER 6.3, design-system/pages/inspiration.md):
 * - setPixelRatio(min(dpr, cap)): 1.5 in preview, 2 in a full stage
 * - every frame is cancelled and the renderer disposed on unmount
 * - preview mode runs for `budgetMs` then stops itself
 * - reduced motion never imports three.js at all
 */
export default function InkParticles({ preview = false, budgetMs = 3000, runKey = 0 }: DemoProps) {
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
      const camera = new THREE.PerspectiveCamera(45, el.clientWidth / el.clientHeight, 0.1, 50)
      camera.position.z = 4

      const count = preview ? 60 : 160
      const positions = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 5
        positions[i * 3 + 1] = (Math.random() - 0.5) * 3
        positions[i * 3 + 2] = (Math.random() - 0.5) * 2
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const material = new THREE.PointsMaterial({
        size: preview ? 0.03 : 0.04,
        transparent: true,
        opacity: 0.85,
      })
      const points = new THREE.Points(geometry, material)
      scene.add(points)

      const onResize = () => {
        if (!el) return
        camera.aspect = el.clientWidth / el.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(el.clientWidth, el.clientHeight)
      }
      window.addEventListener('resize', onResize)

      const started = performance.now()
      let frame = 0
      let last = 0
      // Preview targets 30fps: skip every other frame on a 60Hz display
      // instead of rendering as fast as the display allows.
      const minDelta = preview ? 1000 / 30 : 0

      const tick = (now: number) => {
        if (now - last >= minDelta) {
          last = now
          points.rotation.y = (now - started) * 0.0002
          points.rotation.x = Math.sin((now - started) * 0.0003) * 0.2
          renderer.render(scene, camera)
        }
        if (preview && now - started >= budgetMs) return
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)

      cleanup.dispose = () => {
        cancelAnimationFrame(frame)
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
