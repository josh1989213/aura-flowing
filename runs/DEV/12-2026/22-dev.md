# Dev Log — 2026-12-22（部落格 SEO 深度稽核與部署）

任務級距 L3 Heavy（SEO / sitemap / structured data / 新路由 / Deploy）。
計畫：`.cursor/plans/blog_seo_deep_audit_34f1b996.plan.md`（未修改）。

## 做了什麼

- sitemap 的 hreflang 改用 `getLocalizedEntries()` 以文件 id 配對雙語文章，
  不再用 slug 字串推測；另補 tag / category 彙總路由。
- 新增 `/feed.xml`（RSS 2.0，支援 `?locale=zh-TW`），layout 宣告 alternate。
- 補 metadataBase、Twitter 卡、article OG 欄位；BlogPosting JSON-LD 加
  keywords / articleSection / wordCount / isPartOf / cover / ogImage，
  Person 補 sameAs，新增 CollectionPage 與 ItemList。
- RichText heading 加 id 並產生 TOC；七篇文章補上下文內部連結與 related posts。
- `sitemap.ts` / `feed.xml/route.ts` 加 `export const dynamic = 'force-dynamic'`，
  避免 build 時在沒有 D1 binding 的情況下預渲染失敗。

## commit / deploy

- commit `9a3e540`：`feat(seo): deepen blog indexing, metadata, structured data and internal links`
- push 到 `origin/main`。
- `pnpm --filter web build:worker`（帶 `NEXT_PUBLIC_SITE_URL=https://aura-flowing.com`）
  → `npx wrangler deploy`，exit 0。

## 驗證輸出（正式站 aura-flowing.com）

- `/robots.txt`：200，指向 sitemap，未誤擋。
- `/sitemap.xml`：200；含靜態路由、雙語文章、tag / category 路由；
  hreflang 成對且 x-default 指向英文。
- `/feed.xml`：200，RSS 2.0 格式正確。
- `/blog/ink-scene-threejs`：200，canonical / hreflang / JSON-LD 均存在。
- 本地化 slug 交叉驗證（本次修正核心）：
  - `https://aura-flowing.com/blog/scroll-driven-motion`
  - `https://aura-flowing.com/zh-TW/blog/滾動動效`
  兩個 `<url>` block 互指，不是把英文 slug 直接套到中文路徑。
- gates（typecheck / lint / test / check-all）全綠，細節見 commit message。

## 待人工處理

- 到 Google Search Console 與 Bing Webmaster Tools 提交 sitemap：
  `https://aura-flowing.com/sitemap.xml`，並請求索引新路由。
- 目視確認tag / category 頁在 375 / 768 / 1024 / 1440 的表現。
