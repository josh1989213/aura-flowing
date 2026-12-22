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
