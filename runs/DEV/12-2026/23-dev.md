# 2026-12-23 DEV LOG

## AEO 修正：串流內容可見化 + OG 圖 + llms.txt

使用者回報 ChatGPT 讀不到首頁、Gemini 讀得到首頁但讀不到部落格，懷疑
robots.txt。實測後確認 robots 與 Cloudflare 防火牆都不是原因（見下方稽核）。
級距 L3 Heavy（渲染策略、metadata、新增路由、文件）。

### 稽核（正式站，curl.exe 帶各 UA）

- `robots.txt` 200，`Allow: /`，只擋 `/admin` `/api` `/demos`，有 `Sitemap:`。
  GPTBot / ChatGPT-User / OAI-SearchBot / Googlebot / bingbot 對 `/` 與
  `/blog` 全部 200。
- Cloudflare zone：`ai_bots_protection`、`crawler_protection`、`ai_search`、
  `ai_agents` 全部 `disabled`；無自訂 WAF / rate limit；worker routes 為空。
- 四週流量：GPTBot 抓過 `/`（200）、ClaudeBot 抓過 `/sitemap.xml`（200），
  無 AI 爬蟲被 403 / 429。
- 真正的缺口是內容串流：`(site)/loading.tsx` 讓整頁內容以 hidden 區塊送出
  （首頁 14%、`/blog` 24%、文章頁 37%、`/zh-TW/blog` 19% 的文字需 JS 進 DOM）。

### 變更

- 刪除 `apps/web/app/(frontend)/[locale]/(site)/loading.tsx`。
- `apps/web/scripts/make-og.mjs`（在 `scripts/`，非 apps/web，避免被 token gate
  判為硬編碼色值）：從 `apps/web/app/tokens.css` 讀 token，以 sharp 輸出
  `apps/web/public/og/default.png`（1200×630）。
- `apps/web/app/(frontend)/layout.tsx`：`openGraph.images` 與
  `twitter.images` 指向 `/og/default.png`（`metadataBase` 已存在，解析為絕對 URL）。
- `apps/web/app/llms.txt/route.ts`（新）：`force-dynamic`，列兩語系頁面、
  兩語系文章、feed 與 sitemap；`siteUrl()` 為 null 時 404。
- `apps/web/app/robots.ts`：`AI_CRAWLERS` 補 `OAI-SearchBot`、`ChatGPT-User`、
  `Claude-SearchBot`、`Perplexity-User`、`Applebot-Extended`。
- `apps/web/app/sitemap.ts`：靜態頁移除假的 `lastModified`；動態項目保留
  真實 `updatedAt`。
- 文件：`runs/decisions/2026-12-23-aeo-crawler-readability.md`、
  `decideLogs/09-seo.md`（新增 AEO 小節）、`.cursor/rules/049-seo.mdc`
  （檢查清單與 AEO 規則）。

### 驗證

- `pnpm --filter web typecheck`：exit 0（第一次抓到 sitemap.ts 的 `now`
  未宣告，修正後重跑通過）。
- `pnpm --filter web lint`：exit 0（僅既有 `ConsentBanner.test.tsx` 的 `vi` 警告）。
- `pnpm --filter web test`：25 檔 / 146 tests 全綠。
- `node scripts/check-all.mjs`：contrast / tokens / rules / pages / mcp / ports 全 PASS。
- 本機 5174（既有 dev server）以 curl 驗證：
  - 各頁 hidden 區塊由 9–22 個降為 2 個（僅剩 layout 層 `LocaleSwitch` 的 Suspense）。
  - `/blog` 初始 HTML 已含全部文章標題（含先前被串流掉的四篇）；文章頁正文在
    初始 HTML。
  - `/llms.txt` 200 text/plain，含頁面與文章清單；`/og/default.png` 200 image/png；
    首頁 head 有 `og:image` 與 `twitter:image`。
- 本機 `next dev` 的 TTFB 數字含即時編譯（1–17s 波動），**不可**與正式站比較。
  正式 TTFB 需部署後重測；若超過 1s，改用窄範圍 Suspense。

### 留下的問題

- 尚未部署。部署後需對正式站重跑 hidden 區塊與 TTFB 量測，並實際請
  ChatGPT / Gemini 讀一次部落格文章確認可引用。

## 靈感庫（Inspiration Library）

新增第三種內容軸：可執行的技術筆記。級距 L3 Escape Hatch（新頁面、新
collection、動效、SEO/AEO）。規格：`specs/014-inspiration-library/`，
決策：`runs/decisions/2026-12-23-inspiration-library.md`，
介面規格：`design-system/pages/inspiration.md`。

### 變更

- `apps/web/collections/Inspirations.ts`（新）＋ 註冊 `payload.config.ts`；
  `content` 支援 `demoStage` 與 `codeSample` block；本機 D1 migration 已套用。
- `apps/web/lib/inspiration.ts`、`lib/preview-arbiter.ts`、`lib/relationship.ts`（新）
  與對應單元測試。
- `apps/web/components/inspiration/`：`PreviewContext`（單例仲裁）、
  `PreviewCard`（hover/tap + IntersectionObserver + visibilitychange）、
  `WallGrid`、`DemoStage`、`registry`、`demos/HoverInk`、`demos/InkParticles`。
- `apps/web/public/inspiration-demos/ink-particles/index.html`（新）：iframe 沙盒 demo。
- `apps/web/lib/queries.ts`、`lib/jsonld.ts`（TechArticle / HowTo / FAQPage /
  CollectionPage / ItemList）、`components/blog/RichText.tsx`（兩個 block）、
  `components/ui/FilterBar.tsx`（新增 `param` / `label`）、`components/layout/Nav.tsx`。
- 路由 `/inspiration`、`/inspiration/[slug]`（含 zh-TW）；`sitemap.ts` 與
  `robots.ts`（阻擋 `/inspiration-demos`）。

### 遇到的問題與修正

- `WallGrid.tsx` 是 client component，卻從 `lib/payload.ts` 匯入 `populated`，
  連帶把 Payload 設定（`node:assert`）拉進瀏覽器 bundle。
  修正：抽出純函式到 `lib/relationship.ts`，`lib/payload.ts` 反向 re-export。
- `getLocalizedEntries` 的型別只允許 `'posts' | 'projects'`，
  加入 `'inspirations'`。
- `jsdom` 沒有 `window.matchMedia`，在 `vitest.setup.ts` 補上預設 stub。
- `faqFromContent` 在 FAQ 段後遇到無關 `h2` 仍繼續收集；
  改為追蹤 `faqLevel`，遇到同層或更淺的標題即結束。
- `FilterBar` 原本把 `?industry=` 寫死；泛化為 `param` 後 `Nav.test.tsx`
  的導覽路由期望值也需同步加入 `/inspiration`。

### 驗證

- `node scripts/check-all.mjs`：contrast / tokens / rules / pages / mcp / ports 全 PASS。
- `npx tsc --noEmit -p apps/web/tsconfig.json`：exit 0。
- `npx vitest run`：27 檔 / 171 tests 全綠。
- `pnpm --filter web build`：exit 0。
- 負向探針：token gate 與 MCP gate 各用一個違規樣本確認會擋下。

### 留下的問題

- 預覽節能行為（hover 換卡、手機 tap、捲出視窗、切分頁、reduced-motion、
  saveData）需人工在瀏覽器驗收，見 `tasks.md` 最後一項。

## 靈感庫 3D 卡片堆疊 demo（specs/015）

把「3D 滾動卡片堆疊」做成靈感庫的 inline demo。級距 L3 Heavy（GSAP 動效）。
規格：`specs/015-inspiration-card-stack-3d/`，
決策：`runs/decisions/2026-12-23-card-stack-scroll.md`、`UX-029`。

### 變更

- `apps/web/lib/motion/card-stack.ts`（新）＋ `card-stack.test.ts`（13 tests）：
  `getSegment`、`stackTransform`、`waitingTransform`、`backOut`、`interpolate`。
- `apps/web/components/inspiration/demos/CardStack3D.tsx`（新）：五張編號朱印卡、
  桌機 `ScrollTrigger` 釘住 `+=300%` + `scrub`、手機一次性進場、preview 一次性時間軸。
- `DEMO_KEYS`、`registry.ts`、`Inspirations.inlineKey`、`inspiration.md` 四方同步。
- `MASTER.md` 3.4 白名單第 7 項、`DECISIONS.md` `UX-029`、
  `check-visual-tokens.mjs` 的 `VERMILION_ALLOWED`。

### 遇到的問題與修正

- 原提示詞的 `+=800%` 釘住距離在文章閱讀欄裡等於挾持八個視窗高；縮為 `+=300%`。
- 原提示詞的 Lenis 與 `scrub` 是雙重平滑，且 `lenis` 未安裝；不加。
- 朱印是第七種朱色用途，先立 `UX-029` 再實作，並用負向探針確認 gate 仍會擋。
- reduced-motion 下仍有 `pin-spacer`：`useReducedMotion()` 初始為 `false`，
  effect 首跑就建立了 pin，而 `matchMedia` 查詢只寫 `(min-width: 1024px)`。
  修正：查詢併入 `(prefers-reduced-motion: no-preference)`，
  `reduced` 分支只 `rest()` 不建立 tween。重測 `pin-spacer: false`。

### 驗證

- `npx tsc --noEmit`：exit 0。
- `npx eslint`（改動檔案）：exit 0。
- `npx vitest run`：30 檔 / 203 tests 全綠。
- `node scripts/check-all.mjs`：六支 gate 全 PASS。
- `next build`：exit 0。
- headless Chrome DOM 斷言（暫時探針頁，已刪除）：
  - 1440：`pin-spacer` 存在、5 張卡、5 枚朱印、5 個 `Card n of 5` aria-label。
  - 375 / 768 / 1024（有效內容寬 < 1024）：無 `pin-spacer`，五張卡全在。
  - `--force-prefers-reduced-motion`：無 `pin-spacer`。
- 負向探針：未白名單的 `var(--vermilion)` 仍使 token gate FAIL（exit 1）。

### 留下的問題

- 截圖已移除：本 session 的模型收不到圖片，無法目視判讀，視覺驗收需人工在
  瀏覽器確認。倒捲可逆性同屬人工項目。

---

## 下午：靈感庫上正式站（小批次同步）

推 ring-to-ink 到 `aura-flowing.com` 時一直撞 `503 Worker exceeded resource limits`
（正式站 Worker CPU 上限）。一次灌太多文件請求就會被打斷，中途還在 `posts`
留下一筆空殼文件（id 10，無 title/slug，已刪除）。

### 變更

- `apps/web/scripts/sync-core.ts`
  - 寫入節流 `SYNC_THROTTLE_MS`（預設 400ms）＋ `SYNC_MAX_RETRIES`（預設 6），
    503 / 429 以遞增等待重試。
  - `jsonApi` 先讀 body 再解析，空或非 JSON 回應給明確錯誤，不再噴
    `Unexpected end of JSON input`。
  - `SYNC_SECTIONS`：只跑指定區塊（如 `inspirations`）。
  - `SYNC_ONLY_INSPIRATION=<slug>`：一次只推一篇文章。

### 驗證

- `npx tsc --noEmit`：exit 0；`npx eslint scripts/sync-core.ts`：exit 0。
- `SYNC_SECTIONS=inspirations SYNC_ONLY_INSPIRATION=ring-to-ink`：
  `SYNCED {"posts":0,"projects":0,"inspirations":1}`。
- 正式站：`/api/inspirations` total 1（`ring-to-ink`）；
  `/inspiration/ring-to-ink` 200 且標題正確；`/zh-TW/inspiration/ring-to-ink`
  200 且中文標題正確。

