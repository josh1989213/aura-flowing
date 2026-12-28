import { useEffect, useRef, useState } from 'react'
import { skyAt, sunAt, sunVector, towerYaw, type SkyWeights } from './sun'
import { createProgressSource } from './progress'
import { buildTower, TOWER_PARAMS, towerBounds } from './tower'

interface TowerSceneProps {
  className?: string
  onSkyWeights?: (sky: ReturnType<typeof skyAt>) => void
}

export default function TowerScene({ className = '', onSkyWeights }: TowerSceneProps) {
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
      const camera = new THREE.PerspectiveCamera(mobile ? 56 : 40, el.clientWidth / el.clientHeight, 0.1, 120)
      camera.position.set(mobile ? -0.6 : 0, TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight * (mobile ? 0.44 : 0.5), mobile ? 10.5 : 8)
      camera.lookAt(0, TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight * 0.4, 0)

      // 低強度補光：日落低仰角時深色鋼材暗面仍保輪廓，不被橘天吞沒
      const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1f28, 0.55)
      scene.add(hemi)
      const fill = new THREE.DirectionalLight(0xc8d4e6, 0.28)
      fill.position.set(-6, 8, 6)
      scene.add(fill)

      const sun = new THREE.DirectionalLight(0xffffff, 1.0)
      sun.castShadow = true
      const b = towerBounds(TOWER_PARAMS)
      // 正交範圍覆蓋 G(p) 的左右來回掃動與塔高，避免尾段影子裁切／抖動
      const shadowHalfX = 36
      const shadowCam = sun.shadow.camera as any
      shadowCam.left = -shadowHalfX
      shadowCam.right = shadowHalfX
      shadowCam.top = b.max[1] + 12
      shadowCam.bottom = -12
      shadowCam.near = 0.1
      shadowCam.far = 100
      shadowCam.updateProjectionMatrix()
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.bias = -0.0005
      sun.shadow.normalBias = 0.02
      scene.add(sun)

      const groundGeo = new THREE.PlaneGeometry(90, 90)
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
      const progress = createProgressSource()

      let p = progress.get()
      let targetP = p
      let lastYaw = towerYaw(p)
      let lastAzimuth = 0
      let lastElevation = 0
      let swayTime = 0
      let frame = 0
      const clock = new THREE.Clock()

      const onScroll = () => {
        targetP = progress.get()
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onScroll)

      const onResize = () => {
        if (!el) return
        if (el.clientWidth === 0 || el.clientHeight === 0) return
        camera.aspect = el.clientWidth / el.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(el.clientWidth, el.clientHeight)
        onScroll()
      }
      window.addEventListener('resize', onResize)

      // ResizeObserver 確保尺寸與段落錨點變化時重新設定
      const ro = new ResizeObserver(() => onResize())
      ro.observe(el)

      const tick = () => {
        if (cancelled) return
        const dt = clock.getDelta()
        swayTime += dt
        p += (targetP - p) * 0.08

        const sway = Math.sin(swayTime * 0.6) * 0.4
        const sunState = sunAt(p, sway)
        const sky: SkyWeights = skyAt(p)
        const yaw = towerYaw(p)
        // 大樓本體有限角度單向旋轉；影子形狀由 three.js shadow map 自動跟隨
        tower.rotation.y = (yaw * Math.PI) / 180
        // 鏡頭有限繞行：手機 0.8×，桌機 1×，全程無停滯
        const camX = (-1.5 + 3 * p) * (mobile ? 0.8 : 1)
        camera.position.x = baseCamX + camX
        camera.lookAt(towerX * 0.2 + camX * (mobile ? 0.24 : 0.3), TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight * 0.4, 0)
        onSkyWeights?.(sky)

        // 單一來源：S(p) 同時決定 DirectionalLight 位置與地面影子 G(p)
        const S = sunVector(p)
        sun.position.set(S.x, S.y, S.z)
        sun.intensity = sunState.intensity
        const warmth = sunState.warmth
        sun.color.setRGB(1, 1 - warmth * 0.55, 1 - warmth * 0.85)

        // 影子紋理重烘：太陽角度或大樓轉角任一變化 > 0.5° 即重烘
        const azDelta = Math.abs(sunState.azimuth - lastAzimuth)
        const elDelta = Math.abs(sunState.elevation - lastElevation)
        const yawDelta = Math.abs(yaw - lastYaw)
        if (azDelta > 0.5 || elDelta > 0.5 || yawDelta > 0.5) {
          sun.shadow.needsUpdate = true
          lastAzimuth = sunState.azimuth
          lastElevation = sunState.elevation
          lastYaw = yaw
        }

        renderer.render(scene, camera)
        frame = requestAnimationFrame(tick)
      }
      tick()

      cleanup.dispose = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onScroll)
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
