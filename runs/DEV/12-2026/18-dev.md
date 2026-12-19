# Dev Log — 2026-12-18

## 做了什麼

P2 設計系統落地（L3 Heavy）。把 `design-system/MASTER.md` 的規格從文件變成
可重用的元件庫，並接線測試與 lint。計畫見
`specs/008-design-system-landing/`（plan/tasks），工作期決策見
`runs/decisions/2026-12-17-design-system.md`。

**產出**

- `tokens.css`：`@theme inline` 補上字體家族、8px 間距階梯、z-index token
  （`--z-nav/menu/overlay`）。
- `globals.css`：`[data-surface='light'|'washi']` 底色切換、中文排版預設
  （`line-height 1.85`、`line-break: strict`、40ch/65ch 行寬）。
- `layout.tsx`：Noto Serif/Sans JP 改為 `preload: false` 且省略 subsets，
  讓 CJK 只載入實際用到的 unicode-range 分塊。
- `components/ui/`：`Seal`、`VerticalLabel`、`Button`（`href` 時輸出錨點）。
- `components/layout/Nav.tsx`：固定頂導覽列，唯一允許 backdrop blur 的浮層，
  含 Seal、四個主路由（`next/link`）、WhatsApp CTA 與手機選單 shell。
- `vitest.config.ts` + `vitest.setup.ts`（RTL cleanup），4 個測試檔共 14 個測試。
- `eslint.config.mjs`：忽略建置產物與產生檔；`lint` script 改 `eslint .`。

**修正**

- `scripts/check-contrast.mjs` 的 `collectFiles` 未排除 `.next`，掃到編譯後
  CSS 中 hover 背景與 focus outline 併塊的假配對。改為與 token gate 一致的排除清單。

## 驗證輸出

- `pnpm typecheck` → exit 0
- `pnpm lint` → exit 0
- `pnpm --filter web test` → 4 files / 14 tests passed
- `node scripts/check-all.mjs` → all gates passed（contrast/tokens/rules/pages/mcp/ports）
- `pnpm build` → exit 0（/ 靜態 105 kB First Load JS，/admin 與 /api 動態）
- 負向探針：暫時放入違規 CSS（`border-radius: 4px` + 裸 hex）→ token gate exit 1
  並列出兩條違規；移除後 exit 0

## 留下的問題

- Nav 的捲動顯示、手機選單開合、頁面轉場等動效留 P4（需 GSAP）。
- i18n middleware（`/zh-TW` 前綴、`/en` 308 轉址）與語系切換器尚未實作。
- R2 媒體上傳仍待 Dashboard 啟用後驗證。

---

## P3 靜態版面（L3 Heavy）

把 8 份頁面規格落成真正的頁面，並補上共同依賴的 i18n 路由、Payload 內容讀取與
seed 示範內容。動效留 P4。計畫見 `static-layout-p3`（`.cursor/plans/`），
工作期決策見 `runs/decisions/2026-12-18-static-layout.md`。

**產出**

- i18n 路由層：`i18n/routing.ts`（`locales: en / zh-TW`、`localePrefix: 'as-needed'`）、
  `i18n/request.ts`、`middleware.ts`（`/en/*` → 308 無前綴，其餘交給 next-intl），
  `messages/en.json` 與 `messages/zh-TW.json`。
- 前端路由搬進 `app/(frontend)/[locale]/`：`(site)` 群組有 Nav + Footer，
  `(immersive)` 群組是全螢幕 demo 包裝頁。
- 頁面：首頁六區、`/works`（`?industry=` 篩選）、`/works/[slug]`、`/blog`、
  `/blog/[slug]`（Lexical 渲染）、`/about`、`/contact`、`/demo/[slug]`，
  加上 `not-found` / `error` / `loading`。
- 資料層：`lib/payload.ts`、`lib/queries.ts`（projects / posts / settings / categories / tags，
  只取 `published` 且顯式傳 locale）、`lib/seo.ts`（canonical + hreflang）、
  `lib/reading-time.ts`（CJK 字元加權）、`lib/whatsapp.ts`、`lib/i18n.ts`。
- 共用元件：`ProjectCard`、`PostCard`、`Tag`、`FilterBar`、`ReadingTime`、
  `Footer`、`LocaleSwitch`、`DemoShell`、`RichText`。
- SEO：`app/sitemap.ts`（兩語系 + `xhtml:link` alternate）、`app/robots.ts`
  （擋 `/admin`、`/api`、`/demo`、`/demos`）。
- `scripts/seed.ts`：登入 dev server、上傳佔位媒體、upsert collections 與 global，
  可重複執行。

**修正**

- `lib/reading-time.ts`：純標點 token 被算成一個字，改用 `[\p{L}\p{N}]` 判斷。
- `scripts/seed.ts`：`settings.skills` / `processSteps` 未帶 id 導致 zh-TW 更新時
  D1 primary key 衝突；改為固定語意 id。

## 驗證輸出

- `pnpm typecheck` → exit 0
- `pnpm lint` → exit 0
- `pnpm test` → 10 files / 46 tests passed
- `node scripts/check-all.mjs` → all gates passed（contrast/tokens/rules/pages/mcp/ports）
- `pnpm build` → exit 0（15 個靜態頁，`/en` 與 `/zh-TW` 各一份 SSG 路徑）
- Seed 連跑兩次 → 第二次不重複建立（5 projects / 3 posts / 1 category / 3 tags）
- 路由抽查（dev server）：`/`、`/works`、`/blog`、`/about`、`/contact`、
  `/demo/<slug>` 與對應 `/zh-TW/*` 皆 200；`/en/works` → 308 `/works`；
  `/en/blog?x=1` → 308 `/blog?x=1`（保留 query）；未知路徑 404

## 留下的問題

- Build 與 dev server 不能同時跑（共用 `.next`）；build 前先停 dev server。
- 動效、hover scrub、three.js 墨場景留 P4。
- R2 媒體上傳仍待 Dashboard 啟用後在正式環境驗證。

---

## P3 追加：語系 cookie 改為 URL-only + 同意橫條（L2 Standard）

修正「`/` 每次都被導向 `/zh-TW`、按 EN 又彈回中文」的問題，並在寫入任何 cookie 前
先取得同意。決策見 `runs/decisions/2026-12-18-locale-cookie-consent.md`。

**產出**

- `i18n/routing.ts`：`localeDetection: false`、`localeCookie: false`。
- `middleware.ts`：只有 `/` 會讀 `NEXT_LOCALE`（`zh-TW` → 307 `/zh-TW`），
  其餘路徑一律以 URL 為準；`/en/*` 308 不變。
- `lib/consent.ts`：`localStorage` 同意狀態與 `setLocaleCookie`（未同意時不寫）。
- `components/layout/ConsentBanner.tsx`：AURA 風格的底部橫條（paper 底、1px 線、
  0 圓角、無陰影），兩顆動作「接受」／「只用必要 cookie」，掛在 `[locale]` layout。
- `components/layout/LocaleSwitch.tsx`：點擊時同步 `NEXT_LOCALE`。
- `messages/en.json`、`messages/zh-TW.json`：`consent` 文案。
- `decideLogs/07-i18n-routing.md`：語系偵測改為 URL-only，並記錄同意機制。

**修正**

- `LocaleSwitch.test.tsx`：前一個測試留下的 `NEXT_LOCALE` cookie 汙染了
  「無同意不寫 cookie」的斷言，測試前先清 cookie。

## 驗證輸出（追加）

- `pnpm typecheck` → exit 0
- `pnpm lint` → exit 0
- `pnpm test` → 12 files / 53 tests passed
- `node scripts/check-all.mjs` → all gates passed
- `pnpm build` → exit 0
- 手動路由：無 cookie `/` → 英文；`NEXT_LOCALE=zh-TW` 的 `/` → 307 `/zh-TW`；
  `/works` 不受 cookie 影響；`/en/works` → 308 `/works`

---

## 正式站 admin 與示範內容上線 + repo-first 內容流程（L3 Heavy）

正式站 D1 是空的，首頁的精選作品與最新文章因此消失。這次建立 admin、
把示範內容同步上線，並把內容來源改成 repo 內的 Markdown。決策見
`runs/decisions/2026-12-18-content-workflow.md`。

**產出**

- `payload.config.ts`：`auth.passwordHashIterations: 100_000`（Workers 上限）。
- `content/posts/*.md`（3 篇）、`content/projects/*.md`（5 個）、`content/media/`：
  內容來源，frontmatter + Markdown，`<!--:zh-TW-->` 之後是中文正文。
- `lib/frontmatter.ts`、`lib/lexical-from-markdown.ts`：無外部 YAML 相依的
  frontmatter 解析與 Markdown → Lexical 轉換（各有測試）。
- `scripts/content-loader.ts`、`scripts/sync-core.ts`、`scripts/sync-content.ts`：
  讀 `content/`、登入、以 slug upsert、上傳媒體；`pnpm --filter web sync:content`。
- `scripts/seed.ts`：改寫成共用 `sync-core`，Settings 不再覆寫聯絡資訊，
  zh-TW 陣列帶固定 id。

**修正**

- `first-register` 500：根因是 PBKDF2 迭代次數，改設定後 200。
- 部署時 `.open-next` 是舊產物，設定沒進 bundle；刪除後重建才生效。

## 驗證輸出（追加）

- `tsc --noEmit` → exit 0
- `pnpm --filter web test` → 14 files / 70 tests passed
- 正式站 `first-register` → 200；`/api/users/login` → 200（Authentication Passed）
- `sync:content` → 3 posts / 5 projects synced
- 遠端 D1：users 1、posts 3、projects 5、media 8、tags 3、categories 1
- 部署後首頁（en 與 zh-TW）出現 3 個精選作品與 3 篇文章；
  `/`、`/zh-TW`、`/works`、`/zh-TW/works`、`/blog`、`/works/architecture-studio`、
  `/blog/scroll-driven-motion` 皆 200

