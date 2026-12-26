import { useEffect, useRef, useState } from 'react'
import { sunAt, skyAt, cameraAt } from './sun'
import { buildTower, TOWER_PARAMS, towerBounds } from './tower'

interface TowerSceneProps {
  className?: string
}

export default function TowerScene({ className = '' }: TowerSceneProps) {
  const host = useRef<HTMLDivElement>(null)
  const [sceneInfo, setSceneInfo] = useState<{ mobile: boolean; ratio: number } | null>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let cancelled = false
    const cleanup: { dispose?: () => void } = {}

    void (async () => {
      const THREE = await import('three')
      if (cancelled || !el) return

      // 等待 layout 完成
      await new Promise((resolve) => requestAnimationFrame(resolve))
      if (cancelled || !el) return

      if (el.clientWidth === 0 || el.clientHeight === 0) {
        console.warn('[TowerScene] host has zero size, skipping init')
        return
      }

      const mobile = window.innerWidth < 768
      const ratio = Math.min(window.devicePixelRatio, mobile ? 1.5 : 2)
      setSceneInfo({ mobile, ratio })
      const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true })
      renderer.setPixelRatio(ratio)
      renderer.setSize(el.clientWidth, el.clientHeight)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      el.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(mobile ? 56 : 40, el.clientWidth / el.clientHeight, 0.1, 100)
      camera.position.set(mobile ? -0.6 : 0, TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight * (mobile ? 0.44 : 0.5), mobile ? 10.5 : 8)
      camera.lookAt(0, TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight * 0.4, 0)

      const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1f28, 0.35)
      scene.add(hemi)

      const sun = new THREE.DirectionalLight(0xffffff, 1.0)
      sun.castShadow = true
      const b = towerBounds(TOWER_PARAMS)
      const shadowCam = sun.shadow.camera as any
      shadowCam.left = b.min[0] - 1
      shadowCam.right = b.max[0] + 1
      shadowCam.top = b.max[1] + 1
      shadowCam.bottom = b.min[1] - 1
      shadowCam.near = 0.1
      shadowCam.far = 40
      sun.shadow.mapSize.set(1024, 1024)
      sun.shadow.bias = -0.0005
      sun.shadow.normalBias = 0.02
      scene.add(sun)

      const groundGeo = new THREE.PlaneGeometry(40, 40)
      const groundMat = new THREE.ShadowMaterial({ opacity: 0.45 })
      const ground = new THREE.Mesh(groundGeo, groundMat)
      ground.rotation.x = -Math.PI / 2
      ground.receiveShadow = true
      scene.add(ground)

      const tower = buildTower(THREE, TOWER_PARAMS)
      const towerX = mobile ? 0 : 2.5
      tower.position.set(towerX, 0, 0)
      scene.add(tower)

      const baseCamX = mobile ? 0 : -1.5

      let p = 0
      let targetP = 0
      let lastAzimuth = 0
      let lastElevation = 0
      let swayTime = 0
      let frame = 0
      const clock = new THREE.Clock()

      const onScroll = () => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        targetP = Math.min(Math.max(window.scrollY / Math.max(maxScroll, 1), 0), 1)
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      onScroll()

      const onResize = () => {
        if (!el) return
        if (el.clientWidth === 0 || el.clientHeight === 0) return
        camera.aspect = el.clientWidth / el.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(el.clientWidth, el.clientHeight)
      }
      window.addEventListener('resize', onResize)

      // ResizeObserver 確保尺寸變化時重新設定
      const ro = new ResizeObserver(() => onResize())
      ro.observe(el)

      const tick = () => {
        if (cancelled) return
        const dt = clock.getDelta()
        swayTime += dt
        p += (targetP - p) * 0.08

        const sway = Math.sin(swayTime * 0.6) * 0.4
        const sunState = sunAt(p, sway)
        const sky = skyAt(p)
        const cam = cameraAt(p)
        camera.position.x = baseCamX + cam.x * (mobile ? 0.4 : 1)
        camera.lookAt(towerX * 0.2 + cam.x * (mobile ? 0.12 : 0.3), TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight * 0.4, 0)
        el.style.setProperty('--sky-dawn', String(sky.dawn))
        el.style.setProperty('--sky-noon', String(sky.noon))
        el.style.setProperty('--sky-dusk', String(sky.dusk))

        const elRad = (sunState.elevation * Math.PI) / 180
        const azRad = (sunState.azimuth * Math.PI) / 180
        const r = 12
        sun.position.set(
          Math.cos(elRad) * Math.sin(azRad) * r,
          Math.sin(elRad) * r,
          Math.cos(elRad) * Math.cos(azRad) * r,
        )
        sun.intensity = sunState.intensity
        const warmth = sunState.warmth
        sun.color.setRGB(1, 1 - warmth * 0.55, 1 - warmth * 0.85)

        const azDelta = Math.abs(sunState.azimuth - lastAzimuth)
        const elDelta = Math.abs(sunState.elevation - lastElevation)
        if (azDelta > 0.5 || elDelta > 0.5) {
          sun.shadow.needsUpdate = true
          lastAzimuth = sunState.azimuth
          lastElevation = sunState.elevation
        }

        renderer.render(scene, camera)
        frame = requestAnimationFrame(tick)
      }
      tick()

      cleanup.dispose = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onResize)
        ro.disconnect()
        renderer.dispose()
        renderer.domElement.remove()
        groundGeo.dispose()
        groundMat.dispose()
        tower.traverse((o: any) => {
          if (o.geometry) o.geometry.dispose()
          if (Array.isArray(o.material)) o.material.forEach((mm: any) => mm.dispose())
          else if (o.material) o.material.dispose()
        })
      }
    })()

    return () => {
      cancelled = true
      cleanup.dispose?.()
    }
  }, [])

  return (
    <div
      ref={host}
      className={`tower-scene ${className}`}
      data-tower-scene="active"
      data-mobile={sceneInfo ? String(sceneInfo.mobile) : undefined}
      data-pixel-ratio={sceneInfo ? String(sceneInfo.ratio) : undefined}
      aria-hidden="true"
    />
  )
}
