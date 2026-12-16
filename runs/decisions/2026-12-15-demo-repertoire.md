# Decision：展示專案改版為五個品牌敘事 demo

## 背景

原本的五個展示專案（後定為四個：`particle-morph`、`scroll-product`、
`magnetic-cursor`、`shader-gradient`）是「技術展示」型：每個 demo 展示一項
GSAP / three.js 能力。這個定位在沒有真實作品集時合理，但它們只證明「會動」，
不證明「能替某個產業做出一個像樣的網站」。

使用者提出新的方向：展示專案的敘事應該覆蓋不同產業（電商、SaaS、保養品、
不動產等），其中一個 demo 就是本站本身，讓客戶看到同一套技術能長成
完全不同的品牌樣貌。經討論後選定五個：**本站、建築事務所、咖啡烘焙、
SaaS 產品、保養品品牌**，舊的四個技術型 demo 全部退役。

同時使用者指定 demo 頁的呈現方式改為「卡片」：hero 區是一段預先錄好的
互動影片，滑鼠移過去會播放（並隨滑鼠位置 scrub），底下是設計構想的文字，
點擊卡片才進到可試玩的 demo 頁。

## 選項與決定

- 選項 A：保留四個技術型 demo，再加產業型 demo。
  → 否決。超過五個會稀釋每個 demo 的完成度，且兩種敘事混在同一個網格裡
  沒有共同的比較基準。
- 選項 B：產業 demo 全部套用 AURA 的設計系統（同一個品牌外觀）。
  → 否決。那就無法展示「同一套技術可以做出不同品牌」，失去改版的意義。
- 選項 C：卡片沿用 `?preview=1` 的 iframe 動態預覽。
  → 否決。每個 demo 都要多寫 preview 模式、手機無法預覽、五個 iframe 同時
  載入成本高。
- **選項 D（決定）**：
  - 五個 demo，一頁式（單頁長捲動 + 2–3 個招牌互動）：
    `aura-flowing`（本站）、`architecture-studio`、`coffee-roastery`、
    `saas-product`、`skincare-brand`。
  - 四個產業 demo 各自是獨立品牌宇宙，可使用自己的色票、圓角與字體，
    **不受 AURA 設計系統約束**；本站 demo 仍受 `MASTER.md` 約束。
  - 卡片改為「hero 影片 + 設計構想文字」：影片由 Playwright 腳本錄製，
    hover 時隨滑鼠 X 位置 scrub（`video.currentTime`），
    搭配卡片微傾斜與跟隨游標的「View demo」標籤。
  - 手機改為點一下播放、再點一下進入；`prefers-reduced-motion` 只顯示 poster。
  - `/works` 的主篩選由技術標籤改為產業（`?industry=`），技術標籤留在卡片上。

這個決定取代 UX-022（第一階段展示專案定為 4 個）。

## 影響

- `design-system/DECISIONS.md`：UX-022 標為已取代，新增 UX-024（五個品牌敘事）
  與 UX-025（影片卡片與 hover scrub）。
- `decideLogs/02-tech-stack.md`：`apps/demos/` 目錄改為五個新 slug，
  新增 Playwright + ffmpeg 的影片管線。
- `decideLogs/03-site-layout.md`：展示專案表與卡片呈現方式改寫。
- `decideLogs/07-i18n-routing.md`：slug 範例更新。
- `decideLogs/08-content-model.md`：`projects` 新增 `industry`、`designConcept`、
  `cardVideo`、`cardPoster`、`demoKind`；`demoSlug` 改為非必填；
  `media` 接受影片。
- `design-system/pages/works.md`、`home.md`、`demo.md`、`admin.md`：卡片與欄位規格。
- `.cursor/rules/010-visual-system.mdc`：globs 收斂到 `apps/web/**`，
  產業 demo 不再被 AURA 色彩規則套用。
- `scripts/check-visual-tokens.mjs`：掃描排除產業 demo，避免品牌色被誤判。
- `AGENTS.md`、`.cursor/rules/030-workflow-conventions.mdc`：demo 清單更新。

**已知缺口**：卡片影片尚未錄製，`cardVideo` / `cardPoster` 在 demo 完成前是空的；
`/works` 在資料不足時退回 poster 靜圖顯示，不顯示破損的影片元素。
