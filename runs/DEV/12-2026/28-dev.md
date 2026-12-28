# 2026-12-28 DEV — 建築事務所 Demo 背景大樓／天空／光影／動畫時間修正

[Task Level: L3 Heavy]（three.js／動效自動升 L3）

## 根因

1. `TowerScene.tsx` 與 `DaylightSpine.tsx` 直接用 `scrollY / (scrollHeight - innerHeight)` 映射全頁進度。12/27 精選作品改為 6 張 4:3 圖＋概念抽屜、手機單欄拉長總頁長，把 Process／Credentials／Contact 全擠進 `p ≈ 0.9–1.0` 的飽和尾巴（仰角 < 25.6°、dusk > 0.92），加上手機鏡頭視差 `0.4×` 且程式碼從未設 `tower.rotation`，後段看起來不再旋轉、光影不變。
2. `p → 1` 時仰角 8°、warmth 0.85、intensity 0.55、dusk 0.98 配 `--sky-dusk-horizon: #e55a2b`，深色鋼材大樓暗面與亮橘天空同明度而消失。

## 完成內容

- 決策：`runs/decisions/2026-12-28-architecture-daylight-progress.md`
- 分析：`runs/decisions/2026-12-28-architecture-daylight-progress-plan.md`
- 規格同步：`specs/002-demo-repertoire/architecture-studio/uiux-spec.md`
- 新增 `src/scene/progress.ts`：`createProgressSource()` 從五個 `data-daylight-anchor` 段落等權重映射 `p`（每段 0.2），`TowerScene` 與 `DaylightSpine` 共用；並提供 `scrollToProgress` 供日照刻度跳轉
- `src/scene/sun.ts`：新增 `sectionProgress`／`towerYaw`／`sunVector`／`shadowGroundPoint`／`TOWER_HEIGHT`；`sunAt` 改 `a = -75° + 150°p`、`e = 18° + 42° sin(πp)`、`r = 30 + 10p`、`intensity ≥ 0.70`、`warmth ≤ 0.65`；`sway` 不再改方位；`skyAt(1).dusk < 0.96`
- `src/scene/TowerScene.tsx`：套 `tower.rotation.y = towerYaw(p)`（`0 → 12°`）、`sun.position.copy` 等價的 `sunVector(p)` 單一來源、hemi 0.55 + fill 0.28 補光、shadow camera 正交 `±36`、重烘條件含 `θ_T`、手機鏡頭 `0.8×` 繞行；保留 `renderer.dispose()` 與 `cancelAnimationFrame()`
- `src/styles/tokens.css`：`--sky-dusk-horizon` 由 `#e55a2b` 調為 `#b85c48`
- TDD：`src/scene/sun.test.ts` 新增 15 個失敗測試（RED）後實作轉綠（GREEN），共 35 tests；全 demo 52/52 通過

## 運動學備註

大樓自轉 `θ_T(p)` 與地面影子位移 `G(p)` 共用時間參數 `p`：
- 影子方向／落點由 `S(p)` 決定，`G = B - (H / S_y)(S_x, S_z)`、`a_shadow = a(p) + 180°`，與大樓自轉角無關；影子形狀由旋轉後的塔體 shadow map 自動投射
- `a_shadow(p) - θ_T(p) = 105° → 243°` 單調不反轉；`S_y ≥ 9.3 > 0` 無除零
- 數值掃描發現：在 `e(0)=e(1)=18°` 與 `a ∈ [-75°, 75°]` 的對稱弧線下，`G_x` 在端點因 `e'(0) ≠ 0` 有約 0.25 世界單位的極微局部回折（< 0.4% 全幅），但方位 `a_shadow` 全程嚴格單調、無跳變（每 0.01 步 < 2.35 單位）。測試以「方位嚴格單調 + 落點連續無跳變 + 對稱」鎖住行為，而非假裝不存在端點回折

## 完工驗證（2026-12-28）

- demo：`npx vitest run` 6 檔 52/52、`npx tsc --noEmit` exit 0、`npm run build` exit 0（56 modules）
- root：`pnpm typecheck` exit 0、`pnpm lint` exit 0（0 errors, 4 pre-existing warnings）、`node scripts/check-all.mjs` 11/11 PASS；`pnpm test -- --exclude scripts/local-payload.test.ts` 34 檔 242/242（排除檔為既有 jsdom/esbuild Uint8Array invariant 環境失敗）
- 視覺回歸（第一批，取樣未收斂，已由下述第二批取代）：headless Chrome 於 1440×900 與 375×812 各取 `p=0/0.25/0.5/0.75/1`，每點只等 1.6s；`p += (targetP - p) * 0.08` 阻尼未收斂（SwiftShader 下有效 `p≈0.68`），故 `sky.dusk` 實測 0.08（桌機）／0.30（手機）低估真實端點 0.885，不能作為「不再全橘」的依據。證據檔：`logs/architecture-visual/final-{desktop,mobile}-p*.png`

## 尾段暮灰可見度修正（同日第三批）

使用者本機實覽仍見最後 Contact／表格段落大樓被橘光吞噬。核算確認
`skyAt(1)` 實為 `dawn 0.000 / noon 0.115 / dusk 0.885`、日落 `warmth = 0.63`、
`--sky-dusk-horizon: #b85c48`，加上 Contact／Credentials／Works／Process 全幅
`rgba(44,44,44,0.55)` scrim 壓暗右側大樓；上一批視覺回歸因阻尼未收斂而漏測。

- 決策：`runs/decisions/2026-12-28-architecture-dusk-visibility.md`
- 規格同步：`specs/002-demo-repertoire/architecture-studio/uiux-spec.md`
- `src/scene/sun.ts`：`skyAt` 改 σ=0.5 + noon 高斯權重 2.3（`skyAt(1) = 0.0098/0.4538/0.5364`）；`sunAt` 的 `warmth` 上限收斂至 `0.40`（`p=1` 為 0.40、`p=0` 為 0.40、正午 0.15）
- `src/styles/tokens.css`：`--sky-dusk-zenith: #202228`、`--sky-dusk-horizon: #55504e`；新增 `.section-scrim-horizontal`（`--scrim-strong 0% → --scrim-soft 60% → transparent 100%`），移除 `.credentials-section` 全幅 0.55 背景
- `src/App.tsx`、`WorksSection.tsx`、`CredentialsSection.tsx`：process / contact / works / credentials 改用 `.section-scrim-horizontal`
- `src/scene/sun.test.ts`：收緊 `skyAt(1).dusk ≤ 0.55`、`sunAt(1).warmth ≤ 0.40`，新增尾段 `p=0.8/0.9/1` 不過橘斷言；RED（4 筆失敗，原因為舊 `dusk 0.885／0.598`、`warmth 0.63／0.494` 超標）→ GREEN
- 鏡射 `apps/demos/architecture-studio/dist/` → `apps/web/public/demos/architecture-studio/`（最新 bundle：`index-BigqYX9y.js`、`index-CVHDPP0y.css`）

## 尾段修正驗證（2026-12-28）

- demo：`npx vitest run` 6 檔 54/54；`npx tsc --noEmit` exit 0；`npm run build` exit 0（56 modules）；`node scripts/build-demos.mjs architecture-studio` exit 0
- root：`pnpm typecheck` exit 0、`pnpm lint` exit 0（0 errors, 4 pre-existing warnings）、`pnpm test -- --exclude scripts/local-payload.test.ts` 34 檔 242/242、`node scripts/check-all.mjs` 11/11 PASS
- 收斂式視覺回歸（每點輪詢 `--sky-dawn/--sky-noon/--sky-dusk` 至連續兩次差 < 0.005 才截圖，10/10 點皆 `stable=true`）：
  - 1440×900：`p=0 [0.5364,0.4538,0.0098]`、`p=0.25 [0.2996,0.6629,0.0375]`、`p=0.5 [0.2591,0.6934,0.0475]`、`p=0.75 [0.1094,0.7567,0.1339]`、`p=1 [0.0455,0.6882,0.2662]`
  - 375×812：`p=0 [0.5346,0.4555,0.0099]`、`p=0.25 [0.2937,0.6675,0.0388]`、`p=0.5 [0.1216,0.7576,0.1207]`、`p=0.75 [0.0400,0.6715,0.2885]`、`p=1 [0.0361,0.6575,0.3064]`
  - 1440×900 右側 40% 區域（x ≥ 60%）warm 像素比（`r-g>45 && r-b>55`）：`p=1` 為 0.0002，平均 RGB `[57,51,50]`；亮度範圍 `[22,204]`（對比 7.72），大樓暗面與暮灰天仍有明度差。證據檔：`logs/architecture-visual/dusk-{desktop,mobile}-p*.png`

## CI 建置修正（同日第二批）

Workers Builds 於 `21:42:48Z` 通報 `[commonjs--resolver] Could not load /opt/buildhome/repo/node_modules/react/jsx-runtime.js: ENOENT`。
根因是 `apps/demos/architecture-studio/vite.config.ts` 的 production `resolve.alias` 指向 root `node_modules`，而 CI root 為 pnpm symlink 佈局。

- 移除 `vite.config.ts` 所有 root alias／dedupe，回到 Vite 預設解析。
- demo `package.json` devDependencies 補 `@testing-library/react: ^16.3.3` 並更新 `package-lock.json`，讓 Vitest 從 demo 自己的 React 18 解析 RTL（取代先前靠 root alias 統一 React 的寫法）。
- `scripts/check-demo-tsconfig.mjs` 加 production Vite config 不得指向 root `node_modules` 的檢查；負向探針確認會 fail 且帶正確原因。
- feedback：`runs/feedback/20261228-demo-vite-root-alias-ci-enoent.md`

驗證：`npm run build` exit 0（56 modules）、demo `pnpm test` 52/52、`node scripts/check-all.mjs` 11/11 PASS、root `pnpm typecheck` exit 0、`pnpm lint` exit 0（4 pre-existing warnings）。
root `pnpm test` 有 1 筆既有環境失敗（`scripts/local-payload.test.ts`：esbuild `new TextEncoder().encode("") instanceof Uint8Array` invariant），與本次改動無關。
