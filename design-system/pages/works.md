# 覆寫：作品集 `/works` 與 `/works/[slug]`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/works`、`/works/[slug]`（en）與
> `/zh-TW/works`、`/zh-TW/works/[slug]`（zh-TW）。見
> [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md)。

## `/works` 列表

- 背景 `--sumi-900`
- 直排標籤 `01 / Selected Works` 固定左緣
- 篩選列：mono uppercase 標籤（All / 作品集 / 建築 / 咖啡 / SaaS / 保養品），
  選中項為藍底白字（`--indigo-800` 底 + `--ink-100` 字），
  未選中為透明底 + `--ink-300`
- 篩選狀態寫進 URL query（`?industry=saas`），可分享、可 SEO
- 網格：**錯位排列** — 奇數列右移 1 欄，產生非對稱節奏
- 卡片 hero 比例 16:10，1px `--sumi-600` 邊框
- 說明框：產業標籤（mono 11px uppercase `--ink-500`）+ 標題（Noto Serif 20px）
  + 設計理念（`--ink-300`，預設 2 行，`-webkit-line-clamp: 2`）
  + 技術標籤（mono 11px uppercase `--ink-500`）

### 卡片說明：預設 2 行 + 展開

卡片底部的說明由 `apps/web/components/ui/ProjectCardDetails.tsx`（client）負責：

- 「設計理念」小標（`works.designNote`）+ `Projects.designConcept`，預設 `line-clamp-2`
- 「展開」按鈕（`works.expand` / `works.collapse`）：
  - `aria-expanded` 反映狀態，`aria-controls` 指向被展開的容器（`useId`）
  - 展開後：完整 `designConcept`（去掉 clamp）＋「動態解說」區塊
- 「動態解說」小標（`works.motionNote`）+ `Projects.interactionNotes`，
  每列 `action → result`（mono 小標 + 藍色箭頭 + 白字），
  min-height 36px、`text-[0.875rem]`，比說明頁的 48px 版更緊湊
- **不做高度動畫**：只切換內容。這讓 reduced-motion 與「只動 transform/opacity」
  的規則自然成立，不需要額外分支
- 沒有任何內容可展開時（`designConcept` 空且無 `interactionNotes`）不渲染按鈕

### 卡片：hero 影片 + hover 3 秒預覽（尚未實作 scrub）

卡片 hero 區是一段預錄的互動影片，不是 iframe：

- 影片 16:10 容器、`muted` `playsInline`、`preload="none"`、`aria-hidden="true"`
  （卡片本身是 `<a>`，可讀資訊由下方文字提供）
- **桌機 hover**：`ProjectCardMedia` 播放影片，`PREVIEW_DURATION_MS = 3000`
  3 秒後停並重置回 poster；離開卡片立即停。影片與 poster 皆以 `object-contain`
  置於 `--sumi-900` 墨底上，非 16:10 來源完整顯示、不裁切左右（letterbox）
- **手機**（`matchMedia` 無 hover）：不做 scrub；點一下播放，再點一下進入 demo
- **`prefers-reduced-motion: reduce`**：不載入影片，只顯示 `cardPoster` 靜圖
- **無 `cardVideo`**：只顯示 `cardPoster`，不渲染 `<video>`
- **待辦（與 UX-025 的差距）**：規格原訂的 `video.currentTime` 隨滑鼠 X 位置 scrub、
  卡片 ≤3deg 微傾斜與「View demo」標籤跟游標尚未實作；補上時屬 L3 動效改動，
  影片需重錄為 8–12 秒。此互動歸類為**流**（方向跟隨游標），標記 `data-motion="current"`
- 卡片點擊目標依 `demoKind`：
  - `embedded` → `/demo/[slug]`
  - `site`（本站）→ `/`
- 卡片覆蓋標籤與說明頁 CTA 依 `demoAction(project)`（`lib/demo.ts`）：
  - `site` → `works.viewSite` / `works.visitSite`（連到 `/`）
  - `ready`（embedded 且有 `demoSlug`）→ `works.viewDemo` / `works.tryIt`
  - `comingSoon`（embedded 無 `demoSlug`）→ `works.comingSoon`

## `/works/[slug]` 說明頁

```
┌────────────────────────────────────────────────────┐
│  01                        ← 直排標籤               │
│  / Selected Works                                    │
│  ← 返回作品列表                                      │
│                                                    │
│  建築事務所                        [GSAP] [SVG]   │
│  一句話副標（Noto Serif 24px, --ink-300）            │
│  ┌──────────────────────────────────────────────┐  │
│  │  大視覺 16:9（可為影片或靜態圖）                 │  │
│  └──────────────────────────────────────────────┘  │
│  ────────────────────────────────────────────────  │
│  這是什麼                  │  技術拆解                │
│  用一句話說明這個 demo     │  • GSAP ScrollTrigger   │
│  ───────────────────────  │  • 水平 pinned 捲動     │
│  使用體驗                  │  • SVG stroke-dashoffset│
│  滑鼠移動 → 平面圖圖層揭露  │  • 效能最佳化             │
│  滾動 → 藍圖線稿逐段繪製    │  ────────────────────── │
│  ───────────────────────  │  成果 / 數據             │
│  ────────────────────────────────────────────────  │
│  ┌────────────────────────────────────────────┐    │
│  │  ▶  實際體驗這個展示專案（藍底白字大按鈕）     │    │
│  └────────────────────────────────────────────┘    │
│  換一個看看 → [下一個展示專案]                      │
│  [ WhatsApp 聊聊類似需求 ]                          │
└────────────────────────────────────────────────────┘
```

- 兩欄：`6 欄 / 5 欄 / 1 欄` 的不對稱分配（內容欄 6、側欄 5、留白 1）
- 欄間用 1px `--sumi-600` 垂直線分隔，不用卡片框
- 「實際體驗」按鈕是全頁唯一的藍底大按鈕 → 視焦引導
- 文末 WhatsApp CTA 的預填訊息帶上此展示專案名稱
- 頁尾 `[下一個展示專案]` 用 1px 邊框的次要按鈕

### 「使用體驗」區塊的寫法

不要用截圖清單。用**互動指示**：

```
滑鼠移動  →  粒子重新分布
滾動      →  幾何體切換材質
點擊      →  場景換色
```

mono label + 藍色箭頭（`--indigo-300`）+ 白色描述。每行 48px 高，像一份操作手冊。
這比截圖更能預先教會客戶怎麼玩你的 demo。

## SEO

- 說明頁 `index`，標題格式 `作品名 — AURA`
- 每頁 `og:image` 用 R2 產生的 1200×630 圖
- Demo 體驗頁 `noindex`（規則見 `demo.md`）

## 語系

- 篩選狀態寫在 URL query（`?industry=saas`），
  **與 locale 前綴並存**：`/zh-TW/works?industry=saas`
- 語系切換時**保留 query string**：
  `/works?industry=saas` ↔ `/zh-TW/works?industry=saas`
- 產業的值（`saas`、`coffee`…）不隨語系改變，是穩定識別；
  篩選列的顯示文字（「全部」「SaaS」「咖啡」）走 next-intl
- `techTags` 的標籤名稱**不隨語系改變**（`GSAP`、`three.js`、`WebGL`
  是技術名稱），但技術標籤只顯示在卡片上，不作為篩選

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| `/works` 篩選列 | `Projects.industry` | 篩選選項。顯示文字走 next-intl，值為產業 slug |
| `/works` 網格 | `Projects.title` `Projects.designConcept` `Projects.cardVideo` `Projects.cardPoster` `Projects.techTags` `Projects.order` `Projects.demoKind` | 卡片。依 `order` 排序 |
| `/works` 網格 | `Media.alt` | poster 的替代文字（無障礙必要） |
| `/works` 網格 | `Projects.featured` | 首頁精選標記（卡片上不顯示，但用於篩選或後續擴充） |
| `/works/[slug]` 標題區 | `Projects.title` `Projects.summary` `Projects.designConcept` `Projects.techTags` | 標題、副標、設計構想、技術標籤 |
| `/works/[slug]` 大視覺 | `Projects.heroMedia` | 16:9 主視覺 |
| `/works/[slug]` 大視覺 | `Media.alt` `Media.caption` | 主視覺的替代文字與圖說 |
| `/works/[slug]` 這是什麼 | `Projects.description` | blocks 內容 |
| `/works/[slug]` 技術拆解 | `Projects.techBreakdown` | 陣列文字 |
| `/works/[slug]` 使用體驗 | `Projects.interactionNotes` | 陣列，每項的 `action` / `result` |
| `/works/[slug]` 成果 | `Projects.results` | blocks 內容 |
| `/works/[slug]` 下一個 | `Projects.slug` `Projects.title` | 依 `order` 取下一筆 |

- `Media` 是 `Projects.cardVideo`、`Projects.cardPoster`、`Projects.thumbnail`
  與 `Projects.heroMedia` 的關聯目標
- 說明頁的「實際體驗」按鈕連到 `/demo/[slug]`，
  slug 取 `Projects.slug`；`demoKind = site` 時改連到 `/`
- 靜態資產路徑 `/demos/[slug]/` 由 `Projects.demoSlug` 決定，
  與 `Projects.slug` **是兩個欄位**（見 `demo.md` 的用語表）
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
