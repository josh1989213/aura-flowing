# Dev Log — 2026-12-26

## 修正：正式站 demo 404（static assets 未建置 + iframe 路徑）

使用者回報正式站仍 404、沒接上作品集、沒有 Coming Soon，但本機都正常。
實測 `/api/projects` 已有 5 筆且 `demo_slug` 乾淨，`/works` 有
`View site` / `Coming soon`，`/demo/coffee-brand` 等也顯示 Coming Soon，
代表 seed 與 Worker 程式碼已更新。唯一 404 是 `/demos/architecture-studio/`
及其靜態產物，點進建築事務所 demo 時 iframe 空白。

級距 L3 Heavy（CI 部署流程、靜態資產路徑）。計畫：
`c:\Users\user\.cursor\plans\fix-prod-demo-assets_5d1dc4f6.plan.md`。

### 根因

1. Workers Builds 的 `root_directory: /apps/web`、`build_command: pnpm build:worker`
   跳過根 `package.json` 的 `pnpm build:demos`；`apps/web/public/demos/` 為
   gitignored 建置產出，CI checkout 沒有該目錄，`.open-next/assets/demos/` 為空。
2. Cloudflare Static Assets 預設 `html_handling: auto-trailing-slash` 對 folder
   index 以 `/folder/` 回 200，但對 `/folder/index.html` 回 307 → `/folder/`。
   上一輪改成 `index.html` 後反而永遠 307，而無斜線 `/demos/<slug>` 又 404。

### 變更

- `apps/web/package.json`：新增 `prebuild:worker`:
  `node ../../scripts/build-demos.mjs`，讓 Workers Builds 與手動
  `pnpm --filter web build:worker` 都必先建置 demos。
- `apps/web/app/(frontend)/[locale]/(immersive)/demo/[slug]/page.tsx`：
  `demoUrl` 從 `/demos/${demoSlug}/index.html` 改為 `/demos/${demoSlug}/`。
- `design-system/pages/demo.md`、`decideLogs/01-deployment.md` 第 7 條、
  `runs/decisions/2026-12-25-demo-coming-soon.md`：同步文件與決策。
- 新增 `scripts/check-prod-demo.mjs`：以 `SEED_BASE_URL` 實測 `/api/projects`
  每筆專案的 demo 狀態（ready / comingSoon / site）、靜態 JS/CSS、iframe src
  與 `.open-next/assets/demos/` 建置產物。

### 驗證輸出

- `pnpm --filter web run build:worker --dry-run`：prebuild:worker 確實執行
  `build-demos.mjs`，architecture-studio 建置並複製到 `apps/web/public/demos/`。
- `NEXT_PUBLIC_SITE_URL=https://aura-flowing.com NEXT_PRIVATE_BUILD_WORKER=1 pnpm build`：exit 0
- `pnpm --filter web build:worker`：exit 0；
  `apps/web/.open-next/assets/demos/architecture-studio/{index.html,assets/*}` 存在。
- `npx wrangler deploy`（cwd `apps/web`，account `cd7b540f1629801932098c2f55cc372c`）：
  exit 0，上傳 4 個 `/demos/architecture-studio/*` 靜態檔，
  Current Version ID `ebae42f4-5a6f-4d5c-b544-4b9ffb4dc8e5`。
- `SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-demo.mjs`：
  15 項全數 OK，exit 0（含 `/demos/architecture-studio/` 200、JS/CSS 200、
  en/zh-TW iframe src、Coming Soon、View site）。
- `pnpm check`：8 gates 全 PASS，exit 0
- `pnpm typecheck`：exit 0
- `pnpm lint`：exit 0（3 個既存 warning，0 errors）
- `pnpm test`：234 passed；1 個既存環境失敗
  `scripts/local-payload.test.ts`（esbuild 與 jsdom 的 `Uint8Array` instance 檢查），
  與本次改動無關。

### 追加修正（同日）：dev/prod 路徑差異與 Windows 字體 downloaded burst

1. 本機 `next dev` 的 `trailingSlash: false` 會把 `/demos/architecture-studio/`
   308 到 `/demos/architecture-studio`（無靜態檔案 → 404），而正式站由
   Cloudflare Static Assets 先以 200 回應。`apps/web/next.config.mjs` 補一條
   `source: '/demos/:slug' -> '/demos/:slug/index.html'` 轉址；正式站靜態資產
   命中時不會進入 Worker，故不影響 `/demos/<slug>/` 的 200。
2. 重build 時 Windows 上 `next/font/google` 一次併發下載 372 個 Noto CJK
   woff2 造成 `ETIMEDOUT` / `Failed to fetch Noto Sans JP from Google Fonts`。
   新增 `scripts/fetch-fonts-cache.mjs` 以 concurrency 4 下載並寫出
   `scripts/.font-cache.cjs`（`--use-cache` 直接打印 env），搭配
   `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` 讓本機 `next build` 使用相同字體檔、
   完全離線建置（254 woff2 + 3 CSS = 511 entries）。
3. `scripts/check-mcp-calls.mjs` 排除 `apps/web/.next`，避免 dev server
    running 時掃到短暫不存在的 chunk 而誤報。

### 第二次部署與最終驗證

- `node scripts/fetch-fonts-cache.mjs --use-cache`：511 entries，exit 0
- `pnpm --filter web build:worker`（帶 `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`）：
  exit 0，`.open-next/assets/demos/architecture-studio/*` 存在
- `npx wrangler deploy`：exit 0，Current Version ID
  `e8e90cd7-614e-4f18-b15c-7327de5f24b3`（259 個 assets 上傳）
- `SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-demo.mjs`：
  15/15 OK，exit 0
- `/`、`/zh-TW`、`/works`、`/zh-TW/works`：皆 200；
  `/_next/static/css/9c9ca6758c83746f.css` 含 744 個 woff2 引用，
  抽樣 `/_next/static/media/282ec0f5bac444c8-s.woff2` → 200
- 本機 `localhost:5174`：`/demos/architecture-studio/` 308 →
  `/demos/architecture-studio` → 200（iframe 可載入）

### 累積教訓

Workers Builds 與本機 `pnpm build` 是兩條獨立建置路徑；凡是不能進 git 的
建置產出（`.gitignore` 內的 `public/demos/`），都必須接在 `build:worker` 的
pre-script，不能只接在根 `build`。

Windows 上 `next/font/google` 會一次併發數百個 Google Fonts 請求，
在台灣網路容易 `ETIMEDOUT`；用低併發預先下載 + `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`
可達成完全相同字體產物且可重現建置。

## 行動版建築事務所大樓 3D 光影與正式站同步

使用者回報本地移動裝置的大樓有光影與鏡頭移動，正式版沒有。
實測兩邊 `/demos/architecture-studio/` 四檔 SHA256 完全相同，
但正式站 `/BUILD_ID` 落後本機兩個部署，且 `TowerBackdrop.tsx`
在 `<768px` 固定渲染 `TowerStatic` SVG，行動版根本不載入 three.js。

### 變更

- `apps/demos/architecture-studio/src/scene/TowerBackdrop.tsx`：移除 `wide`
  條件，只保留 `prefers-reduced-motion: reduce` 降級。
- `apps/demos/architecture-studio/src/scene/TowerScene.tsx`：新增 `mobile`
  分支（375px）：`antialias: false`、`pixelRatio <= 1.5`、`fov 56`、
  `tower.position.x = 0`、`camera.position = (-0.6, 4.31, 10.5)`、
  捲動鏡頭 parallax 縮為桌機 0.4 倍，避免大樓貼右被截斷；桌機行為不變。
- 決策與規格：`runs/decisions/2026-12-26-mobile-tower-3d.md`（取代舊決策
  的手機靜態降級條款）、`2026-12-25-architecture-tower-background.md`、
  `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`、
  `specs/017-architecture-tower-scene/plan.md`。

### 驗證輸出（2026-12-26）

- `pnpm typecheck`：exit 0
- `pnpm lint`：exit 0（3 個既存 warning，0 errors）
- `pnpm test`：234 passed；1 個既存環境失敗
  `scripts/local-payload.test.ts`（jsdom/esbuild Uint8Array）
- `pnpm check`：8 gates 全 PASS，exit 0
- `pnpm --filter web build:worker`：exit 0
- `npx wrangler deploy`：Current Version ID
  `866d2317-342a-4eb3-8db4-5f21e10f372e`，上傳 `/BUILD_ID`、
  `/demos/architecture-studio/index.html`、
  `/demos/architecture-studio/assets/index-Dpmt30b2.js`
- `CHECK_PROD_PARITY=1 SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-parity.mjs`：
  BUILD_ID `aikiyLn19n61xY1MDM5Wx` 與 5 項 assets SHA256 全數一致，exit 0；
  負向探針（竄改本機 asset）正確 FAIL exit 1 並報 SHA256 mismatch
- `SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-demo.mjs`：
  15/15 OK，exit 0
- Headless Chrome CDP（375 / 768 / 1440 與 375 reduced-motion）：
  375px `hasCanvas=true`、`data-mobile=true`、`data-pixel-ratio=1`
  （devicePixelRatio 1，符合 <=1.5 上限），無水平溢出、0 console error / 0 404；
  375 reduced-motion `hasCanvas=false` 且 `TowerStatic` SVG 出現；
  768 / 1440 `data-mobile=false`、無退化
- 資源釋放：靜態掃描保留 `cancelAnimationFrame()`、`renderer.dispose()`、
  `ro.disconnect()`

## 格線裁切與三語完整翻譯（2026-12-26）

問題：格線位移動效撐大 `scrollWidth` 造成水平捲動條閃爍；
`App.tsx` 只有 8 個 inline i18n key，其餘可見字串皆硬編碼英文。

### 變更

- `apps/demos/architecture-studio/src/styles/tokens.css`：
  `.grid-exposure` 加 `overflow: clip`、`html, body` 加 `overflow-x: clip`，
  保留 `GridExposure.tsx` 的 RAF lerp 與 `::before` 的 `translate`。
- 新增 `src/i18n/locales/{en,zh-TW,ja}.json` 與 `src/i18n/index.ts`，
  重構 `src/App.tsx` 全面改用字典；同步 `<html lang>`、`document.title`，
  非法 `?lang=` fallback `en`，語系按鈕補 `aria-label` / `aria-current`。
- 新增 `runs/decisions/2026-12-26-grid-clip-and-full-i18n.md`、
  更新 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`。

### 驗證輸出

- `apps/demos/architecture-studio`：`npx tsc --noEmit` exit 0；
  `npx vitest run src/i18n/locales.test.ts` 2/2 passed
- `pnpm typecheck`：exit 0
- `pnpm lint`：exit 0（3 個既存 warning，0 errors）
- `pnpm test`：234 passed；1 個既存環境失敗 `scripts/local-payload.test.ts`
- `pnpm check`：8 gates 全 PASS，exit 0
- `pnpm --filter web build:worker`：exit 0
- `npx wrangler deploy`：Current Version ID
  `9a143925-d5bf-4ec0-92e6-73ce0a85544f`，上傳 `/BUILD_ID` 與
  `/demos/architecture-studio/{index.html,assets/index-CM9_Rg7e.js,assets/index-DOHeg_Oc.css}`
- `CHECK_PROD_PARITY=1 SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-parity.mjs`：
  BUILD_ID `RIBo1Rrm-fDcR8N8_dwRm` + 5 項 assets SHA256 全一致，exit 0
- `SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-demo.mjs`：15/15 OK，exit 0
- Headless Chrome CDP 視覺回歸（1440 / 768 / 375 × en/zh-TW/ja，含 375 reduced-motion）：
  模擬滑鼠移到最右後 `--grid-offset-x` 仍變化（14.55px / 7.83px / 3.75px）、
  `::before` 的 `repeating-linear-gradient` 與 `translate` 保留，
  `overflow: clip` 使 `scrollWidth <= innerWidth` 全數無水平溢出；
  三語 `<html lang>`、`document.title`、所有區塊文案與語系切換按鈕正確；
  375 reduced-motion `hasCanvas=false`、`TowerStatic` SVG 出現；0 console error

