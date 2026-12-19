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

## 待人工驗收

- 程式碼區塊目視：深底淺字、可橫向捲動、縮排保留
- 375 / 768 / 1024 / 1440 四寬度版面
- 手機（<768px）只有靜態墨暈 SVG 與朱印，Network 不請求 three.js
