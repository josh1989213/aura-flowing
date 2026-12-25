# Decision：作品集連結 demo 與 Coming Soon

## 背景

建築事務所 demo 已完成並可玩，但 `/works` 卡片與說明頁對 `demoKind = embedded`
一律連到 `/demo/<slug>`，而 `/demos/<slug>/` 靜態產物從未被建置（repo 沒有
`build-demos.mjs`），點進去只有 placeholder。其餘四個 demo 尚未製作，
點擊後也只看到一行「尚未發佈」文字，不是 Coming Soon 頁面。

## 選項與決定

### 如何判斷 demo 已完成

- 選項 A：新增 Payload 欄位（`demoStatus`）— 需要 D1 migration 與 sync 改動
- 選項 B：看 `/demos/<slug>/` 建置產物是否存在 — 只能在執行期判斷，不可靠
- **決定：選項 A → 改採「`demoSlug` 是否有值」**（使用者選擇）
  - 已完成者填 `demoSlug`，未完成者清空；不需 migration，既有欄位直接承載語意
  - `lib/demo.ts` 的 `isDemoReady(project)` 是唯一判斷入口

### Coming Soon 顯示位置

- **決定：`/demo/[slug]` 內顯示 Coming Soon 畫面**（使用者選擇）
- 說明頁 CTA 與卡片標籤改顯示 `works.comingSoon`，連結仍為 `/demo/[slug]`
- 未另開路由，不增加 `decideLogs/03` 路由表與 `check-page-specs` 負擔

### 建置產物如何進入 `public/demos`

- **決定：新增 `scripts/build-demos.mjs`**，掃 `apps/demos/*` 逐個 `npm run build`
  後複製 `dist/` 到 `apps/web/public/demos/<dir>/`；根 `build` 先跑 `build:demos`
- `apps/web/public/demos/` 加進 `.gitignore`（建置產出，AGENTS.md 4.5）

### 同步無法清空 `demoSlug`

`sync-core.ts` 與 `local-client.ts` 原本傳 `demoSlug: project.demoSlug`，
frontmatter 沒有該欄位時是 `undefined`，JSON 序列化省略、Payload 忽略，
正式站的舊值清不掉。改為 `project.demoSlug ?? null`。

### 移除 `ComingSoonCard.tsx`

`apps/web/components/ui/ComingSoonCard.tsx` 未被任何地方引用，且有 8 個硬編碼
hex，讓 `check:visual-tokens` 一直 FAIL。以 `components/demo/ComingSoon.tsx`
（server component、走 token）取代並刪除。

## 影響

- `apps/web/app/(frontend)/[locale]/(immersive)/demo/[slug]/page.tsx`：分流
  `ComingSoon` / `DemoShell`
- `apps/web/components/ui/ProjectCard.tsx`、`works/[slug]/page.tsx`：Coming Soon 文案
- `content/projects/{coffee-brand,saas-dashboard,skincare-label}.md`：移除 `demoSlug`
- `design-system/pages/demo.md`：新增 Coming Soon 狀態段落
- 部署後需對正式站跑 `sync:content` 才能清掉舊的 `demoSlug`

## 2026-12-25 後續修正

### 本機 D1 殘留舊 `demo_slug`

`content/projects/*.md` 已清空三個未完成專案的 `demoSlug`，但本機 D1 尚未
重新 seed，`projects.demo_slug` 仍是舊值，導致 `/demo/coffee-brand` 等仍判定
為 `isDemoReady` 而顯示 iframe 404。修正：停 dev servers → `pnpm --filter web seed`
→ 重啟，D1 與 frontmatter 同步（id 3/4/5 的 `demo_slug` 變為 `NULL`）。
正式站仍需以 `SEED_BASE_URL` 跑 `sync:content`。

### `demoKind = site` 文案

`isDemoReady` 對 `site` 永遠是 `false`，讓 aura-flowing 卡片與說明頁誤顯示
`works.comingSoon`。新增 `demoAction(project)` 回傳 `'site' | 'ready' | 'comingSoon'`，
`site` 使用 `works.viewSite` / `works.visitSite`，連結維持 `/`。

### iframe 來源：Cloudflare Static Assets 的 `auto-trailing-slash`

先前以為 Next.js `trailingSlash: false` 會把 `/demos/architecture-studio/` 以
308 導向 `/demos/architecture-studio` 而 404，因此一度改成
`/demos/${demoSlug}/index.html`。正式站實測後修正認知：

- 靜態資產命中時由 Cloudflare Static Assets 直接回應，不經過 Next.js 的
  `trailingSlash` 重導。預設 `html_handling: "auto-trailing-slash"` 對 folder
  index 以 `/folder/` 回 200，但對 `/folder/index.html` 回
  **307 → `/folder/`**。
- 因此 `demoUrl` 最終改為 `/demos/${demoSlug}/`，Vite `base: './'` 的相對
  資產解析不受影響；`wrangler.jsonc` 不設 `html_handling: "none"`，
  以免破壞既有 `/inspiration-demos/ink-particles/` 等路徑。

### 正式站 404 真正根因：CI 沒建置 `/demos/*`

Workers Builds 以 `root_directory: /apps/web`、`build_command: pnpm build:worker`
部署，跳過根 `package.json` 的 `pnpm build:demos`；`apps/web/public/demos/` 又是
gitignored 建置產出，導致正式站 `.open-next/assets/demos/` 為空。修正：
`apps/web/package.json` 新增 `prebuild:worker` 接上
`node ../../scripts/build-demos.mjs`，讓 Workers Builds 與手動部署都先建置
並打包 demos；同步於 `decideLogs/01-deployment.md` 第 7 條記載。
