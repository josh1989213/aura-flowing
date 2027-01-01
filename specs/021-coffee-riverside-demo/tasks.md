# Tasks：巴塞隆納河岸咖啡店 Demo

**對應**：[plan.md](./plan.md) · [uiux-spec.md](../002-demo-repertoire/coffee-roastery/uiux-spec.md)
**任務級距**：L3 Heavy
**狀態**：進行中

每項可獨立驗收，依序勾選。

---

## 文件與決策

- [x] **T-001** `runs/decisions/2026-12-29-coffee-riverside-demo.md` 三段式決策已寫
- [x] **T-002** `specs/002-demo-repertoire/coffee-roastery/uiux-spec.md` 已寫（U1 色票／字體／報紙版面／動效預算／三語 i18n／本站汙染檢查）
- [x] **T-003** `specs/002-demo-repertoire/tasks.md` 的 T-024 已勾選
- [ ] **T-004** 5175 無 listener 衝突且 `node scripts/check-dev-ports.mjs` exit 0（不改 `ports:source`）

## 骨架與基礎層

- [ ] **T-005** `apps/demos/coffee-roastery/` 骨架完成：`npm run build` 成功、`node scripts/check-demo-tsconfig.mjs` exit 0
- [ ] **T-006** `src/styles/tokens.css`：U1 色票／報紙 `#E8DEC6`／零圓角／無 box-shadow／木紋 grain，通過 `check:demo-isolation`
- [ ] **T-007** `src/i18n/` 三語（en / zh-TW / ja）S1–S6、Huila & Guji、Marta Soler、`Esquerra del Riu` 配方三列、虛構咖啡店宣告、熱區提示；`App.tsx` 無硬編碼 UI 字串
- [ ] **T-008** `src/scene/progress.ts`：`[data-story-anchor]` 六段等權重 `p ∈ [0,1]`，單調且阻尼收斂

## 報紙翻頁與分鏡

- [ ] **T-009** `NewspaperStack.tsx` 六頁 sticky 堆疊，正面刊頭 `EL RIU`／1px 分欄線、背面 `#E8DEC6` `backface-visibility: hidden`
- [ ] **T-010** `u = clamp((p-i/6)*6,0,1)` 左下角 `transform-origin: 0 100%`：`0→0.30` 掀角 `-22deg`、`0.30→1` 整頁 `-115deg`＋淡出；可逆
- [ ] **T-011** S1–S6 內容與時間軸 `15:30→17:00`；移除 S3 額外 pin；翻頁時抑制光斑／葉影維持 ≤2 元素
- [ ] **T-012** S2 菜單卡／S4 配方卡 hover／tap 200ms 僅頁平整時啟用，S4 1px 木色引線指向杯口

## 物理與 3D 咖啡杯

- [ ] **T-013** RED→GREEN：`cupPhysics.test.ts` 先失敗再實作 `cupPhysics.ts`；`cupTilt` 非整數比／事件 2.5s 收斂 ≤0.3°／clamp ±2.5°
- [ ] **T-014** `sloshStep` 阻尼諧振子 10,000 步無 NaN、液面 0.92→0.80→0.65→0.30 不穿杯壁／杯底
- [ ] **T-015** `latteWarp` $\beta(p)$ 漸增、UV 不越界
- [ ] **T-016** `CoffeeCupScene.tsx`：動態 `import('three')`、pixelRatio ≤2／行動 1.5、杯身 Lathe＋杯耳 Tube、64×24 液面 mesh、SDF 拉花、3 條蒸氣 ribbon、Hemisphere＋斜陽＋河面 rim、pointer X 連動
- [ ] **T-017** 離開時 `cancelAnimationFrame` + `renderer.dispose` + geometry/material.dispose + 移除 listener／ResizeObserver

## 互動與降級

- [ ] **T-018** `CupAffordance.tsx`：≥44×44px 固定熱區（z=3）、1px `--clay` 同心細圓 opacity 0.55、三語提示
- [ ] **T-019** S3 首次攤平播 2×600ms 擴散（間隔 200ms），播完停、點過永不復播；無限浮動 = 0
- [ ] **T-020** 手機 Pointer Events 水平拖曳（`dragTilt` ±2.5°、放開阻尼回正）與輕點（P2）、`touch-action: pan-y` 保留垂直翻頁；S2／S4 原料列 tap ≥44px 連動蒸氣 200ms
- [ ] **T-021** `prefers-reduced-motion: reduce`：不建翻頁 transform／ScrollTrigger、不 `import('three')`、不綁手勢與脈衝、六頁垂直靜態堆疊、靜態杯 WebP、S2／S4 僅純色彩回饋

## 主站接線

- [ ] **T-022** `content/projects/coffee-brand.md` 回填 `demoSlug: coffee-roastery`
- [ ] **T-023** 停 dev servers → `pnpm --filter web seed` → `-Restart`，D1 `demo_slug` 生效
- [ ] **T-024** 錄製 3 秒 16:10 hover 影片至 `content/media/` 並補 `cardVideo`（ffmpeg H.264/yuv420p/faststart/-an/-t 3/-crf 30，<500 KB）

## 驗證與交付

- [ ] **T-025** `npx vitest run`、`npx tsc --noEmit`、`npm run build`（dev servers 停機時）
- [ ] **T-026** `pnpm typecheck`、`pnpm lint`、`pnpm test`、`node scripts/check-all.mjs` 全綠／SKIP
- [ ] **T-027** Playwright 375／768／1024／1440px × `p=0/0.08/0.17/0.25/0.42/0.50/0.58/0.75/1` 視覺回歸，含掀角中段、背面可見、翻頁不遮杯
- [ ] **T-028** 375px 輕點／水平拖曳 500ms 內 slosh 可感知、垂直捲動仍翻頁、2 次邀請脈衝播完即停、reduced-motion 降級正確
- [ ] **T-029** 列出 `git status --short` 待送出清單交付使用者確認（不 commit／push／deploy）
