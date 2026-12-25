# 覆寫：展示專案體驗頁 `/demo/[slug]`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> **這個頁面是「作品本身」，設計要讓它感覺不出來。**
> 路由：`/demo/[slug]`（en）與 `/zh-TW/demo/[slug]`（zh-TW）。見
> [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md)。

## 原則

客戶點進來是為了**玩**。任何會分散注意力的 chrome 都必須讓路。
所以這頁幾乎是空的 —— 只有一個全螢幕 iframe 和一條會自動隱藏的工具列。

## 版面

```
┌────────────────────────────────────────────────────┐
│ ← 返回   粒子 morph 變形        [⛶ 全螢幕][↗ 新分頁]│  ← 半透明浮動列
├────────────────────────────────────────────────────┤
│                                                    │
│              iframe 100dvw × 100dvh                │
│              （demo 內部無邊框、無圓角）             │
│                                                    │
└────────────────────────────────────────────────────┘
```

- 工具列：`background: rgba(10,10,10,0.7)`、`backdrop-filter: blur(8px)`、
  1px `--sumi-600` 底線、高度 48px
- 工具列**預設隱藏**，滑鼠移到畫面上緣才滑入（150ms），2 秒無操作後收起 → **流**
  （方向跟隨指標位置）
- 頁面本身無導覽列、無頁尾
- 背景 `--sumi-900`（避免 iframe 未載入時的白閃）

## 載入流程

1. iframe 掛載（`src=/demos/<slug>/`）
2. demo 內部 script 送出 `postMessage({ type: 'ready' })`
3. 父層收到後淡入 iframe（opacity 0 → 1，250ms）並移除載入指示 → **滲**
4. 載入指示：極簡 —— 中央一個朱色 1px 圓環旋轉（不是 spinner 圖示）
   （朱色白名單第 4 項；此頁全站唯一的朱色）
   → **功能性循環**（回饋而非裝飾，是「流」原則的例外）

> demo 與主站同源 → `postMessage` 不需要指定 origin，但**仍建議寫明確的
> `targetOrigin`**，避免未來 demo 搬到別的網域時出錯。

## 工具列按鈕

| 按鈕 | 行為 |
|---|---|
| `← 返回` | `router.back()`；無 history 時 fallback 到 `/works/<slug>` |
| `⛶ 全螢幕` | `requestFullscreen()`，全螢幕後自動隱藏工具列 |
| `↗ 新分頁` | `window.open(demoUrl, '_blank')` — 給想自己慢慢玩的客戶 |

圖示：Phosphor `ArrowLeft` / `CornersOut` / `ArrowSquareOut`，24px，線性。

## demo 端的契約

每個 demo 必須遵守：

| 契約 | 說明 |
|---|---|
| `?preview=1` | 進入預覽模式：自動循環動畫、不需互動、關閉音效 |
| `postMessage ready` | 場景首幀渲染完成後送出 |
| 響應式 | 至少支援 375px 寬；窄螢幕降低畫素比與粒子數 |
| 鍵盤可達 | 可用 Tab 操作的主要互動要有 focus 樣式 |
| `prefers-reduced-motion` | 停止自動動畫，顯示靜態構圖 |

## demo 錯誤處理

| 情境 | 行為 |
|---|---|
| iframe 載入失敗（onError） | 顯示「無法載入展示專案」訊息 + 重試按鈕 |
| demo 內部 JS 錯誤 | iframe 不送 ready → 10 秒後顯示載入逾時提示 |
| 網路中斷 | 瀏覽器原生錯誤頁面（不攔截） |

## demo 效能預算

| 指標 | 預算 | 測量方式 |
|---|---|---|
| LCP | < 3s | Lighthouse / WebPageTest |
| JS bundle（gzip） | < 500KB | Vite build output |
| 首幀渲染 | < 1.5s | postMessage ready 時間戳 |
| 互動延遲（INP） | < 200ms | Chrome UX Report |

## demo 分析追蹤

- Demo 內部**不**嵌入 GA4（避免重複計算 pageview）
- 主站 `/demo/[slug]` 頁面追蹤 demo 的載入、全螢幕、新分頁開啟事件
- 事件名稱：`demo_load`、`demo_fullscreen`、`demo_open_new_tab`
- 參數：`demo_slug`、`load_time_ms`

## SEO

```html
<meta name="robots" content="noindex, nofollow" />
```

理由：demo 頁是互動工具不是內容頁，進搜尋索引會稀釋主站權重，
而且 demo 的文字內容薄，排名沒有意義。**說明頁 `/works/[slug]` 才是要進索引的頁面。**

## Coming Soon 狀態

`demoSlug` 為空（或只有空白）的 embedded 專案在 `/demo/[slug]` 顯示 Coming Soon，
不渲染 iframe（`lib/demo.ts` 的 `demoAction` → `'comingSoon'`，內部用 `isDemoReady`）：

- 版面：全螢幕 `--sumi-900`、置中；mono 標籤 `demo.comingSoon`、serif 標題
  `Projects.title`、說明 `demo.unavailable`、返回說明頁連結
  `demo.viewShowcase` → `/works/[slug]`（`--indigo-300`）
- 不使用朱色（本頁朱色只留給載入環）、無圓角、無陰影
- 仍維持 `noindex, nofollow`
- `/works` 卡片覆蓋標籤與說明頁的「實際體驗」按鈕改顯示 `works.comingSoon`，
  連結仍指向 `/demo/[slug]`
- `demoKind = site`（本站）不看 `demoSlug`，`demoAction` 回傳 `'site'`：
  卡片標籤用 `works.viewSite`、說明頁 CTA 用 `works.visitSite`，連結直接連到 `/`

## 深色模式

body 固定 `background: var(--sumi-900)`、`color-scheme: dark`，
避免瀏覽器把 iframe 外的區域渲染成淺色。

## 路由用語：`/demo/` 與 `/demos/`

兩個路徑只差一個 `s`，性質完全不同，不可混用：

| 路徑 | 是什麼 | 誰產生 |
|---|---|---|
| `/demo/[slug]` | Next.js 包裝頁（本規格的對象） | Next.js 路由 |
| `/demos/[slug]/` | 展示專案的靜態資產目錄 | `build-demos.mjs` 複製 Vite 建置產出 |

- `/demos/[slug]/` 是**建置產物**（`AGENTS.md` 4.5：不要手改）
- 兩者之間沒有轉址關係；本頁內嵌 `/demos/[slug]/` 的 iframe。
  Cloudflare Static Assets 預設 `html_handling: auto-trailing-slash` 對
  folder index 以 `/demos/[slug]/` 回 200（靜態資產命中時不經過 Next.js 的
  `trailingSlash: false`），但對 `/demos/[slug]/index.html` 回 307 重導；
  因此 iframe 來源一律用結尾斜線的目錄 URL
- Payload 的 `projects.demoSlug` 只存 `architecture-studio` 這種**片段**，
  完整的資產路徑由前端組合：`/demos/${demoSlug}/`

## 語系

- 頁面本身是 locale 化的（`/demo/[slug]` 與 `/zh-TW/demo/[slug]`），
  但兩者載入**同一份** demo 產物（demo 不做 i18n）
- 工具列上的標題用 `Projects.title`（隨當前語系）
- 本站 demo（`demoKind = site`）的卡片不經過本頁，直接連到 `/`
- demo 產物用 Vite `base: './'`，路徑相對化，因此不吃 locale 前綴
- 本頁 `noindex`，不影響 SEO 權重分配

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| 工具列標題 | `Projects.title` | 顯示專案名稱 |
| 工具列返回鍵 | `Projects.slug` | fallback 目標 `/works/[slug]` |
| iframe 來源 | `Projects.demoSlug` | 組合為 `/demos/{demoSlug}/` |

- `demoSlug` 與 `slug` 是**兩個不同的欄位**：
  `slug` 是 URL 片段（可多語），`demoSlug` 對應靜態資產目錄名（單一）
- 本頁只讀 `Projects`，不讀 `Posts` 或 `Settings`
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
