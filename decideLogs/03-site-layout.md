# 決策 03：網站布局

**狀態**：已定案
**決策日期**：2026-12-05

---

## 決策內容

### 頁面結構

語系路由規則見 [`07-i18n-routing.md`](./07-i18n-routing.md)：
預設語系 `en` 不帶前綴，`zh-TW` 帶 `/zh-TW` 前綴。
下表的 `zh-TW 路由` 欄是前綴機械式套用的結果（`/` → `/zh-TW`），
由 `scripts/check-page-specs.mjs` 驗證，不靠人工維護。

`[slug]` 表示動態路徑參數（Next.js App Router 的資料夾命名慣例）。

`內容來源` 欄列出該頁從哪些 Payload collection 取資料。
**欄位層級的細節寫在對應規格檔的「內容來源」段落**，不在這張表重複。
collection 的欄位定義見 [`08-content-model.md`](./08-content-model.md)。

<!-- routes:source -->

#### 公開頁面

| 路由 | zh-TW 路由 | 規格檔 | 內容來源 | 對象 | 區塊 |
|---|---|---|---|---|---|
| `/` | `/zh-TW` | `home.md` | `Settings`, `Projects`, `Posts` | 潛在客戶 | Hero / 精選專案 3 / 能力 / 合作流程 / 最新文章 3 / CTA |
| `/works` | `/zh-TW/works` | `works.md` | `Projects` | 潛在客戶 | 產業篩選列 + 影片卡片錯位網格 |
| `/works/[slug]` | `/zh-TW/works/[slug]` | `works.md` | `Projects`, `Media` | 潛在客戶 | 返回 / 標題+副標 / 大視覺 / 這是什麼 / 技術拆解 / 使用體驗 / 成果 / 體驗 CTA / 下一個 / WhatsApp |
| `/demo/[slug]` | `/zh-TW/demo/[slug]` | `demo.md` | `Projects` | 潛在客戶 | 浮動工具列 + 全螢幕 iframe |
| `/blog` | `/zh-TW/blog` | `blog.md` | `Posts`, `Categories`, `Tags`, `Media` | 潛在客戶 + 社群 | 標題 / 分類篩選 / 置頂大卡 / 兩欄列表 |
| `/blog/[slug]` | `/zh-TW/blog/[slug]` | `blog.md` | `Posts`, `Categories`, `Tags`, `Media` | 同上 | meta / 封面 21:9 / 正文 / 目錄 / 標籤 / WhatsApp CTA / AF 簽名 / 相關文章 / 上下篇 |
| `/blog/tag/[slug]` | `/zh-TW/blog/tag/[slug]` | `blog.md` | `Posts`, `Tags`, `Media` | 社群 | 標題 / 文章列表 |
| `/blog/category/[slug]` | `/zh-TW/blog/category/[slug]` | `blog.md` | `Posts`, `Categories`, `Media` | 社群 | 標題 / 文章列表 |
| `/inspiration` | `/zh-TW/inspiration` | `inspiration.md` | `Inspirations`, `Tags`, `Media` | 開發者 | 標題 / 技術棧篩選 / 展牆網格（單例預覽） |
| `/inspiration/[slug]` | `/zh-TW/inspiration/[slug]` | `inspiration.md` | `Inspirations`, `Tags`, `Media` | 開發者 | meta / 封面 21:9 / 目錄 / 正文（含成果舞台與程式碼區塊）/ 標籤 / WhatsApp CTA / 相關 / 上下篇 |
| `/about` | `/zh-TW/about` | `about.md` | `Settings` | 潛在客戶 | 自我介紹 / 技能定義列表 / 合作方式 |
| `/contact` | `/zh-TW/contact` | `contact.md` | `Settings` | 潛在客戶 | 大標語 / WhatsApp CTA / email / 語系切換 |
| `/terms` | `/zh-TW/terms` | `terms.md` | `Settings` | 訪客 | 標題 / 最後更新日 / 條款各節 / 聯絡方式 |
| `/privacy` | `/zh-TW/privacy` | `privacy.md` | `Settings` | 訪客 | 標題 / 最後更新日 / 政策各節 / 聯絡方式 |
| `/not-found` | `/zh-TW/not-found` | `not-found.md` | — | 訪客 | 直排標籤 / 標題 / 返回連結 |
| `/error` | `/zh-TW/error` | `not-found.md` | — | 訪客 | 同上 |

#### 系統路由

| 路由 | zh-TW 路由 | 規格檔 | 內容來源 | 說明 |
|---|---|---|---|---|
| `/admin`、`/admin/*` | — | `admin.md` | `Posts`, `Projects`, `Media`, `Settings` | Payload CMS 後台，Cloudflare Access 外層 + Payload users 內層 |
| `/api/*` | — | — | — | Payload REST API（僅 REST，Workers 上不用 GraphQL） |
| `/demos/[slug]/` | — | `demo.md` | — | 展示專案靜態產物（Vite `base: './'`），**非** Next.js 頁面 |
| `/sitemap.xml` | — | — | — | 動態產生，含雙語 URL 與 hreflang |
| `/robots.txt` | — | — | — | 阻擋 `/admin`、`/api`、`/demos`；`/demo/[slug]` 放行並由頁面 noindex；未設網域時全站阻擋 |
| `/feed.xml` | — | — | `Posts` | RSS 2.0，`?locale=zh-TW` 取中文版；未設網域時 404 |
| `/og/[slug]` | — | — | — | OG 圖片（R2 產生，1200×630） |

導覽列：`作品 / 部落格 / 關於 / 聯絡`，右側常駐 WhatsApp 行動裝置浮動按鈕。

### 路由用語表：`/demo/` 與 `/demos/`

兩個路徑只差一個 `s`，但性質完全不同，文件與程式碼都不可混用：

| 路徑 | 是什麼 | 誰產生 | 誰消費 | 有介面規格嗎 |
|---|---|---|---|---|
| `/demo/[slug]` | Next.js 包裝頁 | Next.js 路由 | 訪客 | ✅ `design-system/pages/demo.md` |
| `/demos/[slug]/` | 展示專案的靜態資產目錄 | `build-demos.mjs` 複製 Vite 產出 | `/demo/[slug]` 的 iframe | ✅ 同上（資產路徑段） |

- `/demo/[slug]` 是**頁面**：有版面規格、有 `noindex`、有浮動工具列
- `/demos/[slug]/` 是**檔案**：是建置產物（`AGENTS.md` 4.5：不要手改）
- 兩者之間**沒有轉址關係**。`/demo/[slug]` 內嵌 `/demos/[slug]/` 的 iframe
- Payload 的 `projects.demoSlug` 只存 `architecture-studio` 這種**片段**，
  不含 `/demos/` 前綴，也不含斜線

### 頁面 × 內容來源 對照表

上面路由表的「內容來源」欄是 **collection 層級**的對照。
**區塊層級**的對應（哪個畫面區塊吃哪個 collection 的哪個欄位）
寫在每份頁面規格檔的「內容來源」段落，不在本檔重複一份。

| 規格檔 | 涵蓋路由 | 區塊層級對照在哪裡 |
|---|---|---|
| `design-system/pages/home.md` | `/` | `home.md` → 「內容來源」段 |
| `design-system/pages/works.md` | `/works`、`/works/[slug]` | `works.md` → 「內容來源」段 |
| `design-system/pages/blog.md` | `/blog`、`/blog/[slug]` | `blog.md` → 「內容來源」段 |
| `design-system/pages/demo.md` | `/demo/[slug]`、`/demos/[slug]/` | `demo.md` → 「內容來源」段 |
| `design-system/pages/about.md` | `/about` | `about.md` → 「內容來源」段 |
| `design-system/pages/contact.md` | `/contact` | `contact.md` → 「內容來源」段 |
| `design-system/pages/terms.md` | `/terms` | `terms.md` → 「內容來源」段 |
| `design-system/pages/privacy.md` | `/privacy` | `privacy.md` → 「內容來源」段 |
| `design-system/pages/not-found.md` | `/not-found`、`/error` | `not-found.md` → 「內容來源」段 |
| `design-system/pages/admin.md` | `/admin`、`/admin/*` | `admin.md` → 「內容來源」段 |

> 這張對照表與各規格檔的關係由 `scripts/check-page-specs.mjs` 驗證：
> 路由表列出的每一條頁面路由都要有規格檔，
> 每份規格檔都要在路由表找到對應路由，
> 規格檔的「內容來源」引用的 collection 名稱都要在 `decideLogs/08` 存在。

頁面規格總表另有一份在 [`design-system/pages/README.md`](../design-system/pages/README.md)，
那裡是實作者查表時的入口。

### 展示專案的呈現方式（使用者指定）

**影片卡片 + 底下設計構想 + 點進展示頁實際體驗**：

```
┌────────────────────────────────────────────────────┐
│  展示專案                                    [全部▾] │
│  [全部] [作品集] [建築] [咖啡] [SaaS] [保養品]        │
│                                                    │
│  ┌──────────────┐   ┌──────────────┐                │
│  │              │   │              │                │
│  │  hero 影片   │   │  hero 影片    │   ← hover：   │
│  │ 16:10        │   │              │     播放 +     │
│  │ (hover 隨滑鼠 │   │              │     隨滑鼠 scrub│
│  │  位置 scrub) │   │              │     + 微傾斜   │
│  ├──────────────┤   ├──────────────┤                │
│  │ 建築事務所    │   │ 咖啡烘焙      │  ← 產業標籤   │
│  │ 設計構想 2–3 行│   │ 設計構想 2–3 行│  ← 說明文字   │
│  │ GSAP · three │   │ GSAP · three │  ← 技術標籤    │
│  │ [體驗 →]      │   │ [體驗 →]      │                │
│  └──────────────┘   └──────────────┘                │
└────────────────────────────────────────────────────┘
```

### 首頁版面

```
┌──────────────────────────────────────────────────────────┐
│  AURA ▸        作品  部落格  關於  聯絡      [ WhatsApp ] │
├──────────────────────────────────────────────────────────┤
│              ██ three.js 場景（全螢幕 canvas）██         │
│         前端動效開發  ←  GSAP 逐字進場 + 磁吸游標      │
│         GSAP × three.js 互動網站                        │
│         [ 看展示專案 ]  [ WhatsApp 聊聊 ]               │
├──────────────────────────────────────────────────────────┤
│  展示專案  精選 3 個                        [看全部 →]   │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐              │
│  │  縮圖      │ │  縮圖      │ │  縮圖      │              │
│  ├───────────┤ ├───────────┤ ├───────────┤              │
│  │ 標題/說明/標籤 │ │ ...      │ │ ...      │              │
│  └───────────┘ └───────────┘ └───────────┘              │
├──────────────────────────────────────────────────────────┤
│  能力   GSAP ScrollTrigger │ three.js WebGL │ React ... │
├──────────────────────────────────────────────────────────┤
│  合作流程  需求 → 報價 → 製作 → 交付維護   （時間軸動畫）  │
├──────────────────────────────────────────────────────────┤
│  最新文章   ┌────┐ ┌────┐ ┌────┐                       │
├──────────────────────────────────────────────────────────┤
│  有專案想聊？   [ WhatsApp 立即聊聊 ]   email@example.com │
└──────────────────────────────────────────────────────────┘
```

### 展示專案說明頁 `/works/[slug]`

```
┌────────────────────────────────────────────────────┐
│  ← 返回作品列表                                    │
│  建築事務所                          [GSAP][three]│
│  一句話副標                                        │
│  ┌──────────────────────────────────────────────┐  │
│  │         大視覺（可捲動變化的影片/GIF）          │  │
│  └──────────────────────────────────────────────┘  │
│  ────────────────────────────────────────────────  │
│  這是什麼                    │  技術拆解            │
│  用一句話說明這個 demo       │  • GSAP ScrollTrigger│
│  解決什麼問題                │  • three.js Points  │
│  ────────────────────────    │  • 自訂 Shader      │
│  使用體驗                    │  • 效能最佳化        │
│  滑鼠移動 → 粒子重新分布      │                     │
│  滾動 → 幾何體切換材質        │  成果 / 數據        │
│  ────────────────────────────────────────────────  │
│  ┌────────────────────────────────────────────┐    │
│  │  ▶  實際體驗這個展示專案                    │    │
│  │     完整互動版本，直接在瀏覽器裡操作          │    │
│  └────────────────────────────────────────────┘    │
│  換一個看看 → [下一個展示專案]                      │
│  [ WhatsApp 聊聊類似需求 ]                          │
└────────────────────────────────────────────────────┘
```

### 全螢幕體驗頁 `/demo/[slug]`

```
┌────────────────────────────────────────────────────┐
│ ← 返回   建築事務所            [⛶ 全螢幕][↗ 新分頁]│
├────────────────────────────────────────────────────┤
│              iframe 佔滿整個 viewport               │
│              （demo 內部無邊框）                    │
└────────────────────────────────────────────────────┘
```

- demo 以 `postMessage` 回報「準備完成」，父層再淡入，避免白屏閃爍
- `⛶` 使用 Fullscreen API 讓 demo 真正佔滿螢幕
- 此頁加 `noindex`，避免稀釋主站 SEO 權重

### 部落格版面

- `/blog`：第一篇為大卡片置頂，其餘兩欄；分類與標籤篩選
- `/blog/[slug]`：分類 / 日期 / 閱讀時間 → 封面 → 正文（程式碼高亮、
  標題錨點）→ 標籤 → WhatsApp CTA → 上一篇 / 下一篇

### 後台版面

Payload CMS 提供的 `/admin`：

```
┌─────────────────────────────────────────────────────────┐
│  文章 / 展示專案 / 媒體 / 設定 / 使用者                  │
├────────────────────────┬────────────────────────────────┤
│  文章列表               │  編輯文章                       │
│  ├ 全部 / 草稿 / 已發佈 │  標題 / 摘要 / 封面 / 分類      │
│  ├ + 新增文章            │  Lexical 富文字編輯器           │
│  │                      │  [儲存草稿] [發佈]              │
└────────────────────────┴────────────────────────────────┘
```

---

## 理由

### 為什麼展示專案是「可互動的網頁」而不是影片

使用者目前沒有真實作品集，因此策略是製作數個展示專案讓客戶直接玩。客戶點進去
自己操作滑鼠與滾輪，比任何錄影都有說服力，而且直接展示 GSAP + three.js 的能力。
每個 demo 是獨立可運作的網頁，正是接案時展示「我做得出來」的最好證據。

### 為什麼每個展示專案要技術面互補

網格排起來需要視覺差異，同時每個 demo 展示不同能力：

| 展示專案 | 展示的能力 | 難度 | 第一階段 |
|---|---|---|---|
| `architecture-studio` | 藍圖線稿繪製、水平專案牆、平面圖 hover 揭露 | 中高 | ✅ |
| `coffee-roastery` | 烘焙曲線與豆色演變、風味輪 hover、沖煮 sticky 時間軸 | 中 | ✅ |
| `saas-product` | 落地頁變形為儀表板、圖表繪製、方案切換 | 中 | ✅ |
| `skincare-brand` | 遮罩揭露、原料影像序列、產品卡 tilt | 中 | ✅ |
| `aura-flowing`（本站） | Hero 墨暈場景、錯位網格、磁吸標籤 | — | ✅ |
| 3D 文字排版 | 文字轉幾何、視差分解 | 中 | ❌ 第二階段 |
| 效能展示頁 | 同一場景最佳化前後的對照 | 中 | ❌ 第二階段 |

**第一階段定為 5 個**：本站（`aura-flowing`）加上四個產業 demo
（`architecture-studio`、`coffee-roastery`、`saas-product`、`skincare-brand`）。
四個產業 demo 各自是獨立品牌宇宙，不套用本站設計系統；本站 demo 受
`MASTER.md` 約束。與 `decideLogs/02-tech-stack.md` 的目錄結構一致。
**重點是每個都要能獨立 stand alone 玩。**
（本決定取代先前的「4 個技術型 demo」，見 `design-system/DECISIONS.md` UX-024。）

### 為什麼改為產業敘事

技術型 demo 只證明「會動」，不證明能替某個產業做出像樣的網站。
客戶評估的是「你能不能做出我這個產業的網站」，所以五個 demo 分別代表
五種客戶型態：作品集（本站）、建築事務所、咖啡烘焙、SaaS、保養品。
同一個網格裡看到五種完全不同的品牌樣貌，才知道同一套技術能適應不同產業。

### 為什麼縮圖用 hover 影片 scrub（已取代 iframe 預覽）

純縮圖無法展示動感。卡片 hero 區放一段預錄影片，滑鼠移入時播放，
並隨滑鼠水平位置 scrub（`video.currentTime`），等於讓訪客用滑鼠「操縱」網站。
影片由 Playwright 錄製，比 iframe `?preview=1` 預覽更容易維護，
手機也能播放（手機改為點擊播放、再點擊進入）。
詳見 `design-system/DECISIONS.md` UX-025。

### 為什麼作品說明頁與體驗頁分開

- 說明頁負責說服（問題 → 做法 → 技術 → 成果），這是轉換率最高的結構
- 體驗頁負責讓人玩，客戶進去時不該看到網站 chrome，專注在 demo 本身
- 分開也讓說明頁可以正常進 SEO，體驗頁 `noindex`

### 為什麼版面本身就是作品集

首頁各區塊用不同的動畫語彙展示能力：Hero 的 three.js 場景、Grid 的
ScrollTrigger 交錯進場、卡片的 3D tilt、能力標籤的磁吸游標、流程的時間軸動畫。
客戶還沒看任何作品就已經體驗過你的動畫水準。

| 區塊 | 動畫技術 |
|---|---|
| Hero 標題 | GSAP SplitText 逐字 + 遮罩上移 |
| Hero 場景 | three.js 粒子 / 幾何，跟隨滑鼠 |
| 展示專案網格 | ScrollTrigger `batch` 交錯淡入位移 |
| 卡片 hover | 3D tilt（純 CSS transform，零 JS 成本） |
| 能力標籤 | 磁吸游標 + 彈性跟隨 |
| 合作流程 | ScrollTrigger 繪製 SVG 線條動畫 |
| 頁面轉場 | View Transitions API + GSAP 串接 |

---

## 聯絡方式（使用者指定）

- **不串金流**，前台只放 WhatsApp + email，無表單、無註冊
- **Wise 付款要求連結**：使用者手打進聊天視窗，前台完全不放付款資訊
  （避免訪客看到、也避免被爬蟲）。
  ❌ **不放進 Payload 的 `settings`** — `settings` 是公開讀取的 global，
  放進去等於公開。詳見 [`08-content-model.md`](./08-content-model.md)
  的「明確排除的欄位」段落。
- **後台只有使用者本人可登入**：Payload 的 users collection（單一帳號）
  + Cloudflare Access 保護 `/admin/*` 路徑

### WhatsApp 連結設計

使用 `wa.me` 格式，**每個頁面帶不同的預填訊息**，這是接案轉換率的關鍵：

| 位置 | 預填訊息 |
|---|---|
| 首頁 CTA | `你好，我看到你的 GSAP + three.js 作品集，想詢問前端動效合作` |
| 作品頁 CTA | `你好，我對「粒子 morph 變形」這個展示專案有興趣，想問類似的需求` |
| 文章文末 | `你好，我讀到你的〈用 ScrollTrigger 做效能友善動畫〉想討論類似實作` |
| 聯絡頁 | `你好，我想詢問前端動效合作` |

號碼格式：台灣國碼 `886` + 號碼，去除 `+`、`-`、空白。

---

## 渲染與 SEO 策略

| 區塊 | 策略 | 理由 |
|---|---|---|
| 首頁 / 作品 / 關於 / 聯絡 | 純 SSG（en 與 zh-TW 各一份） | 內容變動少，建置時產出 |
| 部落格列表 / 文章頁 | 動態渲染 + CDN 快取 | 後台一按「發佈」立即生效，不用等重新部署 |
| 展示專案體驗頁 | 動態 + `noindex` | 不進搜尋索引 |
| 404 / error | 動態 | 依當次請求的語系輸出 |

- `Cache-Control: s-maxage=300, stale-while-revalidate` → 發佈後最多 5 分鐘更新，
  且流量大時由 CDN 擋掉
- 若要做到「發佈瞬間更新」則需上 ISR（R2 incremental cache + DO queue +
  D1 tag cache + Cache Purge token），複雜度明顯上升，先用動態 + 快取
- `app/sitemap.ts` 自動產生 sitemap，同時列出 en 與 zh-TW 的 URL，
  每個 URL 以 `xhtml:link rel="alternate"` 指向另一語系
- 雙語路由的完整規則（hreflang、canonical、`/en/*` 轉址）見
  [`07-i18n-routing.md`](./07-i18n-routing.md)
- 文章發佈時產生 OG 圖片存入 R2
- 技術棧篩選用 URL query（`?tag=gsap`），可分享、可 SEO

---

## 後台認證設計

| 層 | 做法 |
|---|---|
| 外層 | Cloudflare Access（Zero Trust）保護 `/admin/*`，只放行使用者自己的 email |
| 應用層 | Payload users collection，Route Handler 檢查 httpOnly + SameSite=Lax 簽章 session cookie |
| 前台 | 無任何公開登入、無註冊、無表單 endpoint |

「後台只有我可以登入」在這套架構下是雙層防護：即使 Access 設定被改壞，
API 端也不會因有人猜到 `/admin` 路徑就能寫入資料。

---

## 待確認的小項目

1. **展示專案數量**：✅ 已定案 — 第一階段 **5 個**
   （本站 + `architecture-studio`、`coffee-roastery`、`saas-product`、`skincare-brand`）。
   見上表與 `design-system/DECISIONS.md` UX-024。
2. **hover 互動**：✅ 已定案 — 卡片影片隨滑鼠 scrub，見 UX-025。
   規格在 `design-system/pages/works.md`。
3. **深色 / 淺色基調**：✅ 已定案 — 暗色為主（three.js 作品集在深色底效果好），
   部落格閱讀用淺色（列表頁 `--paper`、文章頁 `--washi`）。
   見 [`04-visual-design.md`](./04-visual-design.md) 與
   [`design-system/DECISIONS.md`](../design-system/DECISIONS.md) UX-002 / UX-006。

---

## 取捨

- **放棄作品集影片錄影**：換成真實可互動的 demo，成本是每個 demo 都要獨立開發
  與維護，但說服力與 SEO 價值都更高。
- **放棄 hover 動態預覽**（若使用者選擇不做）：換來行動裝置與低頻寬環境的
  穩定性，視覺衝擊減弱。
- **放棄前台表單**：符合使用者「客戶只透過通訊軟體與 email 聯繫」的需求，
  代價是少一條潛客轉換路徑，也少一項垃圾訊息來源。
