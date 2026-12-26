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
