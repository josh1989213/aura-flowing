import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { dictionaries, getInitialLocale, setLocaleInUrl, type Locale } from './i18n'
import { backdropDimAt, clamp01, createProgressSource, parallaxOffsets, stageBgAt } from './scene/progress'
import { closeupAmount, closeupTextScale } from './scene/cameraPose'
import { cityReflectionAmount, orientationToVec2, type OrientationBaseline, type ScreenRect, type Vec2 } from './scene/cupPhysics'
import { CoffeeCupScene, type CupSceneHandle } from './scene/CoffeeCupScene'
import { CupAffordance } from './components/CupAffordance'
import { CupStatic } from './components/CupStatic'
import { RiverbankBackdrop } from './components/RiverbankBackdrop'
import { StoryOverlay } from './components/StoryOverlay'

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// 慢節奏阻尼係數（每幀）：低於舊版 0.18，讓液位與運鏡帶漂浮延遲。
// 拖曳傾杯不走此阻尼，維持即時手感。
const PROGRESS_DAMPING = 0.07
// 第七輪雙遲滯：遠景層用更慢的阻尼（0.035），快速捲動時遠景慢半拍到位。
const FAR_DAMPING = 0.035
// 指標視差量級（px）：遠景 8、中景 18，方向與指標相反；行動版 orientation 減半。
const PTR_FAR_PX = 8
const PTR_MID_PX = 18
// 棲鳥家位（SVG 座標，data-home）：第八輪改停遠景欄杆上橫桿（y=580，腳踩錨點 y=574），
// 須與 RiverbankBackdrop.tsx 的 BIRDS 一致；驚飛對側落點同在橫桿高度。
const BIRD_HOME = [
  { x: 148, y: 574 },
  { x: 200, y: 574 },
  { x: 252, y: 574 },
  { x: 304, y: 574 },
  { x: 356, y: 574 },
] as const

export default function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)
  const [p, setP] = useState(0)
  const [sceneReady, setSceneReady] = useState(false)

  const progressRef = useRef(0)
  const pointerXRef = useRef(0)
  const dragRef = useRef<Vec2>({ x: 0, y: 0 })
  const rootRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLHeadingElement>(null)
  const textRectRef = useRef<ScreenRect | null>(null)
  const aromaBoostRef = useRef(0)
  const handleRef = useRef<CupSceneHandle | null>(null)
  const aromaStartRef = useRef(-10)
  const boostRafRef = useRef(0)
  const backdropRef = useRef<HTMLDivElement>(null)
  const birdSideRef = useRef(0) // 第九輪兩段式：0 = 左棲位，1 = 右側欄杆；第二次 tap 往右飛出畫面後重置回 0
  const birdTlRef = useRef<gsap.core.Timeline | null>(null)
  const birdLastStartRef = useRef(0) // 上次驚飛時間戳：自動觸發 2.5s 內不重複，手動 tap 照常 overwrite 接管
  const autoBirdRef = useRef(false) // 滑入自動驚飛是否已播（p<0.1 時重置）
  const cityLitRef = useRef(false) // 窗燈波浪是否已點亮（首次跨入區間才播，避免重播）

  const onHandleReady = useCallback((handle: CupSceneHandle | null) => {
    handleRef.current = handle
  }, [])

  const onSceneReady = useCallback(() => {
    setSceneReady(true)
  }, [])

  // tap 驚鳥（第九輪）：一律往右飛，兩段式循環——
  // 第 1 次左棲位→右落棲；第 2 次右棲位→飛出右緣淡出→重置回左棲位淡入停棲。
  // 每隻 stagger 0.1s 起飛、飛行期間翅膀 rotation 扇動；連點以 overwrite:auto 為準不堆疊。
  // GSAP x/y 為 SVG transform 絕對座標，起訖皆以絕對座標計算弧頂。
  const scareBirds = useCallback((fromAuto = false) => {
    const birds = backdropRef.current?.querySelectorAll('.riverbank-bird')
    if (!birds || birds.length === 0) return
    const now = performance.now()
    if (fromAuto && now - birdLastStartRef.current < 2500) return
    birdLastStartRef.current = now
    const fromRight = birdSideRef.current === 1
    birdSideRef.current = fromRight ? 0 : 1
    birds.forEach((bird, i) => {
      const home = BIRD_HOME[i] ?? BIRD_HOME[0]
      const rightPerch = { x: 1080 + i * 50, y: 574 }
      const wing = bird.querySelector('.riverbank-bird-wing')
      gsap.killTweensOf(bird)
      if (wing) gsap.killTweensOf(wing)
      // 第十四輪：先展開（-52°→0°，0.18s）再扇翅；樞軸 svgOrigin '0 -10'＝肩部，與靜止 rotate(-52 0 -10) 同源
      let flap: gsap.core.Tween | null = null
      const unfold = wing
        ? gsap.fromTo(
            wing,
            { rotation: -52, svgOrigin: '0 -10' },
            {
              rotation: 0,
              duration: 0.18,
              ease: 'power2.out',
              delay: i * 0.1,
              svgOrigin: '0 -10',
              onComplete: () => {
                flap = gsap.fromTo(
                  wing,
                  { rotation: 12, svgOrigin: '0 -10' },
                  {
                    rotation: -18,
                    duration: 0.18,
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                    svgOrigin: '0 -10',
                  },
                )
              },
            },
          )
        : null
      const stopFlap = () => {
        unfold?.kill()
        flap?.kill()
        if (wing) gsap.set(wing, { rotation: -52, svgOrigin: '0 -10' })
      }
      const curX = Number(gsap.getProperty(bird, 'x')) || (fromRight ? rightPerch.x : home.x)
      const curY = Number(gsap.getProperty(bird, 'y')) || 574
      gsap.set(bird, { opacity: 1 })
      const tl = gsap.timeline({ delay: i * 0.1 + 0.12 })
      if (!fromRight) {
        // 第 1 段：左棲位 → 右側欄杆落棲
        tl.to(bird, {
            x: (curX + rightPerch.x) / 2,
            y: Math.min(curY, rightPerch.y) - 180,
            rotation: 6,
            duration: 0.85,
            ease: 'power2.out',
            overwrite: 'auto',
          })
          .to(bird, {
            x: rightPerch.x,
            y: rightPerch.y,
            rotation: 0,
            duration: 1.4,
            ease: 'power1.inOut',
            onComplete: stopFlap,
          })
      } else {
        // 第 2 段：右棲位 → 右上飛出右緣淡出 → 重置回左棲位淡入
        const exit = { x: 1560 + i * 36, y: 380 }
        tl.to(bird, {
            x: (curX + exit.x) / 2,
            y: Math.min(curY, exit.y) - 80,
            rotation: 6,
            duration: 0.9,
            ease: 'power2.out',
            overwrite: 'auto',
          })
          .to(bird, {
            x: exit.x,
            y: exit.y,
            rotation: 0,
            duration: 1.4,
            ease: 'power1.in',
          })
          .to(bird, {
            opacity: 0,
            duration: 0.35,
            ease: 'power1.out',
            onComplete: () => {
              stopFlap()
              gsap.set(bird, { x: home.x, y: home.y, rotation: 0, opacity: 0 })
              gsap.to(bird, { opacity: 1, duration: 0.5, ease: 'power1.out', delay: 0.15, clearProps: 'opacity' })
            },
          }, '-=0.35')
      }
      if (i === 0) birdTlRef.current = tl
    })
  }, [])

  const onAromaBoost = useCallback(() => {
    if (reducedMotion) return
    aromaStartRef.current = performance.now() / 1000
    cancelAnimationFrame(boostRafRef.current)
    const tick = () => {
      const elapsed = performance.now() / 1000 - aromaStartRef.current
      aromaBoostRef.current = elapsed < 0.2 ? 0.25 * (1 - elapsed / 0.2) : 0
      if (elapsed < 0.2) boostRafRef.current = requestAnimationFrame(tick)
    }
    boostRafRef.current = requestAnimationFrame(tick)
    scareBirds()
  }, [reducedMotion, scareBirds])

  // 第十輪：畫面任意處輕點驚鳥（位移 <12px 且 <500ms；捲動拖曵不誤觸）。
  // 忽略控制列與搖桿內部目標，避免與語系切換／搖桿 tap 雙重觸發。
  useEffect(() => {
    if (reducedMotion) return
    let down: { x: number; y: number; t: number } | null = null
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null
      if (target?.closest('button, a, input, select, textarea, .cup-affordance, .demo-controls')) {
        down = null
        return
      }
      down = { x: e.clientX, y: e.clientY, t: performance.now() }
    }
    const onUp = (e: PointerEvent) => {
      if (!down) return
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      const held = performance.now() - down.t
      down = null
      if (dist < 12 && held < 500) onAromaBoost()
    }
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [reducedMotion, onAromaBoost])

  // 第十輪：首次滑入河岸段（p 上跨 0.30）自動驚飛一次，滑回 p<0.1 後重置可再播。
  useEffect(() => {
    if (reducedMotion) return
    if (p < 0.1) {
      autoBirdRef.current = false
      return
    }
    if (p >= 0.3 && !autoBirdRef.current) {
      autoBirdRef.current = true
      scareBirds(true)
    }
  }, [p, reducedMotion, scareBirds])

  // 第十一輪：桌面 Hover 到棲鳥整群驚飛（僅 pointer:fine；命中矩形熱區在 Bird 內）。
  // 2.5s 守衛避免鳥在游標下煽動連環觸發；手機維持 tap-anywhere＋滑入自動飛。
  useEffect(() => {
    if (reducedMotion) return
    if (!window.matchMedia('(pointer: fine)').matches) return
    const root = backdropRef.current
    if (!root) return
    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null
      if (!target?.closest('.riverbank-bird-hit')) return
      if (performance.now() - birdLastStartRef.current < 2500) return
      scareBirds()
    }
    root.addEventListener('pointerover', onOver)
    return () => root.removeEventListener('pointerover', onOver)
  }, [reducedMotion, scareBirds])

  const onDragVec2 = useCallback((vec: Vec2) => {
    dragRef.current = vec
    handleRef.current?.setDragVec2(vec)
  }, [])

  const onDragEnd = useCallback(() => {
    dragRef.current = { x: 0, y: 0 }
    handleRef.current?.setDragVec2({ x: 0, y: 0 })
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => {
      mq.removeEventListener('change', onChange)
      cancelAnimationFrame(boostRafRef.current)
    }
  }, [])

  useEffect(() => {
    const measure = () => {
      const el = document.querySelector('.story-overlay__inner')
      if (!el) {
        textRectRef.current = null
        return
      }
      const r = el.getBoundingClientRect()
      textRectRef.current = r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null
    }
    measure()
    const id = window.setInterval(measure, 400)
    window.addEventListener('resize', measure)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('resize', measure)
    }
  }, [locale, p, reducedMotion])

  useEffect(() => {
    const dict = dictionaries[locale]
    document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant' : locale
    document.title = dict.title
  }, [locale])

  // 店名蒸氣凝字：逐字由模糊上漂凝聚成形（reduced-motion 直接顯示，不跑 timeline）
  useLayoutEffect(() => {
    if (reducedMotion) return
    const chars = brandRef.current?.querySelectorAll('.brand-mark__char')
    if (!chars || chars.length === 0) return
    const tween = gsap.fromTo(
      chars,
      { opacity: 0, y: -12, scale: 1.12, filter: 'blur(8px)' },
      {
        opacity: 1, y: 0, scale: 1, filter: 'blur(0px)',
        duration: 0.9, ease: 'power2.out', stagger: 0.07,
        clearProps: 'filter,transform',
      },
    )
    return () => { tween.kill() }
  }, [reducedMotion])

  // 第七輪互動：窗燈波浪、指標/orientation 雙層 quickTo 視差、渡輪＋霧帶（Tier 3）。
  // 全部 GSAP 走既有 ticker，不新增手寫 rAF；unmount/reducedMotion 切換時 kill。
  useEffect(() => {
    if (reducedMotion) return
    const root = backdropRef.current
    if (!root) return
    const farPtr = root.querySelector('.riverbank-far-ptr')
    const midPtr = root.querySelector('.riverbank-mid-ptr')
    const ferry = root.querySelector('.riverbank-ferry')
    const mist = root.querySelector('.riverbank-mist')
    const cleanups: Array<() => void> = []
    if (farPtr && midPtr) {
      const farX = gsap.quickTo(farPtr, 'x', { duration: 0.9, ease: 'power3.out' })
      const farY = gsap.quickTo(farPtr, 'y', { duration: 0.9, ease: 'power3.out' })
      const midX = gsap.quickTo(midPtr, 'x', { duration: 0.9, ease: 'power3.out' })
      const midY = gsap.quickTo(midPtr, 'y', { duration: 0.9, ease: 'power3.out' })
      const apply = (nx: number, ny: number) => {
        const s = window.innerWidth <= 767 ? 0.5 : 1
        farX(-nx * PTR_FAR_PX * s)
        farY(-ny * PTR_FAR_PX * 0.4 * s)
        midX(-nx * PTR_MID_PX * s)
        midY(-ny * PTR_MID_PX * 0.4 * s)
      }
      if (window.matchMedia('(pointer: fine)').matches) {
        const onPointer = (e: PointerEvent) => {
          const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
          const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
          apply(nx, ny)
        }
        window.addEventListener('pointermove', onPointer, { passive: true })
        cleanups.push(() => window.removeEventListener('pointermove', onPointer))
      } else {
        let baseline: OrientationBaseline | null = null
        const onOrient = (e: DeviceOrientationEvent) => {
          if (e.beta === null || e.gamma === null) return
          if (!baseline) baseline = { beta: e.beta, gamma: e.gamma }
          const v = orientationToVec2(e.beta, e.gamma, baseline)
          apply(v.x, v.y)
        }
        window.addEventListener('deviceorientation', onOrient, { passive: true })
        cleanups.push(() => window.removeEventListener('deviceorientation', onOrient))
      }
    }
    let ambientTweens: gsap.core.Tween[] = []
    const startAmbient = () => {
      ambientTweens.forEach((t) => t.kill())
      ambientTweens = []
      // 第十一輪：手機也跑渡輪（放慢約 36s）；霧帶維持只在 >767px（手機 CSS 亦隱藏）
      const isMobile = window.innerWidth <= 767
      if (ferry) {
        gsap.set(ferry, { x: 90, y: 592 })
        ambientTweens.push(gsap.to(ferry, { x: 1120, duration: isMobile ? 36 : 28, ease: 'none', yoyo: true, repeat: -1 }))
        ambientTweens.push(gsap.to(root.querySelectorAll('.riverbank-ferry-light'), { opacity: 0.35, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
      }
      if (mist && !isMobile) {
        gsap.set(mist, { x: 0 })
        ambientTweens.push(gsap.to(mist, { x: -180, duration: 40, ease: 'none', yoyo: true, repeat: -1 }))
      }
    }
    startAmbient()
    const onResize = () => startAmbient()
    window.addEventListener('resize', onResize)
    cleanups.push(() => {
      window.removeEventListener('resize', onResize)
      ambientTweens.forEach((t) => t.kill())
    })
    return () => {
      cleanups.forEach((fn) => fn())
      if (farPtr) gsap.killTweensOf(farPtr)
      if (midPtr) gsap.killTweensOf(midPtr)
    }
  }, [reducedMotion])

  // 窗燈波浪（第十三輪）：只動 scale、不動 opacity——舊版 opacity:0 起跳造成「一秒全滅」。
  // 亮度全程交 CSS 保底公式＋每窗呼吸（filter），波浪只作縮放浮現的水波。
  useEffect(() => {
    if (reducedMotion) return
    const glow = cityReflectionAmount(p)
    const windows = backdropRef.current?.querySelectorAll('.riverbank-window')
    if (!windows || windows.length === 0) return
    if (!cityLitRef.current && glow > 0.25) {
      cityLitRef.current = true
      const wave = gsap.fromTo(windows, { scale: 0.45, transformOrigin: 'center center' }, { scale: 1, duration: 0.5, ease: 'power2.out', stagger: { each: 0.06, from: 'center' }, clearProps: 'transform' })
      return () => {
        wave.kill()
        gsap.killTweensOf(windows)
        gsap.set(windows, { clearProps: 'transform' })
      }
    }
    if (cityLitRef.current && glow < 0.05) {
      cityLitRef.current = false
      gsap.killTweensOf(windows)
      gsap.set(windows, { clearProps: 'transform' })
    }
    return undefined
  }, [p, reducedMotion])

  // 第十二輪：舊整幕 flicker 退役——每窗呼吸由 CSS keyframes（filter brightness）負責，
  // 週期/相位由 RiverbankBackdrop seeded inline 設定，與波浪 opacity 互不干涉。

  useEffect(() => {
    return () => {
      birdTlRef.current?.kill()
      const birds = backdropRef.current?.querySelectorAll('.riverbank-bird')
      if (birds) {
        gsap.killTweensOf(birds)
        const wings = backdropRef.current?.querySelectorAll('.riverbank-bird-wing')
        if (wings) gsap.killTweensOf(wings)
      }
      cityLitRef.current = false
    }
  }, [reducedMotion])

  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 0
      setP(0)
      return
    }
    const source = createProgressSource()
    let damped = 0
    let farDamped = 0
    let lastRenderedP = -1
    let lastFarP = -1
    let raf = 0
    const loop = () => {
      const goal = source.get()
      damped += (goal - damped) * PROGRESS_DAMPING
      farDamped += (goal - farDamped) * FAR_DAMPING
      if (Math.abs(goal - damped) < 0.0004) damped = goal
      if (Math.abs(goal - farDamped) < 0.0004) farDamped = goal
      const value = clamp01(damped)
      const farValue = clamp01(farDamped)
      progressRef.current = value
      // 量化：Δ≥0.004 才提交 React 狀態並直寫 CSS 變數，避免逐幀 re-render 閃爍
      // 第七輪：中景吃現行 damped、遠景吃慢速 farDamped（雙遲滯），同區塊直寫四支變數
      if (
        Math.abs(value - lastRenderedP) >= 0.004 ||
        Math.abs(farValue - lastFarP) >= 0.004 ||
        value === 0 ||
        value === 1
      ) {
        lastRenderedP = value
        lastFarP = farValue
        const cu = closeupAmount(value)
        const off = parallaxOffsets(farValue, value, cu)
        const root = rootRef.current
        if (root) {
          root.style.setProperty('--closeup', String(cu))
          root.style.setProperty('--closeup-text-scale', String(closeupTextScale(cu)))
          root.style.setProperty('--story-opacity', String(1 - cu * 0.35))
          root.style.setProperty('--parallax-far', `${off.farY}px`)
          root.style.setProperty('--parallax-mid', `${off.midY}px`)
          root.style.setProperty('--city-glow', String(cityReflectionAmount(value)))
          root.style.setProperty('--backdrop-dim', String(backdropDimAt(value)))
        }
        setP(value)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const onPointer = (e: PointerEvent) => {
      pointerXRef.current = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [reducedMotion])

  const dict = dictionaries[locale]
  const closeup = reducedMotion ? 0 : closeupAmount(p)
  // 由 p 緩移背景：深咖啡 #4A3423 → #241407（方案 A，demo 自有 token，不引入本站色票）
  const stageStyle = {
    '--stage-bg': stageBgAt(p),
    '--closeup': closeup,
    '--closeup-text-scale': closeupTextScale(closeup),
    '--story-opacity': 1 - closeup * 0.35,
    '--parallax-far': `${parallaxOffsets(p, p, closeup).farY}px`,
    '--parallax-mid': `${parallaxOffsets(p, p, closeup).midY}px`,
    '--city-glow': cityReflectionAmount(p),
    '--backdrop-dim': backdropDimAt(p),
  } as React.CSSProperties

  return (
    <div ref={rootRef} className={`demo-root${reducedMotion ? ' reduced-motion' : ''}`} style={stageStyle}>
      {!reducedMotion && <div className="story-track" aria-hidden="true" />}

      <StoryOverlay
        p={p}
        dict={dict}
        locale={locale}
        reducedMotion={reducedMotion}
      />

      <div className="demo-controls">
        <h1 ref={brandRef} className="brand-mark" aria-label="Esquerra del Riu">
          {'Esquerra del Riu'.split('').map((ch, i) => (
            <span key={i} className="brand-mark__char" aria-hidden="true">{ch === ' ' ? '\u00A0' : ch}</span>
          ))}
        </h1>
        <div className="lang-switch" role="group" aria-label={dict.langLabel}>
          {(['en', 'zh-TW', 'es'] as const).map((code) => (
            <button
              key={code}
              type="button"
              className="lang-switch__btn"
              aria-current={code === locale ? 'true' : undefined}
              onClick={() => {
                setLocale(code)
                setLocaleInUrl(code)
              }}
            >
              {code === 'zh-TW' ? '繁' : code.toUpperCase()}
            </button>
          ))}
        </div>
        <a
          className="back-link"
          href="/"
          onClick={(event) => {
            if (window.top && window.top !== window.self) {
              try {
                event.preventDefault()
                window.top.location.assign('/')
              } catch {
                // Cross-origin: let the anchor's href="/" handle it.
              }
            }
          }}
        >{dict.backToSite}</a>
      </div>

      <div ref={backdropRef}>
        <RiverbankBackdrop />
      </div>

      <aside
        className={`cup-stage${closeup > 0.02 ? ' cup-stage--closeup' : ''}${sceneReady || reducedMotion ? ' cup-stage--ready' : ''}`}
        aria-label={dict.affordanceHint}
      >
        {reducedMotion ? (
          <CupStatic />
        ) : (
          <>
            <CoffeeCupScene
              progressRef={progressRef}
              pointerXRef={pointerXRef}
              aromaBoostRef={aromaBoostRef}
              textRectRef={textRectRef}
              dragRef={dragRef}
              onHandleReady={onHandleReady}
              onReady={onSceneReady}
            />
            <CupAffordance
              hint={dict.affordanceHint}
              handleRef={handleRef}
              onDragVec2={onDragVec2}
              onDragEnd={onDragEnd}
              onTap={onAromaBoost}
            />
          </>
        )}
      </aside>
    </div>
  )
}
