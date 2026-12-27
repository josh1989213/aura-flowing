# Plan：行動版建築事務所 demo 大樓 3D 光影與正式站同步

**任務級距**：L3 Heavy（three.js / 動效 + 正式站部署，依 AGENTS.md 0.3 自動升級）
**觸發**：本地移動裝置可見大樓光影與鏡頭移動，正式站沒有；同時正式站外層 worker 落後本機兩個 build。

---

## 一、根因（已實測確認）

| 層 | 量測結果 | 結論 |
|---|---|---|
| 本機 `apps/demos/architecture-studio/dist/` vs 正式站 `/demos/architecture-studio/` | `index.html`、`index-CJgOm6uf.css`、`index-DR82sM7v.js`、`three.module-BSwTHy4A.js` 四檔 SHA256 完全相同 | 靜態 demo 產物已同步，不是快取或上傳落後 |
| 本機 `.open-next/assets/BUILD_ID` vs 正式站 `/BUILD_ID` | `7AhWetqk61mUvfqFOhWHv` vs `TjV4I77Z22nCO79ElUuzT`；正式站 `/demo/architecture-studio` 的 `page-b481319b21ce3216.js` / `2ca93321deef8a84.css` 在本機最新 build 中不存在 | 正式站 Next.js worker 落後 `43a4bf4`、`47cb205` 兩個 commit；需重新部署 |
| `apps/demos/architecture-studio/src/scene/TowerBackdrop.tsx` | `const wide = window.matchMedia('(min-width: 768px)').matches; setUseScene(!reduced && wide)` | **核心原因**：目前原始碼在 `<768px` 固定渲染 `TowerStatic` SVG，因此行動版不會載入 three.js，沒有光影與鏡頭移動。兩邊的建置產物都含同一個分支，所以都不會動 |
| `runs/decisions/2026-12-25-architecture-tower-background.md` 與 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md` | 明文寫「手機與 reduced-motion 顯示靜態構圖」 | 舊決策與使用者現在的期望衝突，需更新決策與規格 |

> 因此不是單純「重新部署」就能得到手機 3D 光影：必須先改 `TowerBackdrop` 的分流邏輯，再重建與部署。

---

## 二、修正範圍

### 1. 讓行動版也使用 3D 大樓場景

- 修改 [TowerBackdrop.tsx](apps/demos/architecture-studio/src/scene/TowerBackdrop.tsx)：
  - 移除 `wide` 條件，只保留 `prefers-reduced-motion: reduce` 降級：
    `setUseScene(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)`
  - 表面上 `TowerScene.tsx` 已有 `mobile ? 1.5 : 2` 的 `setPixelRatio`，但該分支目前永遠不會在行動版執行；啟用後需實測 375px 的幀率與記憶體。
- 檢查 [TowerScene.tsx](apps/demos/architecture-studio/src/scene/TowerScene.tsx) 手機構圖：
  - `camera.position.set(0, ..., 8)` 與 `tower.position.set(2.5, 0, 0)` 是桌機右側天際線設定；在 375×812 的直式視窗中需確認大樓是否又被截到右緣。
  - 若在手機被截斷，依 [uiux-spec.md](specs/002-demo-repertoire/architecture-studio/uiux-spec.md) 的手機「底部置中天際線」原則，在 `TowerScene` 對 `mobile` 稍微調整 `camera.position.x` / `tower.position.x` / `camera.fov`，讓大樓落在底部置中且不擋 hero 文字；文字仍有 `.demo-hero` 垂直 scrim 保護對比。
  - 維持現有 `renderer.dispose()`、`cancelAnimationFrame()`、`ResizeObserver.disconnect()` 與 `prefers-reduced-motion` 不載入 three.js 的紅線（AGENTS.md 4.2）。
  - 每個視窗動畫元素 ≤ 2 個（此場景只有一個 rAF canvas，加上 Hero 捲動被動更新，不新增第二個連續動畫）。

### 2. 同步決策與規格（强制寫 Decision Log）

- 新增 `runs/decisions/2026-12-26-mobile-tower-3d.md`（三段式）：
  - 背景：使用者要求行動版與桌機一致看到大樓光影與鏡頭移動；舊決策的手機靜態降級已不符期望。
  - 選項與決定：A 維持手機靜態 SVG（捨棄）／**B 手機啟用 TowerScene，pixelRatio 上限 1.5，reduced-motion 仍用 TowerStatic（決定）**。
  - 影響：行動版會下載 `three.module-*.js`（約 753 KB），需確認 LCP/CPU 與 reduced-motion 降級。
- 更新 [2026-12-25-architecture-tower-background.md](runs/decisions/2026-12-25-architecture-tower-background.md) 的「手機與 reduced-motion 顯示靜態構圖」為新決定，並註明被哪份決策取代。
- 更新 [specs/002-demo-repertoire/architecture-studio/uiux-spec.md](specs/002-demo-repertoire/architecture-studio/uiux-spec.md)「降級」與「構圖」段：
  - 降級改為「`prefers-reduced-motion: reduce` → `TowerStatic`；不載入 three.js」
  - 補手機構圖與 pixelRatio 1.5 的規則。
- 更新 [specs/017-architecture-tower-scene/plan.md](specs/017-architecture-tower-scene/plan.md) 資料流圖：`Reduced{"reduced-motion"} -->|yes| Static` / `-->|no| Scene`（移除 `<768`）。
- 在 `runs/DEV/12-2026/26-dev.md` 記錄實作與驗證輸出。

### 3. 乾淨重建與部署正式站

```powershell
# 1) 本機乾淨重建（prebuild:worker 會跑 build-demos.mjs，打包進 .open-next/assets/demos/）
pnpm --filter web build:worker
# 或先 pnpm build:demos 再 pnpm --filter web build:worker

# 2) 部署（使用 CLOUDFLARE_ACCOUNT_ID=cd7b540f1629801932098c2f55cc372c）
cd apps\web
$env:CLOUDFLARE_ACCOUNT_ID='cd7b540f1629801932098c2f55cc372c'
npx wrangler deploy
```

部署前後確認：

- 本機 `apps/web/.open-next/assets/demos/architecture-studio/assets/index-*.js` hash 已因 `TowerBackdrop` 改變而更新。
- 正式站 `/BUILD_ID` 更新，且 `/demo/architecture-studio` 的 `page-*.js` / CSS 與本機 `.open-next` 一致。
- 正式站 `/demos/architecture-studio/` 與其 JS/CSS/three.js 四檔 SHA256 與本機一致。
- `CF-Cache-Status` 若為 HIT，用帶 query 的請求比對位元組，排除邊緣快取誤判。

### 4. 補上部署版本一致性 gate（避免再次漂移）

- 擴充 [scripts/check-prod-demo.mjs](scripts/check-prod-demo.mjs)（或新增 `scripts/check-prod-parity.mjs` 並接進 `scripts/check-all.mjs` 與 `AGENTS.md` 第 9 節）：
  - 讀本機 `apps/web/.open-next/assets/BUILD_ID` 與 `SEED_BASE_URL/BUILD_ID`，不一致就 FAIL。
  - 從正式站 `/demo/architecture-studio` 擷取 `page-*.js`、從 `/demos/architecture-studio/` 擷取 `./assets/*`，逐一比對本機 `.open-next/assets/` 的 SHA256，不一致就 FAIL。
  - 只在 `CHECK_PROD_PARITY=1` 或明确傳 `SEED_BASE_URL` 時執行，避免離線開發被擋。
  - 用負向探針（偽造舊 BUILD_ID / 舊 hash）確認 gate 會以非 0 退出且報出正確原因（AGENTS.md 7.4 / 042-verification 第八節）。

---

## 三、驗證清單（完工前必跑並貼輸出）

| 項目 | 指令 / 判準 |
|---|---|
| 型別 / Lint / 測試 | `pnpm typecheck`、`pnpm lint`、`pnpm test`（含 demo 的 `sun.test.ts`、`tower.test.ts`） |
| 專案 gates | `node scripts/check-all.mjs`（contrast / tokens / rules / pages / mcp / ports / local-seed / demo-isolation 全 PASS）；改了 rules / 決策 / 規格要跑 `pnpm check:rules`、`pnpm check:pages` |
| 建置 | `pnpm build:demos`、`pnpm --filter web build:worker` 均 exit 0；產生新 hash 的 demo bundle |
| 正式站 smoke | `SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-demo.mjs` 全綠 |
| 部署版本 parity | `CHECK_PROD_PARITY=1 SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-parity.mjs` 全綠（含 BUILD_ID 與四檔 SHA256） |
| 視覺回歸（375 / 768 / 1440） | Headless Chrome / Playwright 在 `https://aura-flowing.com/demo/architecture-studio` 與 `/demos/architecture-studio/` 各擷取：① 375px 有 `<canvas>`（three.js 已載入）且 `renderer` 正常、② 捲動時 `--sky-dawn/noon/dusk` 與 `sun.position` 變化（光影＋鏡頭移動）、③ 375px 大樓不被截斷且不遮擋 hero 文字、④ `--force-prefers-reduced-motion` 下無 canvas、顯示 `TowerStatic` SVG、⑤ 1440px 原桌機行為未退化 |
| 資源釋放 | 靜態掃描 `TowerScene.tsx` 仍有 `cancelAnimationFrame()`、`renderer.dispose()`、`ro.disconnect()` |
| 效能 | 375px 實測 `setPixelRatio` 上限 1.5、無 console error / WebGL context lost；Network 無新 404 |
| Commit / Push | commit footer 附完整驗證輸出截錄，push 到 `main` 後再跑一次 production parity |

---

## 四、風險與取捨

- 行動版下載 753 KB 的 `three.module-*.js` 會增加流量與 CPU；但此 demo 是獨立 Vite app，只在進入 `/demos/architecture-studio/` 時載入，不影響主站首頁。若 375px 實測卡頓，再考慮降低 `shadow.mapSize`（1024→512）或縮小 `TOWER_PARAMS.floors`，不在第一輪提前優化。
- 本機 5174 的 `/demos/architecture-studio/` 有 308→307→index.html 的 dev redirect 鏈，這是本機 next dev 行為；正式站 Static Assets 直接 200，不影響部署，但視覺回歸應以正式站或 `dist/` 靜態伺服器為準。
