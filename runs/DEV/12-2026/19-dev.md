# Dev Log — 2026-12-19（P4 動效系統）

## 做了什麼

P4 動效系統（L3 Heavy），採 D 方案：分層漸進。計畫見
`specs/009-motion-system/`（plan/tasks），工作期決策見
`runs/decisions/2026-12-19-motion-system.md`。

**產出**

- 依賴：`gsap`、`@gsap/react`、`three`、`@types/three`。
- `lib/motion/config.ts`：MASTER 6.1 參數的唯一程式化來源
  （enter 0.6 / exit 0.25 / shift 16 / stagger 0.04 / scrub 0.6 / parallax 120
  / magnetic 0.25 / damping 0.05）。
- `lib/motion/reduced-motion.ts`：`useReducedMotion()`，監聽 media query 變化。
- `lib/motion/useMotion.ts`：掃描 `[data-motion]`，`permeate` 用 ScrollTrigger
  一次性進場（`expo.out`、opacity 先行、y 16px），`current` 用 scrub 視差，
  位移上限 120px。只處理最外層宣告元素，確保每視窗同時最多 2 個動畫。
- `components/motion/MotionProvider.tsx`：掛在 `(site)/layout.tsx`，
  集中 `gsap.registerPlugin` 與 `matchMedia` 清理。
- `components/motion/PageTransition.tsx` + `(site)/template.tsx`：路由墨幕，
  進場 600ms `yPercent`。
- CSS：`.motion-permeate` / `.motion-current` 與 `.card-hover-sweep` 掃光
  （朱色 20% 峰值）；`Button` / `Tag` / `FilterBar` / `Nav` 的時長改走
  `var(--ease-enter)`。
- `components/hero/MaskHeading.tsx`：Hero 標題逐詞遮罩上升（不用 SplitText）。
- `components/home/MagneticList.tsx`：能力清單桌面磁吸（`gsap.quickTo`，
  0.25，`min-width: 768px` 才啟用）。
- `components/home/ProcessLine.tsx`：流程線以 `stroke-dashoffset` 隨滾動繪製。
- `components/hero/InkScene.tsx`：three.js 墨暈 shader，動態 `import('three')`，
  pixel ratio 上限 2（手機 1.5），pointer 阻尼 0.05，unmount 時
  `geometry/material/renderer.dispose()` + `cancelAnimationFrame`。
- `components/hero/InkStatic.tsx`：reduced-motion 或窄螢幕時的靜態墨暈 SVG。

**修正**

- Hero 墨暈場景（依 `runs` 之外的計畫 `hero_ink_scene_fix`）：
  - 同心圓原本在 `live` 一變 true 就硬切換，改為 `ready` state：canvas 第一個 frame
    真正渲染後才把圓環以 `opacity` transition 淡出，canvas 同時以 Web Animations
    API 淡入；three.js 載入失敗時圓環留在畫面上，即降級。
  - shader 從 3 層 fbm、均勻衰減、alpha 0.6 改為 5 層 fbm + domain warp、
    邊界寬度 0.12 的 `smoothstep`、紙紋噪聲、alpha 上限 0.9，墨跡有濃淡與
    不規則邊，而不是一團藍霧。
  - 同心圓改畫進 shader，與墨共用同一個距離場：墨的半徑由 `uProgress`
    在 1.8 秒內 expo-out 從 0.15 長到 1.05，前緣經過的圓環依序被吞食，
    圓環透明度隨進度收尾。桌機不再疊 SVG；載入期間欄位留白，
    reduced-motion 與窄螢幕仍只顯示 `InkStatic`。
  - `canvasHost` 改為 portal 到 `document.body` 的 `fixed inset-0 -z-10 pointer-events-none`
    視窗層，墨不再被右欄或 Hero section 裁切；Hero 右欄只留版面高度。
  - shader 加 `uDeform` / `uRingIn` / `uFeed`：圓環與墨共用同一個變形距離場，
    三段重疊的 expo-out 時間軸（0–0.6s 圓環淡入、0.4–2.6s 變形、1.0–3.2s 墨吞食），
    圓環以 `float(i) * 0.04` 錯開逐一被吸走。
  - 滾動速度餵養 `uFeed`（feed-only，上下滾動皆算），能量以 0.96 每 frame 衰減，
    墨在停止滾動後緩慢收回；pointer 改監聽 window（canvas 已 pointer-events-none）。
  - 墨團中心右移（`p.x -= 0.45`）；沿 `uScroll`（頁面捲動比例）的蜿蜒路徑
    `pathX` / `pathScale` 流動，六段取樣形成拖尾，尾端權重每段乘 0.55、
    半徑每段加 0.04（越尾越淡越散），取樣間距隨 `uVelocity` 放大（滾越快尾巴越長）；
    墨的 alpha 上限降到 0.32，圓環維持 intro 亮度。
  - 墨頭再縮小（`mix(0.06, 0.30, uProgress) + uFeed * 0.35`）、取樣間距拉到 0.07、
    尾端權重改乘 0.45，拖尾才不會被頭部吞掉。
  - 接著再把本體放大加深（`mix(0.14, 0.48, …) + uFeed * 0.4`、alpha 0.5）：
    左右漂移改由 `uTime` 的雙層 fbm 驅動（靜止時也會動），上下仍跟隨 `uScroll`，
    拖尾取樣同時往回取時間（x）與捲動（y）。
  - 位置、左右幅度與尾巴再調：`pathY` 乘數 2.4 → 2.0、偏移 -0.15（墨落中央偏下，
    圓環轉換後仍在視線內）；`pathX` 去掉固定 +0.35 右偏，慢層 1.1 → 2.4、快層 0.25 → 0.6
    （整體仍靠右是靠 `p.x -= 0.45`）；拖尾取樣間距 0.07 → 0.12、每段半徑 +0.03 → +0.05、
    權重 0.45 → 0.62，六段總長約 0.42 → 0.72，尾巴伸出頭部之外且淡得慢一點。
- hydration mismatch：`useMotion` 原本在 effect 裡用 `gsap.set(item, { opacity: 0 })`
  直接改 server 渲染的節點，dev 的 HMR 比對會報
  「a tree hydrated but some attributes ... didn't match」。第二版改成切換
  `className`（`motion-reveal` / `motion-pending`）仍會報同一個錯，因為 Fast Refresh
  比對的是屬性。最終改用 Web Animations API（`element.animate` + `fill: 'both'` +
  `pause()`，進入視窗才 `play()`）：動畫不寫入任何 DOM 屬性，hydration 永遠一致；
  視差加 `immediateRender: false`。
- token gate 抓到掃光的 `--vermilion` 不在白名單：class 改名為
  `card-hover-sweep`，讓 gate 依 selector 判定為白名單第 2 項。
- `InkScene` 原本硬編碼兩個 hex，改為從 `getComputedStyle` 讀 token。
- `MaskHeading` 的 effect cleanup 回傳值不是 `Destructor`，改為大括號包裹。
- `useMotion` 的 `closest` 多傳了第二個參數，改為自行檢查 root 範圍。

## CTA 墨團聚合成朱印

- CTA 去掉 `bg-ink-100`，文字改暗底配色（`ink-100` / `ink-300` / `indigo-300`），
  WhatsApp 按鈕改 `surface="dark"`；email 連結改用 `--indigo-300`（6.30 AA）。
- 版面改 12 欄 grid：章只有一顆（`SealStamp`），手機在標題右側（`1fr auto`），
  桌機移到第 9 欄右側，作為墨聚合的錨點。
- `SealStamp`：可點擊的 WhatsApp 連結（52px 章），`IntersectionObserver`
  觸發一次 WAAPI 蓋印（scale 1.6 → 1、rotate -14deg → -3deg，520ms expo-out），
  reduced motion 不建立動畫；focus ring 用 `--indigo-300`。
- `InkScene` 新增 `uConverge` / `uSealCenter` / `uSealSize` / `uSeal`：
  六段拖尾取樣點全部 `mix` 向章的位置，距離場由圓形過渡到方形（Chebyshev），
  顏色由墨藍轉朱，聚合時 alpha 上限 0.5 → 0.9。每 6 frame 量一次 rect，
  `uConverge` 每 frame 阻尼 0.08 逼近目標。
- `lib/motion/converge.ts`：`convergeProgress`（smoothstep 0.85 → 0.3 視窗）
  與 `sealAnchorToShader`（DOMRect → shader q 座標）兩個純函式 + 9 個測試。
- 後續調整：章移到按鈕上方；shader 維持圓形距離場並以 fbm 讓邊緣不平整、
  六段取樣各保留偏移與半徑、聚合 alpha 0.9 → 0.38；`SEAL_SPILL` = 1.7
  讓墨比章大，朱色從章邊溢出。
- 蓋章序列：聚合進度改由章中心驅動（1.0 vh → 0.6 vh，之後停留），
  `fray` / `soft` 改與半徑同尺度（原本把墨吃掉）、alpha 0.38 → 0.5；
  `InkScene` 在聚合 ≥ 0.95 時發 `ink:seal-converged`，`SealStamp` 收到才播放
  蓋章動畫（內層 span，帶回彈），無 shader 時 1200ms fallback。
- 對位修正：墨的距離場在 warp 後的 `q` 空間，而章的位置原本只換算到 `p`；
  `fbm` 值域恆正使墨永遠偏在章左下方。改為把章的位置也推過同一個 warp
  （`sealQ`），拖尾收向 `sealQ + jitter`。canvas host 加 `data-ink-layer`，
  `SealStamp` 有 shader 時只等事件（5s 保險），無 shader 才用 1200ms fallback。

## 驗證輸出

- typecheck（`tsc --noEmit`）：exit 0（Hero 修正後重跑）
- lint（`eslint .`）：exit 0（1 個既有 warning，`ConsentBanner.test.tsx` 未使用的 `vi`）
- test（`vitest run`）：17 files / 80 tests passed（Hero 修正後重跑）
- gates（`node scripts/check-all.mjs`）：六個 gate 全 PASS（Hero 修正後重跑）
- build（`pnpm --filter web build`）：exit 0
- three.js 只在延遲 chunk（`63d2ba32…`、`9d78c252…`），預渲染 HTML 未引用
- CTA 朱印後重跑：typecheck exit 0、lint exit 0（同一既有 warning）、
  test 18 files / 88 tests passed、六個 gate 全 PASS

## 待人工驗收

- DevTools 切 `prefers-reduced-motion: reduce`：無 GSAP 動畫、Network 無 three.js
- 每視窗動畫元素 ≤ 2
- 375 / 768 / 1024 / 1440 四寬度目視與截圖
