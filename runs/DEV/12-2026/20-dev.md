# Dev Log — 2026-12-20（文章：從同心圓到朱印）

## 做了什麼

把 Hero 墨暈 shader 的演進（同心圓 → domain warp → 墨吞食圓環 → 拖尾 →
CTA 聚合朱印）寫成可公開的技術文章，並補上 RichText 缺的 code block 渲染。
任務級距 L2 Standard（文章 + 單一元件渲染分支 + 測試），
計畫見 `ink_shader_blog_post_4898a421`（`.cursor/plans/`）。

**產出**

- `components/blog/RichText.tsx`：`renderNode` 新增 `case 'code'`，
  渲染為 `<pre>`（`bg-sumi-900` 底、`ink-300` 字、`overflow-x-auto`）包
  `<code className="whitespace-pre">`（不換行、保留縮排），依 `design-system/pages/blog.md`。
  內容管線本來就會把 fenced code block 轉成 Lexical `code` 節點
  （`lib/lexical-from-markdown.ts`），缺的只是渲染端。
- `components/blog/RichText.test.tsx`：新增一筆測試，斷言 `code` 節點渲染成
  `pre > code`、帶深底與橫向捲動 class、文字與換行完整保留。
- `content/posts/ink-ring-to-seal.md`：中英雙語文章（`<!--:zh-TW-->` 分界），
  六段：距離場同心圓、domain warping、墨吞食圓環、拖尾與朱印、移動端決策。
  程式碼摘自 `components/hero/InkScene.tsx`（邏輯未改，僅省略部分行）。
- `runs/decisions/2026-12-20-mobile-ink.md`：移動端不載入 three.js 墨暈的決策
  （下載成本、耗電、無 hover、動畫預算、靜態 SVG 承接同一語彙；
  `prefers-reduced-motion` 走同一分支）。

**發佈**

- 本機 dev server（:5174）在跑，用既有本機管理員 `dev@aura.local` 執行
  `pnpm --filter web seed`：`Synced 5 projects and 4 posts from content/, plus settings.`
- 英文 slug `ink-ring-to-seal`、中文 slug `同心圓到朱印`，兩個 locale 的
  title / excerpt / content 都已寫入；各 locale 各有 6 個 code 節點。

## 驗證輸出

- typecheck（`tsc --noEmit`）：exit 0
- lint（`eslint .`）：exit 0（1 個既有 warning，`ConsentBanner.test.tsx` 未使用的 `vi`）
- test（`vitest run`）：18 files / 95 tests passed（含新的 RichText code block 測試）
- gates（`node scripts/check-all.mjs`）：六個 gate 全 PASS
- 文章頁（dev server）：
  - `en /blog/ink-ring-to-seal`：200，6 個 `<pre>`，title
    「From concentric rings to a vermilion seal — AURA」
  - `zh-TW /zh-TW/blog/同心圓到朱印`：200，6 個 `<pre>`，title
    「從同心圓到朱印：一團墨的誕生 — AURA」

## 晚間追加：封面、圖片優化模組與 OG 圖

L3 Heavy（內容模型變更 + migration + 跨層），計畫見
`blog_cover,_media_optimizer_and_og_image_ca40c863`，
決策見 `runs/decisions/2026-12-20-blog-cover.md`。

**產出**

- `apps/web/scripts/optimize-media.mjs`：sharp 為核心的優化模組與 CLI。
  `optimizeImage()` 依 preset resize、轉 WebP，超過位元組上限就逐級降 quality
  （80→70→60→50），到底仍超標直接報錯。三個 preset：
  cover 2520×1080 / 300KB、card 1600×1000 / 200KB、og 1200×630 / 150KB。
- `apps/web/scripts/make-cover.mjs`：以 mulberry32 PRNG（seed = hash(slug)）
  繪製墨暈 + 同心圓環 + 朱印的 SVG，再交給優化模組輸出三種尺寸。
  顏色從 `app/tokens.css` 執行時解析，不內嵌 hex。
- `content/media/*.webp`：四篇文章各 3 張（cover / card / og），共 12 張，
  每張 11–28 KB。
- `Posts` 新增可選 `ogImage`（upload → media），migration
  `20261219_190035_add_post_og_image.ts`。
- `content-loader` 支援 `coverAlt` / `ogImage`；四篇文章 frontmatter 補上
  `cover`、`ogImage`、`coverAlt`。
- `sync-core` 的 `media()` 接受 `alt`，OG 圖另以「(social card)」結尾；
  `syncPosts` 同步 `ogImage`。
- 文章頁 `generateMetadata` 輸出 `openGraph.images`（絕對 URL、1200×630、alt），
  未設 `ogImage` 時退回 cover；站台 host 未知時省略而非指向 localhost。
- `media:cover` / `media:optimize` 指令（apps/web 與根 package.json）。

**修正**

- 本機 D1 的 schema 由 push 模式管理（`payload_migrations` 只有 `dev`）。
  手動 ALTER 加欄位後，push 嘗試重建 `_posts_v` 與既有 index 衝突，
  dev server 500。改為重置本機 D1（保留 `metadata.sqlite`）讓 push 重建，
  再以 `first-register` 建管理員並重跑 seed。
- `new URL(url, undefined)` 在沒有 `NEXT_PUBLIC_SITE_URL` 時會拋錯，
  metadata 靜默失敗。改為 host 未知時不輸出 `og:image`。

## 驗證輸出（晚間追加）

- typecheck：exit 0
- lint：exit 0（同一既有 warning）
- gates（`node scripts/check-all.mjs`）：六個 gate 全 PASS
  （token gate 一開始抓到 make-cover.mjs 的 7 個硬編碼 hex，改為讀 tokens.css 後通過）
- 本機文章頁 `http://localhost:5174/blog/ink-ring-to-seal`：200，且
  `og:image` = `http://localhost:5174/api/media/file/ink-ring-to-seal-og.webp`、
  `og:image:width` = 1200、`og:image:alt` = 文章標題 (social card)、
  封面 `<img alt>` = coverAlt。

## 待人工驗收

- 程式碼區塊目視：深底淺字、可橫向捲動、縮排保留
- 375 / 768 / 1024 / 1440 四寬度版面
- 手機（<768px）只有靜態墨暈 SVG 與朱印，Network 不請求 three.js
- 封面圖目視（墨暈 + 朱印的構圖與色調）
- 正式站部署與 seed 後，貼連結到社群平台確認預覽卡
- 正式站已在 2026-12-20 驗證：og:image 為絕對 URL、canonical 正確、
  cover / og 圖以 image/webp 200 回應。重建時需帶
  `NEXT_PUBLIC_SITE_URL=https://aura-flowing.com`（build-time 變數）。
