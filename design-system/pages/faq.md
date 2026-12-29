# 覆寫：常見問題 `/faq`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/faq`、`/zh-TW/faq`（en 無前綴，zh-TW 帶前綴）。
> 方案 B「AEO 問答劇場」：靜態 SSG、全部問答輸出在初始 HTML、兩項受控 GSAP 動效。
> 決策來源：`runs/decisions/2026-12-29-nav-consolidation-and-faq.md`、UX-032。

## 色彩與版面

- 背景 `--paper` (`#FAFAFA`)、文字 `--sumi-text`、連結與標記 `--indigo-800` (`#1B3A6B`，對比 10.79 AAA)。
- 零圓角、零陰影；所有分節用 `1px --border-on-light` 髮絲線，不用卡片框。
- 內容行寬上限 `40em`（繁中約 40 漢字／行、行高 1.85、`line-break: strict` 由 `:lang(zh-TW)` 全域規則提供；英文 65ch）。
- TL;DR 以 `1px --indigo-800` 左線標示，與首頁 02 的引文語言一致；不使用朱色。

## 區段順序

1. 頁首：`FAQ / AEO` mono eyebrow、H1「常見問題」、一句 lead、TL;DR 區塊。
2. 合作與報價的路徑：四步 `<ol>`，左側 1px 藍線隨捲動_draw（`current`），無 pin。
3. 問題分類導覽：A–F 六組錨點列表。
4. 29 題問答：六個 `<FaqAccordion />` 群組，每題 H2/H3 是完整問句，答案第一句即結論。
5. 「什麼時候不適合找我做」：六條商務界線（高精度即時 3D 人物、WordPress 整站／SaaS、套模板、立即上線、先看成品再付款、無上限修改）。
6. WhatsApp CTA（指向首頁 `#cta`）與延伸閱讀（`#maker`、`/works`、`/blog`、`/terms`）。

## 動效注意

- **① 墨問・流答**（`FaqAccordion.tsx`，`data-motion="permeate"`）：所有答案由 SSR 輸出在 DOM；展開時 GSAP 只做 `opacity` + `y: 12`，進場 `MOTION.enter`（0.6s，`expo.out`），收合 `MOTION.exit`（0.25s，`power1.in`）；收合答案是 `hidden`，展開時才顯示。
- **② 報價 1px 藍線**（`FaqProcessLine.tsx`，`data-motion="current"`）：比照 `ProcessLine.tsx` 的 `scrub: MOTION.scrub`（0.6s）與 `strokeDashoffset`，端點墨點只做 `opacity`；**不 pin、不劫持捲動**。
- 每視窗最多 2 個動畫元素；`prefers-reduced-motion: reduce` 時兩者都不建立 tween，問答與流程內容完整可見。

## AEO 約束

- **無路由層 `loading.tsx`**：不得用 Suspense 包住問答，爬蟲必須在初始 HTML 取得全部 29 題問句與答案。
- `generateMetadata` 提供 `alternates(locale, '/faq')`（canonical＋hreflang＋x-default）。
- `<JsonLd data={faqJsonLd(pairs)} />` 與 `<JsonLd data={breadcrumbJsonLd(...)} />`；`pairs` 與畫面可見答案同源（`faqPlainText` 剝除連結標記後逐字一致）。
- Google 已於 2026-05-07 停止顯示 FAQ rich results，JSON-LD 僅作語意與 AI 抽取用途。

## 內容來源

| 區塊 | 內容來源 |
|---|---|
| 全部問答、TL;DR、不適合清單、流程步驟 | 無 collection：由靜態語系訊息提供（非 Payload 資料） |
