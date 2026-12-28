# 覆寫：部落格 `/blog` 與 `/blog/[slug]`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> **這是全站唯一的淺色閱讀區**，與暗色的展示區形成「暗 → 亮」的節奏轉換。
> 路由：`/blog`、`/blog/[slug]`（en）與
> `/zh-TW/blog`、`/zh-TW/blog/[slug]`（zh-TW）。見
> [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md)。

## 色彩區隔

- `/blog` 列表頁背景 `--paper` (`#FAFAFA`)
- `/blog/[slug]` 文章頁背景 `--washi` (`#F5F2EC`) → 和紙感，長文閱讀更柔和
- 兩頁之間的差異（paper vs washi）本身就是分節，不需要額外的色塊
- 分類標籤用 `--indigo-800` (`#1B3A6B`) → 對比 10.79（AAA），在淺底清晰但不搶戲

## 封面圖尺寸

同一構圖輸出三種比例，主體放在中央 16:10 安全區：

| 表面 | 比例 | 尺寸 | 位元組上限 |
|---|---|---|---|
| 文章頁封面 | 21:9 | 2520 × 1080 | 300 KB |
| 列表卡片 | 16:10 | 1600 × 1000 | 200 KB |
| OG / 社群卡 | 1200 × 630 | 1200 × 630 | 150 KB |

格式 WebP。產生：`pnpm media:cover --slug <slug> --seed <n>`；
手上已有圖時：`pnpm media:optimize <input> --prefix <slug>`。
內容為墨暈 + 朱印，與 Hero 同一套語言。

## `/blog` 列表

```
┌────────────────────────────────────────────────────┐
│  02                          ← 直排標籤（淺色版）    │
│  / Journal                                          │
│                                                    │
│  寫下我實作時踩過的坑，和真正有效的效能優化做法       │
│  （Noto Serif 32–48px, --sumi-text, max 34ch）       │
│                                                    │
│  [All] [three.js] [GSAP] [Performance] [React]     │
│  ┌────────────────────────────────────────────┐    │
│  │ [封面 16:10]  標題                    2026-12-01│    │
│  │               摘要兩行…                     │    │
│  │               #three.js  #Performance       │    │
│  └────────────────────────────────────────────┘    │
│  ┌──────────────────────┐ ┌────────────────────┐  │
│  │ 封面      標題        │ │ 封面      標題      │  │
│  └──────────────────────┘ └────────────────────┘  │
└────────────────────────────────────────────────────┘
```

- 第一篇為**橫向大卡**（封面在左 7 欄、內容在右 5 欄），其餘兩欄
- 列表項目之間用 1px `--border-on-light` (`#E5E1D8`) 分隔，不用卡片框
- 日期用 mono 12px `--sumi-secondary`
- 標籤用 `--indigo-800`，非 hover 狀態不加底色；hover 時轉為藍底白字
- 每張卡右下角一顆「閱讀」按鈕（`MotionAction`，`underline` 方案）。
  `aria-label` 帶文章標題，避免同頁多個同名連結。
  動效屬 **滲**：進場淡入上浮 8px、hover 時 1px 底線由左長出 200ms、
  離場 150ms 收回；`prefers-reduced-motion` 下不建立任何 tween
- 底線長出後，同一道 20% 朱紅掃光掠過一次（300ms，白名單第 6 處，UX-026）
- 朱光只疊在按鈕上，不是文字色也不是底色

## `/blog/[slug]` 文章頁

```
┌────────────────────────────────────────────────────┐
│  ← Journal                                          │
│  Performance · 2026-12-01 · 8 min read               │  ← mono label
│  用 GSAP ScrollTrigger 做效能友善的滾動動畫           │  ← Noto Serif 36–52px
│  摘要…（18px, --sumi-secondary, max 40ch）           │
│  ┌── 出處 callout（sourceProject／靈感庫文章） ───┐ │  ← OriginCallout
│  │ 完整互動作品 / 可玩 Demo / 靈感庫文章            │ │
│  └────────────────────────────────────────────┘    │
│  ┌────────────────────────────────────────────┐    │
│  │  封面圖 21:9                                 │    │
│  └────────────────────────────────────────────┘    │
│  正文（Noto Sans JP 16–17px, lh 1.85, max 40ch）     │
│  ┌─── 進階用法 ─────────────────────┐                │
│  │ const { ctx } = useGSAP({...})  │  ← 等寬字      │
│  └─────────────────────────────────┘                │
│  #gsap  #scrolltrigger                              │  ← 連到 tag 頁
│  ┌────────────────────────────────────────────┐    │
│  │ 相關文章（同分類最新 2 篇）                    │    │
│  └────────────────────────────────────────────┘    │
│  ┌────────────────────────────────────────────┐    │
│  │ 有問題？用 WhatsApp 討論你的專案 →            │    │
│  └────────────────────────────────────────────┘    │
│  ← 上一篇        下一篇 →                            │
└────────────────────────────────────────────────────┘
```

### 出處 callout（`<OriginCallout />`）

`<header>` 之後、封面 `<figure>` 之前渲染 `apps/web/components/ui/OriginCallout.tsx`。
依文章的 `sourceProject`（relationship → `projects`）組 `/works/<slug>`，並在
`demoAction() === 'ready'` 時補 `/demo/<slug>`；另依 `apps/web/lib/origin.ts`
顯示靈感庫文章連結（配對條目或 `/inspiration`）。`sourcePath` 是內部欄位，**絕不渲染**。

- 1px `--border-on-light` 邊框、`--paper` 底色、`--indigo-800` 標籤與連結；
  `border-radius: 0`、`box-shadow: none`，**零新增朱色**（UX-029）。
- 所有字串走 `next-intl` `origin` namespace，不在元件內硬編碼（4.4）。
- 正文另須有 `## Where this effect lives`／`## 這個效果做在哪裡`（`.cursor/rules/047`）。

### 正文排版（淺底閱讀的關鍵）

- 內容寬度 **65ch（英文）/ 40 個漢字（中文，`max-width: 40em`）**。
  注意 `ch` 是拉丁字母「0」的寬度，中文用 `40ch` 一行只放得下約 20 字，會擠成一條細線
- 標題 `max-w-[52rem]`（約 1.3 倍正文寬），長標題自然斷行、靠左對齊
- 行高 **1.85**（中文），字級 16–17px
- 段落間距 1.5em
- 行內程式碼：`--border-on-light` 淡底 + `--sumi-text` 墨字，等寬字 0.9em、無圓角。
  **不可**用深底配繼承的墨色字（會變成黑底黑字，必須選取反白才看得到）
- 程式碼區塊：背景 `--sumi-900`（反白，與淺底文章形成強烈對比），
  文字 `--ink-300`，捲動時橫向捲動不換行
- 引用區塊：左側 2px `--vermilion` 直線 + 縮排 + Noto Serif 斜體
  （朱色白名單第 3 項）
- 標題層級：H2 24–36px、H3 20px、錨點可點（hover 顯藍色 `--indigo-800`）→ 顏色變化屬 **滲**
- 首字下沉（drop cap）**不用** → 太 magazine，會跟你的動效調性打架

### 動效注意

- 本頁無版面動效；錨點 hover 只是顏色變化，屬 **滲**（無位移）

### 文末

- 標籤列
- WhatsApp CTA 區塊：白底 + 1px 邊框，藍色「→」（`--indigo-800`）
- **AF 朱印簽名**：文章最末右下角放朱印，52 × 52（白名單第 1 項）
- 上一篇 / 下一篇：1px 邊框、`--sumi-secondary` 文字、hover 反轉

## `/blog/tag/[slug]` 與 `/blog/category/[slug]`

文章叢集的落地頁，沿用 `/blog` 列表的淺色閱讀版面（`--paper`、1px 分隔線、不用卡片框）：

- 頂部一條返回 `/blog` 的 mono 連結
- H1 是標籤名（`#gsap`）或分類名
- 文章以 `PostCard` 兩欄網格排列，依 `publishedAt` 新到舊
- 沒有文章時顯示 `blog.empty` 的訊息，頁面仍存在（不 noindex，避免留下空的索引頁爭議時再處理）
- 結構化資料：`CollectionPage` + `ItemList`
- 文章頁文末的每個 tag 都連到對應的 tag 頁；分類標籤連到 category 頁

## i18n 注意

- 中文文章用 `line-break: strict`，避免標點在行首
- 中文文章避免 `text-wrap: balance`（會與 SplitText 衝突且中文不需要）
- 日期格式隨語系（en: `2026-12-01`；zh-TW: `2026 年 12 月 1 日`）
- 「8 min read」在中文版改為「8 分鐘閱讀」
- 所有 UI 字串走 Payload 的 locale 欄位或 next-intl，不可硬編碼在元件裡
- **slug 是多語的**：en 與 zh-TW 各自有 slug，
  `/blog/my-post` 與 `/zh-TW/blog/我的文章` 是同一篇文章
- 上一篇 / 下一篇依**當前語系**的發佈時間排序
  → zh-TW 版可能連到 en 版文章（若該文沒有中文版），
  此時標題顯示中文版標題（若無則顯示 en 標題）並加「EN」標記
- 分類與標籤的**名稱是多語的**（`Categories.title`、`Tags.title` 為 localized），
  但技術棧標籤（`GSAP`、`three.js`）不翻譯

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| `/blog` 標題區 | 靜態 | 走 next-intl message 檔 |
| `/blog` 分類篩選 | `Categories.title` `Categories.slug` | 篩選選項 |
| `/blog` 標籤列 | `Tags.title` `Tags.slug` | 篩選選項 |
| `/blog` 列表 | `Posts.title` `Posts.excerpt` `Posts.cover` `Posts.category` `Posts.tags` `Posts.publishedAt` `Posts.readingTime` | 卡片與大卡。依 `publishedAt` 排序，第一篇置頂 |
| `/blog` 列表 | `Media.alt` | 封面縮圖的替代文字 |
| `/blog/[slug]` meta | `Posts.category` `Posts.publishedAt` `Posts.readingTime` | 分類、日期、閱讀時間 |
| `/blog/[slug]` 標題 | `Posts.title` `Posts.excerpt` | 標題與摘要 |
| `/blog/[slug]` 封面 | `Posts.cover` | 21:9 封面 |
| `/blog/[slug]` 封面 | `Media.alt` `Media.caption` | 封面的替代文字與圖說 |
| `/blog/[slug]` 正文 | `Posts.content` | Lexical richText，H2/H3 有錨點 id 供目錄與深連結 |
| `/blog/[slug]` 標籤 | `Posts.tags` | 文末標籤列，連到 `/blog/tag/[slug]` |
| `/blog/[slug]` 相關文章 | `Posts.category` `Posts.title` `Posts.slug` | 同分類最新 2 篇 |
| `/blog/[slug]` 上下篇 | `Posts.slug` `Posts.title` `Posts.publishedAt` | 依 `publishedAt` 取前後筆 |
| `/blog/tag/[slug]` 標題 | `Tags.title` `Tags.slug` | 由 slug 反查標籤 |
| `/blog/tag/[slug]` 列表 | `Posts.title` `Posts.excerpt` `Posts.cover` `Posts.publishedAt` | 同一標籤的文章，依 `publishedAt` 排序 |
| `/blog/category/[slug]` 標題 | `Categories.title` `Categories.slug` | 由 slug 反查分類 |
| `/blog/category/[slug]` 列表 | `Posts.title` `Posts.excerpt` `Posts.cover` `Posts.publishedAt` | 同一分類的文章，依 `publishedAt` 排序 |

- `readingTime` 是 **derived 值**（由 `content` 字數推導），**不存資料**。
  理由：內容改了但閱讀時間沒更新，是訪客最容易發現的資料漂移。
  中英文字元加權不同（中文一字約等於英文兩個字元的資訊量），
  換算規則在實作階段定案，見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
- `Media` 是 `Posts.cover` 的關聯目標
- 列表頁只取 `_status = published` 的文章（草稿不外洩）
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
