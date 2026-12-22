# Decision：AEO 可讀性修正（串流內容、OG 圖、llms.txt）

## 背景

使用者發現 ChatGPT 讀不到首頁、Gemini 讀得到首頁卻讀不到部落格，懷疑
robots.txt。實測（2026-12-23，curl.exe 帶各 UA 對 `https://aura-flowing.com`）：

- `robots.txt` 200、`Allow: /`，只擋 `/admin` `/api` `/demos`，有 `Sitemap:`。
  GPTBot、ChatGPT-User、OAI-SearchBot、Googlebot、bingbot 全部 200。
- Cloudflare zone 的 `ai_bots_protection`、`crawler_protection`、`ai_search`、
  `ai_agents` 全部 `disabled`，無自訂 WAF / rate limit，worker routes 為空。
- 四週流量：GPTBot 抓過 `/`（200）、ClaudeBot 抓過 `/sitemap.xml`（200），
  沒有任何 AI 爬蟲被 403 / 429。

結論：不是 robots 也不是防火牆。真正的缺口是內容可讀性：

1. `(site)/loading.tsx` 把整個頁面包進 Suspense，HTML 先送骨架，內容以
   `<template id="P:n">` + `<div hidden id="S:n">` 串流，需要 JS 才進 DOM。
   實測 hidden 文字占比：首頁 14%、`/blog` 24%、文章頁 37%、`/zh-TW/blog` 19%。
   部落格初始可見文字只有 738 字，首頁 3658 字，與「Gemini 讀得到首頁、
   讀不到部落格」的表現一致。
2. 首頁與 `/blog` 沒有 `og:image` / `twitter:image`。
3. `llms.txt` 404。

## 選項與決定

- 選項 A：保留全頁 loading 邊界，只補 OG 圖與 llms.txt。
  → 不採：串流問題是唯一有直接證據的原因，不修等於沒修核心。
- 選項 B：移除 `(site)/loading.tsx`，內容全進初始 HTML。
  → **決定 B**。TTFB 會從「shell 立刻到」變成「等 D1 查詢」，但目前正式站
  實測 TTFB 0.22–0.37s、總時間 0.5–0.9s，代價可接受；本機 `next dev` 的
  數字含即時編譯，不可作比較。
  若部署後 TTFB 超過 1s，退回「只在 featured works / latest posts 外面放
  窄範圍 Suspense」。
- 選項 C：保留 loading，但改成窄範圍 Suspense。
  → 作為 B 的 fallback，不先做。

附帶決定：

- 預設 OG 圖由 `scripts/make-og.mjs` 從 `apps/web/app/tokens.css` 讀色值生成
  （`apps/web/public/og/default.png`，1200×630），不在 `apps/web` 內寫 hex。
- `llms.txt` 由 `app/llms.txt/route.ts` 在請求時用 Payload 產生；`siteUrl()`
  為 null 時回 404，不輸出範例網域。
- robots 的具名 AI 名單補上 `OAI-SearchBot`、`ChatGPT-User`、`Claude-SearchBot`、
  `Perplexity-User`、`Applebot-Extended`：這是明示政策，不是行為改變。
- sitemap 靜態項目移除假的 `lastModified`（原本每次都是 `now`）。

## 影響

- 路由切換少了 loading 骨架的即時回饋，靠 `Link` prefetch 補回。
- 新增公開路由 `/llms.txt`，需列入 decideLogs/09 與 049-seo 的檢查清單。
- 文章頁仍有 2 個 layout 層的 hidden 區塊（`LocaleSwitch` 的 Suspense），
  屬於極小量，不動。
- 部署後必須重測 TTFB 與 hidden 區塊數，並確認 GPTBot / Gemini 能讀到
  部落格文章。
