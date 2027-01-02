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
- 成果舞台在文章頁的右欄（桌機）或正文前（手機）是 `--sumi-900` 的暗色區塊，形成「亮 → 暗 → 亮」節奏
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
- chips 只列**上層**標籤（`lib/tag-tree.ts` 的 `topLevelTags`）。
  `ScrollTrigger`、`motion` 掛在 `GSAP` 底下，選 `GSAP` 時用
  `descendantIds` 連子項一起篩選；標籤樹的來源是 `content/tags.md`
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
│  ┌── 出處 callout（sourceProject／靈感庫文章） ──────┐    │  ← OriginCallout
│  │ 完整互動作品 / 可玩 Demo / 靈感庫文章              │    │
│  └────────────────────────────────────────────────────┘    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  封面 21:9                                            │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌ 左：閱讀欄 ───────────────────┐ ┌ 右：sticky 舞台 ─────┐  │
│  │  目錄（≥ 3 個 H2/H3 時顯示）    │ │ ╔═══════════════════╗ │  │
│  │  正文（Noto Sans, lh 1.85）    │ │ ║ ▓ 成果舞台 420px  ║ │  │
│  │                               │ │ ║ ▓ [重播] [程式碼]  ║ │  │
│  │  ┌ 程式碼（--sumi-900）──────┐  │ │ ║ ▓  互動區         ║ │  │
│  │  │ const st = ScrollTrigg… │  │ │ ╚═══════════════════╝ │  │
│  │  └─────────────────────────┘  │ │                       │  │
│  │  #gsap  #scrolltrigger        │ │                       │  │
│  │  ┌ 有問題？用 WhatsApp → ┐    │ │                       │  │
│  └───────────────────────────────┘ └───────────────────────┘  │
│  ← 上一篇        下一篇 →           AF 朱印                   │
└────────────────────────────────────────────────────────────┘
```

桌機（`lg` 以上）是兩欄：左閱讀欄、右 sticky 舞台欄（420px 寬）。
手機（`<lg`）單欄，順序改為 header → 封面 → 成果舞台 → 目錄 → 正文，
讓讀者在讀長文前就能先玩到成果。舞台只掛載一次（由
`stagesFromContent()` 取出，`RichText` 以 `renderStages={false}` 略過）。

### 出處 callout（`<OriginCallout />`）

`<header>` 之後、封面 `<figure>` 之前渲染 `apps/web/components/ui/OriginCallout.tsx`，
與 `/blog/[slug]` 共用：1px `--border-on-light`、`--paper` 底色、`--indigo-800` 標籤、
圓角 0、無 box-shadow、零新增朱色；字串走 `next-intl` `origin` namespace。
`sourceProject` 存在時連 `/works/<slug>` 與（若 `demoAction() === 'ready'`）
`/demo/<slug>`，另依 `apps/web/lib/origin.ts` 連靈感庫文章（配對條目或
`/inspiration`）；`sourcePath` 是內部欄位，**絕不渲染**。正文另須有
`## Where this effect lives`／`## 這個效果做在哪裡`，不得塞進 `## FAQ`、不得寫 repo 檔案路徑（`.cursor/rules/050`）。

### 成果舞台（DemoStage）

- 寬度隨容器（不再用 `100vw` 破出，`100vw` 含垂直捲軸寬度會造成水平溢出），
  背景 `--sumi-900`，上下 1px `--sumi-600`
- `compact`（文章頁右欄用）：內容區固定上限 420px、`overflow-hidden`，
  工具列與 caption 照舊；同一時間只顯示一個舞台區塊的互動
- 工具列：操作提示文字、重播按鈕、切換程式碼可見性
- 兩種模式：
  - `inline`：React 元件，`dynamic(..., { ssr: false })`
  - `iframe`：`sandbox="allow-scripts"`（不含 `allow-same-origin`），載入環為朱色 1px
- 舞台內同一時間只允許一個動畫元素
- `compact` 時以 `pinned={false}` 傳給 demo：sticky 欄內不可再 `pin`
  （ScrollTrigger 的 pin 會與 sticky 衝突），改為**右側垂直捲軸 bar**：
  往下拖抽卡、往上拖回卡，不使用滑鼠移入即跳轉的指標跳動（UX-030）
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

1. 標題是**效果的名稱**（英文原詞 + 中文對應），不是句子；技術論述放摘要與正文（UX-030）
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

## repo-first 撰寫格式

文章與標籤字典都放在 repo（`content/`），再由 `sync-core.ts` 同步進 D1：

| 檔案 | 內容 |
|---|---|
| `content/inspirations/<slug>.md` | 靈感庫文章。frontmatter：`title` / `zhTitle` / `slug` / `zhSlug` / `excerpt` / `zhExcerpt` / `stack` / `related` / `cover` / `coverAlt` / `ogImage` / `publishedAt` / `status` |
| `content/tags.md` | 標籤字典，一行 `slug \| title \| parent` |

正文的雙語分界是 `<!--:zh-TW-->`：之前是英文、之後是 zh-TW。

### 自訂 fenced block

| 寫法 | 轉成 | 渲染 |
|---|---|---|
| ```` ```demo ```` + `mode:` / `inlineKey:` / `demoPath:` / `caption:` / `code: \|` | `demoStage` block | `DemoStage`（成果舞台） |
| ```` ```ts filename=ring.ts ```` | `codeSample` block（`language` / `filename` / `code`） | 檔名標頭 + 程式碼區塊 |
| ```` ```glsl ```` | `code` 節點 | 一般程式碼區塊 |

未知的 directive key 會被忽略，但不會丟掉其他內容。

### inline demo 清單

`lib/inspiration.ts` 的 `DEMO_KEYS` 是唯一清單，必須與
`components/inspiration/registry.ts` 的 `REGISTRY` 及
`Inspirations.ts` 的 `inlineKey` 選項三方一致：

| key | 內容 |
|---|---|
| `hover-ink` | GSAP 墨痕 hover |
| `ink-particles` | three.js 粒子 |
| `ring-to-ink` | three.js shader：同心圓經 domain warp 被墨吃掉 |
| `card-stack` | GSAP ScrollTrigger：3D 卡片堆疊（五張和紙色中央朱印卡）；展牆 hover 均速抽走 1–2 張，文章舞台右側靛藍捲軸 bar 上下拖曳抽卡／回卡 |
| `daylight-sections` | Canvas：五段等權重日照時間軸；展牆 hover 均速走過前兩段，文章舞台右側靛藍 bar 拖曳／鍵盤前後移動 |
| `tower-shadow` | Canvas：塔體 12° 有限微轉 × 地面影子掃動（共用 `sunVector`）；右側靛藍 bar 拖曳／鍵盤控制 |
| `dusk-visibility` | Canvas：正午至暮灰的天空混合與大樓可見性下限；右側靛藍 bar 拖曳／鍵盤，附舊端點對照 |
| `coffee-cup-slosh` | Canvas：放大置中的一體化杯體（杯口／液面／杯耳共用局部座標不分离）、搖桿二維傾杯（±2.5°）、誇張阻尼液面堆高與震盪、推邊停留 0.35 秒後 120°/s 旋轉（杯耳換邊、商標橫掃，±180°）；展牆 hover 3 秒左右轉杯，文章舞台可拖曳／點擊；搖桿與讀數懸浮外側不壓杯身 |
| `dual-damping-progress` | Canvas：單一目標進度餵給快（0.07）慢（0.035）兩層阻尼，同屏畫目標線、兩條響應曲線與兩層視差方塊；右側靛藍 bar 拖曳／鍵盤上下移動目標進度，展牆 hover 3 秒決定性掃描 |
