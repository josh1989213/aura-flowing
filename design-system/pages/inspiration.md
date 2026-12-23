# 覆寫：靈感庫 `/inspiration` 與 `/inspiration/[slug]`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/inspiration`、`/inspiration/[slug]`（en）與
> `/zh-TW/inspiration`、`/zh-TW/inspiration/[slug]`（zh-TW）。
> 見 [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md)。

## 定位

靈感庫不是第二個部落格，也不是作品頁。它是**可執行的技術筆記**：
每篇都有一個看得到、玩得到、抄得走的成果，而不只是文字的關鍵程式碼。

與其他頁面的分工：

| 頁面 | 給誰 | 內容單位 |
|---|---|---|
| `/blog` | 一般讀者 | 散文式長文 |
| `/works` | 潛在客戶 | 完整品牌 demo |
| `/inspiration` | 開發者 | 單一技術 + 可玩的成果 |

## 色彩區隔

- `/inspiration` 列表頁背景 `--sumi-900`（暗底展牆，卡片 `--sumi-800`，hover `--sumi-700`）
- `/inspiration/[slug]` 文章頁背景 `--washi`（與部落格文章頁相同的閱讀表面）
- 成果舞台在文章頁內是 `--sumi-900` 的全寬暗色區塊，形成「亮 → 暗 → 亮」節奏
- 技術棧標籤：暗底用 `--indigo-300`，亮底用 `--indigo-800`
- 朱色只用於既有白名單：AF 朱印，以及 iframe 載入環（白名單第 4 項）

## `/inspiration` 列表（展牆）

```
┌────────────────────────────────────────────────────────────┐
│  03                          ← 直排標籤（暗色版）            │
│  Inspiration                                                │
│  可以在這裡動手玩的技術筆記（Serif 32–48px, max 34ch）        │
│                                                             │
│  [All] [GSAP] [three.js] [Canvas] [CSS]   ← mono 篩選 chips   │
│  ┌──────────────────────┐ ┌──────────────────────┐         │
│  │ ░ 預覽（hover/tap）  ░ │ │ ░ 靜態 poster        ░ │         │
│  │ 墨流 hover 粒子       │ │ 捲動揭示標題          │         │
│  │ GSAP · three.js 12-20 │ │ GSAP           11-30 │         │
│  └──────────────────────┘ └──────────────────────┘         │
│  ┌──────────────────────┐ ┌──────────────────────┐         │
│  │ ...                  │ │ ...                  │         │
└────────────────────────────────────────────────────────────┘
```

- 網格：桌機三欄、平板兩欄、手機單欄；1px `--sumi-600` 分隔，不用卡片框
- 卡片：16:10 封面、標題（Serif）、技術棧 + 日期（mono 12px）
- 篩選：`?stack=<slug>`，沿用 `FilterBar` 的 URL 狀態模式；
  標籤值來自 `tags`，不另建 taxonomy
- 空狀態：`inspiration.empty` 訊息，頁面仍存在

### 迷你預覽的節能行為

這是本頁唯一會動的地方，也是本頁最大的效能風險，規則如下：

| 條件 | 行為 |
|---|---|
| 桌機 hover | 播放該卡預覽 |
| 手機 | 點擊才播放（tap-to-play）；再點或捲出視窗即停 |
| 同時 hover 另一張 | 前一張立即停止，全頁永遠 ≤ 1 |
| 卡片離開視窗 | 停止並 `cancelAnimationFrame()` |
| 分頁切到背景 | 全部停止 |
| 播放超過 3 秒或一輪循環 | 自動停止，需再次 hover 才重播 |
| `prefers-reduced-motion: reduce` | 不建立任何預覽，只顯示靜態封面 |
| `navigator.connection.saveData` | 同上 |
| canvas 像素比 | `Math.min(devicePixelRatio, 1.5)`，目標 30fps |
| three.js | 只有該卡真的需要時才動態載入；停止時 `renderer.dispose()` |

動詞：預覽是**流**（跟隨游標 / 點擊推進），不是裝飾性循環。
`data-motion="current"`。

## `/inspiration/[slug]` 文章頁（工作坊）

```
┌────────────────────────────────────────────────────────────┐
│  ← Inspiration                                              │
│  GSAP · 2026-12-20 · 6 min read          ← mono label         │
│  用 ScrollTrigger 做不 jank 的釘住段落    ← Noto Serif 36–52px │
│  摘要…（--sumi-secondary, max 40ch）                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  封面 21:9                                            │  │
│  └──────────────────────────────────────────────────────┘  │
│  目錄（≥ 3 個 H2/H3 時顯示）                                  │
│  正文（Noto Sans 16–17px, lh 1.85, max 40ch / 65ch）          │
│                                                             │
│  ╔══════════════════════════════════════════════════════╗  │
│  ║ ▓ 成果舞台（全寬暗色）                                ║  │
│  ║ ▓  [ 操作提示 ]  [ 重播 ]  [ 看程式碼 ]                ║  │
│  ║ ▓  互動區（內嵌元件或 iframe）                         ║  │
│  ╚══════════════════════════════════════════════════════╝  │
│                                                             │
│  ┌ 程式碼（--sumi-900 反白）─────────────────────────────┐  │
│  │ const st = ScrollTrigger.create({...})               │  │
│  └──────────────────────────────────────────────────────┘  │
│  #gsap  #scrolltrigger                                       │
│  ┌ 有問題？用 WhatsApp 討論你的專案 → ┐                       │
│  ← 上一篇        下一篇 →           AF 朱印                   │
└────────────────────────────────────────────────────────────┘
```

### 成果舞台（DemoStage）

- 全寬（`100vw` 脫離正文欄寬），背景 `--sumi-900`，上下 1px `--sumi-600`
- 工具列：操作提示文字、重播按鈕、切換程式碼可見性
- 兩種模式：
  - `inline`：React 元件，`dynamic(..., { ssr: false })`
  - `iframe`：`sandbox="allow-scripts"`（不含 `allow-same-origin`），載入環為朱色 1px
- 舞台內同一時間只允許一個動畫元素
- reduced-motion：不載入 three.js，顯示封面 poster 與說明文字
- 舞台若無對應 demo（key 不存在 / 路徑不存在）：顯示 fallback 說明與連到作品頁的連結

### 程式碼區塊（CodeSample）

- 背景 `--sumi-900`、文字 `--ink-300`、等寬字
- 標頭上顯示語言與檔名（mono 11px `--ink-500`）
- 橫向捲動，不換行
- 行內程式碼：`--border-on-light` 淡底 + `--sumi-text` 墨字

### 動效注意

- 進場：整頁淡入一次（滲）
- 成果舞台：舞台內最多一個動效元素；重播是使用者觸發，不是循環
- 程式碼區塊無動效
- reduced-motion：全部靜態

## SEO 與 AEO

- 標題：`<title>` 為文章標題 + 站名；描述用 `excerpt`
- canonical 指向當前語系（`lib/seo.ts` 的 `alternates()`）
- 文章頁 JSON-LD：`TechArticle`；有成果舞台時另加 `HowTo`；有 FAQ 段落時加 `FAQPage`
- 列表頁 JSON-LD：`CollectionPage` + `ItemList`
- iframe 展示頁 `noindex, nofollow`

### AEO 撰寫規範（給作者）

為讓 AI 答案引擎能引用，每篇須符合：

1. 標題是明確的**問題或任務**（「怎麼讓 ScrollTrigger 不 jank」而不是「捲動動效」）
2. 開頭一句 **TL;DR**，直接給結論
3. 每個 H2 是一問一答的形狀，答案第一句就是完整答案
4. 成果舞台的**操作步驟要以文字寫出來**（不只放在畫面上）
5. 程式碼片段前後有用自然語言說明「這行在做什麼」
6. 有「什麼時候不要用」段落

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| `/inspiration` 標題區 | 靜態 | 走 next-intl message 檔 |
| `/inspiration` 篩選 | `Tags.title` `Tags.slug` | 技術棧篩選 chips |
| `/inspiration` 展牆卡片 | `Inspirations.title` `Inspirations.excerpt` `Inspirations.cover` `Inspirations.stack` `Inspirations.publishedAt` | 卡片標題、摘要、封面、標籤、日期 |
| `/inspiration` 展牆卡片 | `Media.alt` | 封面替代文字 / poster |
| `/inspiration` 預覽 | `Inspirations.content` | 從正文第一個 `demoStage` 的 `inlineKey` / `demoPath` 決定預覽 |
| `/inspiration/[slug]` meta | `Inspirations.stack` `Inspirations.publishedAt` | 技術棧、日期、閱讀時間 |
| `/inspiration/[slug]` 標題 | `Inspirations.title` `Inspirations.excerpt` | 標題與摘要 |
| `/inspiration/[slug]` 封面 | `Inspirations.cover` | 21:9 封面 |
| `/inspiration/[slug]` 封面 | `Media.alt` `Media.caption` | 替代文字與圖說 |
| `/inspiration/[slug]` 正文 | `Inspirations.content` | Lexical richText；含 `demoStage` 與 `codeSample` block |
| `/inspiration/[slug]` 標籤 | `Inspirations.stack` | 文末標籤列 |
| `/inspiration/[slug]` 上下篇 | `Inspirations.slug` `Inspirations.title` `Inspirations.publishedAt` | 依發佈時間取前後筆 |

- 列表頁只取 `_status = published`
- collection 欄位定義見 [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
