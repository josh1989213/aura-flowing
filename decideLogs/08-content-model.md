# 決策 08：Payload 內容模型

**狀態**：已定案
**決策日期**：2026-12-07

---

## 決策內容

### Collection 一覽

| Collection | 類型 | 用途 | 公開讀取 |
|---|---|---|---|
| `posts` | collection | 部落格文章 | ✅ 已發佈 |
| `inspirations` | collection | 靈感庫：可執行的技術筆記 | ✅ 已發佈 |
| `projects` | collection | 展示專案 | ✅ 已發佈 |
| `media` | collection | 媒體檔案（封面、縮圖、OG 圖） | ✅ |
| `categories` | collection | 文章分類 | ✅ |
| `tags` | collection | 文章標籤 + 技術棧標籤（共用） | ✅ |
| `settings` | global | 站點全域設定 | ✅ |
| `users` | collection | 後台登入帳號 | ❌ 僅後台 |

> `posts` / `projects` / `media` 為 Payload 慣例的複數小寫 slug；
> 對應到介面層文件時以 `Posts` / `Projects` / `Media` 稱呼，兩者指同一個 collection。
> 這個對應由 `scripts/check-page-specs.mjs` 驗證（大小寫不敏感比對）。

### 共用欄位規則

| 規則 | 內容 |
|---|---|
| 草稿狀態 | 一律用 Payload 原生 `drafts: true`，不自訂 `status` 欄位。Payload 會自動加 `_status`（`draft` / `published`） |
| 多語欄位 | 一律用 Payload 原生 `localized: true`（預設方案，見待確認事項） |
| 唯一 slug | `posts.slug`、`categories.slug`、`tags.slug` 設為 `unique: true` |
| 關聯 | 用 Payload `relationship` 型別指向 `categories` / `tags` / `media`，不用文字陣列 |
| 排序 | 列表頁的排序用 `order`（數字欄位）或 `publishedAt`（日期欄位），不用 Payload 的文件順序 |
| 刪除 | 所有 collection `onDelete: 'restrict'`，避免刪到被引用的文件 |
| REST only | 只用 REST API 與 Local API，**不依賴 GraphQL**（Workers 上不保證可用） |

### `posts` — 部落格文章

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `title` | text | ✅ | ✅ | 文章標題。列表頁與文章頁的主標題 |
| `slug` | text（unique） | ✅ | ✅ | URL 片段。中文 slug 可手動輸入，預設產生器只用 ASCII |
| `excerpt` | textarea | ✅ | ✅ | 摘要。列表頁用，`-webkit-line-clamp: 2` |
| `cover` | upload → `media` | ❌ | ✅ | 封面圖。列表頁 16:10，文章頁 21:9（同一張圖用不同 aspect-ratio 裁切） |
| `content` | richText（Lexical） | ✅ | ✅ | 正文 |
| `category` | relationship → `categories` | ❌ | ✅ | 文章分類，單選 |
| `tags` | relationship → `tags` | ❌ | ❌ | 文章標籤，多選 |
| `publishedAt` | date | ❌ | ✅ | 發佈時間。列表與文章頁顯示 |
| `sourceProject` | relationship → `projects` | ❌ | ❌ | 選填：文章所屬／分析的可玩作品。文章頁 callout 依此組 `/works/<slug>` 與 `/demo/<slug>`；JSON-LD 補 `about` |
| `sourcePath` | text | ❌ | ❌ | 選填、**內部溯源欄位**：效果實作的單一真實來源檔案路徑（如 `apps/web/components/hero/InkScene.tsx`），非翻譯欄位。與 `sourceProject` 至少填一項；**絕不在前台 UI／正文／JSON-LD／metadata 揭露** |
| `readingTime` | **computed（不儲存）** | ❌ | ❌ | 由 `content` 字數推導的閱讀分鐘數。不存資料，避免內容改了但時間沒更新 |

> `readingTime` 不是資料庫欄位，是讀取時推導的衍生值。
> 頁面渲染時從 `content` 取出純文字長度換算（中英文字元加權不同）。
> 若實作階段覺得推導太脆弱，改為數字欄位並接受內容與時間漂移的風險
> （見 `specs/001-site-inventory/spec.md` 待確認事項）。

### `inspirations` — 靈感庫

> 與 `posts` 同構（多語 title / slug / excerpt / content、草稿、封面），
> 差別在正文是「成果 + 解說」，且技術棧用 `stack` 而非 `tags`。

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `title` | text | ✅ | ✅ | 筆記標題。AEO：寫成明確的問題或任務 |
| `slug` | text（unique） | ✅ | ✅ | URL 片段。中文 slug 可手動輸入 |
| `excerpt` | textarea | ✅ | ✅ | 摘要。展牆卡片與 meta description |
| `cover` | upload → `media` | ❌ | ✅ | 封面。展牆 16:10、文章頁 21:9 |
| `ogImage` | upload → `media` | ❌ | ❌ | 社群分享圖（1200×630）。未填時退回 `cover` |
| `content` | richText（Lexical） | ✅ | ✅ | 正文。含 `demoStage` 與 `codeSample` 兩個自訂 block |
| `stack` | relationship → `tags` | ❌ | ❌ | 技術棧標籤，多選。沿用 `tags`，不另建 taxonomy |
| `publishedAt` | date | ❌ | ✅ | 發佈時間。展牆排序與上下篇依據 |
| `related` | relationship → `inspirations` | ❌ | ❌ | 選填：手動指定相關筆記；未填時自動取同技術棧 |
| `sourceProject` | relationship → `projects` | ❌ | ❌ | 選填：舞台效果所屬／濃縮自的可玩作品。文章頁 callout 依此組 `/works/<slug>` 與 `/demo/<slug>`；JSON-LD 補 `about` |
| `sourcePath` | text | ❌ | ❌ | 選填、**內部溯源欄位**：效果實作的單一真實來源檔案路徑（如 `apps/web/lib/motion/daylight-cluster.ts`），非翻譯欄位。與 `sourceProject` 至少填一項；**絕不在前台 UI／正文／JSON-LD／metadata 揭露** |

**自訂 block（嵌在 `content` 內）**

| Block | 欄位 | 說明 |
|---|---|---|
| `demoStage` | `mode`（radio `inline` / `iframe`）、`inlineKey`（select）、`demoPath`（text）、`caption`（textarea，多語）、`code`（code） | 成果舞台。`inlineKey` 必須對應 `registry.ts` 的 key；`demoPath` 必須以 `/inspiration-demos/` 開頭，前台會再驗一次 |
| `codeSample` | `language`（select）、`filename`（text）、`code`（code，必填） | 程式碼區塊。等寬字、橫向捲動不換行 |

> `demoPath` 來自 CMS，前台視為不可信輸入：只接受同源、以
> `/inspiration-demos/` 開頭、不含 `..` 或反斜線的路徑，其餘顯示 unavailable。
> iframe 以 `sandbox="allow-scripts"`（不含 `allow-same-origin`）載入。

### `projects` — 展示專案

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `title` | text | ✅ | ✅ | 專案名稱 |
| `slug` | text | ✅ | ✅ | URL 片段。`/works/[slug]` 與 `/zh-TW/works/[slug]` 各自一份 |
| `summary` | textarea | ✅ | ✅ | 一句話說明。卡片說明框用 |
| `designConcept` | textarea | ✅ | ✅ | 設計構想（含美術方向）。卡片下方預設 2 行，按「展開」看全文；說明頁不顯示 |
| `industry` | select | ❌ | ✅ | `portfolio` / `architecture` / `coffee` / `saas` / `skincare`。卡片標籤與 `/works` 篩選依據 |
| `description` | blocks | ✅ | ✅ | 「這是什麼 / 解決什麼問題」。說明頁左欄 |
| `thumbnail` | upload → `media` | ❌ | ✅ | 網格縮圖，16:10 |
| `cardVideo` | upload → `media` | ❌ | ❌ | 卡片 hero 影片（WebM/AV1，H.264 fallback）。8–12 秒、< 2 MiB |
| `cardPoster` | upload → `media` | ❌ | ✅ | 影片 poster；無影片或 reduced-motion 時顯示 |
| `heroMedia` | upload → `media` | ❌ | ✅ | 說明頁大視覺，16:9。可為影片或靜態圖 |
| `techTags` | relationship → `tags` | ❌ | ✅ | 技術棧標籤。卡片顯示用，**不再是 `/works` 的主篩選** |
| `interactionNotes` | array `{action, result}` | ✅ | ✅ | 「使用體驗」區塊的互動指示，也是卡片展開後的「動態解說」。例：`滑鼠移動` / `粒子重新分布` |
| `techBreakdown` | array of text | ❌ | ❌ | 技術拆解清單。說明頁右欄 |
| `results` | blocks | ❌ | ❌ | 成果 / 數據。說明頁右欄下半 |
| `demoSlug` | text | ❌ | ❌ | 對應靜態資產路徑 `/demos/{demoSlug}/`。**不含 `/demos/` 前綴**。`demoKind = site` 時留空 |
| `demoKind` | select | ❌ | ✅ | `embedded`（進 `/demo/[slug]`）或 `site`（直接連到本站 `/`）。預設 `embedded` |
| `featured` | checkbox | ❌ | ✅ | 是否為首頁精選。首頁取 `featured = true` 者 |
| `order` | number | ❌ | ❌ | 手動排序。`/works` 網格的順序依此欄 |

> `featured`、`order`、`industry`、`demoKind` 不做雙語：它們是開關與分類，不是文案。
> `demoKind = site` 只有本站一個專案使用，卡片點擊直接導向 `/`。

### `media` — 媒體

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `alt` | text | ❌ | ✅ | 無障礙替代文字。**缺 alt 不允許上傳**（`beforeValidate` hook 檢查） |
| `caption` | text | ❌ | ❌ | 圖說 |

> 媒體檔案本身（圖片本體、尺寸、格式）由 Payload 的 upload 欄位管理，
> 存於 R2。`alt` 是唯一的自訂欄位。
>
> **允許的 mime type**：圖片（`image/*`）與卡片影片（`video/webm`、`video/mp4`）。
> 卡片影片目標 < 2 MiB、8–12 秒，過大或過長的檔案在 admin 以欄位說明提示，
> 不硬擋（避免 ffmpeg 轉檔參數沒調好時整個上傳流程卡死）。

### `categories` — 文章分類

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `title` | text | ✅ | ✅ | 分類名稱 |
| `slug` | text（unique） | ❌ | ✅ | URL 片段 |

### `tags` — 標籤（文章 + 技術棧共用）

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `title` | text | ❌ | ✅ | 標籤名稱。技術棧標籤如 `GSAP`、`three.js`、`WebGL` |
| `slug` | text（unique） | ❌ | ✅ | URL 片段。`/works?tag=gsap` 的查詢值 |
| `parent` | relationship → `tags` | ❌ | ❌ | 選填：上層標籤。只有上層標籤出現在篩選 chips，選上層會連同子孫一起篩選 |

> `tags` 同時服務兩個用途：文章的內容標籤，以及展示專案的技術棧標籤。
> 共用一個 collection 讓「文章提到 GSAP」與「這個專案用 GSAP」
> 在後台可以用同一組標籤管理。
> 技術棧標籤與文章標籤混在同一個列表是可接受的（本專案只有六種技術棧）。
> 若未來文章標籤數量暴增，再拆成兩個 collection。
>
> **兩層樹**：`ScrollTrigger`、`motion` 是 `GSAP` 的子項，`shaders` 是
> `three.js` 的子項。字典的單一真實來源是 repo 的 `content/tags.md`
> （一行 `slug | title | parent`），由 `sync-core.ts` 的 `syncTags()` 寫入 D1。
> 篩選邏輯在 `lib/tag-tree.ts`：`topLevelTags` 給 chips，`descendantIds`
> 讓選上層時也能命中子項。
>
> **靈感庫內容**也是 repo-first：`content/inspirations/<slug>.md`，正文可用
> 自訂 fenced block ```` ```demo ````（轉成 `demoStage` block）與
> ```` ```ts filename=... ````（轉成 `codeSample` block），由
> `lib/lexical-from-markdown.ts` 解析、`components/blog/RichText.tsx` 渲染。

### `settings` — 全域設定（global）

| 欄位 | 型別 | 多語 | 必填 | 說明 |
|---|---|---|---|---|
| `siteName` | text | ✅ | ✅ | 站名。AURA FLOWING |
| `tagline` | text | ✅ | ✅ | 標語。Hero 副標 |
| `aboutIntro` | richText（Lexical） | ✅ | ✅ | About 頁的自我介紹 |
| `skills` | array `{name, note, level}` | ✅ | ✅ | 技能定義列表。`level` 為 0–100 的數字，對應技能指示線的填充比例 |
| `processSteps` | array `{title, note}` | ✅ | ✅ | 合作流程 6 步。`title` 為步驟名、`note` 為說明 |
| `email` | text | ❌ | ✅ | 聯絡 email |
| `whatsappNumber` | text | ❌ | ✅ | WhatsApp 號碼，E.164 格式（`886` 開頭，不含 `+`、`-`、空白） |
| `socialLinks` | array `{label, url}` | ❌ | ❌ | 頁尾社交連結 |
| `seoDefaults` | group | ✅ | ❌ | 預設 SEO 值：`title`、`description`、`ogImage` |

> `whatsappNumber` **只存號碼，不存完整連結**。
> `wa.me` 連結與預填訊息在渲染時依頁面組成，避免把 URL 編碼規則塞進資料庫。

### `users` — 後台帳號

| 欄位 | 型別 | 必填 | 說明 |
|---|---|---|---|
| `email` | text（Payload auth） | ✅ | 登入帳號 |
| `password` | text（Payload auth） | ✅ | 密碼（Payload 以 bcrypt 雜湊儲存） |

> **只有一個帳號。** 不開放註冊、不設角色系統。
> Payload auth 預設就開啟 email/password 驗證，不需要額外設定。

---

## 明確排除的欄位

### 付款資訊不在 Settings

**Wise 付款連結不放在 `settings` collection 的任何欄位。**

這是 `AGENTS.md` 4.4 的紅線：前台不出現任何付款資訊。
`settings` 是**公開讀取**的 global（前台每個頁面都可能抓），
把付款連結放進去等於把它公開。

若未來確實需要在後台留存付款連結，唯一允許的形式是：
一個 `admin` access 的獨立 collection，前台頁面與 REST 的公開讀取都拿不到它。
本次不建立這個 collection（沒有需求）。

### 沒有 categories 與 tags 的關聯

分類（單選）與標籤（多選）是兩個不同概念，不做成同一個 collection。

### 沒有 author 欄位

只有一個管理員，文章不區分作者。`users` 與 `posts` 之間不需要關聯。

---

## 理由

### 為什麼用 Payload 原生 `localized: true`

三個理由：

1. **官方支援**，REST 回應結構標準，Local API 與 REST 行為一致
2. **Lexical 與 upload 欄位都能用**，不需要自己寫多語包裝
3. **少一層抽象**：自訂 `locale` select 欄位要自己處理 slug 的唯一性、
   關聯查詢的 locale 條件、REST 查詢的介面

代價是每個語系一列，資料列數變多、slug 的 unique 行為需要實測確認。

### 為什麼 `readingTime` 不儲存

因為內容改了但閱讀時間沒更新，是最容易被訪客發現的資料漂移。
由 `content` 推導的代價是每次渲染都要算一次字數，
對一篇幾千字的文章而言這是微秒級的計算，可接受。

### 為什麼 `tags` 同時服務文章與專案

少一個 collection、少一組後台選單、而且讓「文章提到的技術」
與「專案用到的技術」共享同一份字典。代價是文章與專案兩種語境
的標籤混在同一個下拉選單裡。本專案的標籤量很小，可以接受。

### 為什麼 `settings` 是 global 而非 collection

站點只有一份全域設定（站名、email、WhatsApp 號碼），
沒有「多站」或「歷史版本」的需求。global 讓 Payload 直接提供
單例的讀取，不必在前端處理「取第一筆」或「取已發佈那筆」。

### 為什麼不用 Payload 的 `auth` 之外的角色權限

只有一個管理員，角色權限是多餘的抽象。
雙層防護（Cloudflare Access + Payload auth）已在 `decideLogs/03` 定案。

---

## 已確認的技術事實

### D1 對內容模型的影響

- **SQLite adapter 預設關閉 transactions**（`transactionOptions: false`）。
  影響：多步驟寫入非原子。`posts` 發佈時若有 hook 寫入 `media` 或
  `settings`，兩步之間失敗會留下半套狀態。
  → **寫入設計成單步驟**，或明確接受非原子並在實作時記錄。
- **D1 單執行緒**：一次只有一個寫入交易。批次匯入或同時發文會排隊。
  → 內容規模小，不影響日常操作。
- **D1 唯一缺少的欄位型別是 Point**（Payload 官方註明 SQLite 尚未支援）。
  → 本內容模型不使用任何 Point 欄位。
- **GraphQL 在 Workers 上不保證可用** → 只用 REST 與 Local API。

### R2 與媒體

- `media` collection 使用 Payload storage adapter 綁定 R2，
  **不需要 API token**
- Media collection 必須加 `skipSafeFetch: true`，
  否則上傳會被 Workers 的 SSRF 保護擋下
- OG 圖片（1200×630）由 R2 產生並存於 `media`，
  `/og/{slug}` 由 Worker 讀 R2 送出（產生方式見待確認事項）

### Localized slug 的 unique 行為（待實測）

`localized: true` 的欄位設為 `unique: true` 時，
同一個 slug 值在不同語系是否允許重複，需要實測確認。
若實測結果為「跨語系也唯一」，則中文 slug 必須全站唯一，
寫作時要注意避免與英文 slug 撞值。

---

## 取捨

- **放棄自訂 `locale` select 欄位**：少一層抽象、可預測性較高，
  代價是資料列數變多，且 unique 行為需要實測
- **放棄儲存 `readingTime`**：避免內容與時間漂移，
  代價是無法手動微調閱讀時間
- **放棄 `settings` 存放付款資訊**：紅線要求，沒有替代方案
- **放棄拆分 `tags` 為文章標籤與技術標籤兩個 collection**：
  減少維護面，代价是標籤列表語境混雜

---

## 待確認的小項目

1. **Payload 多語欄位實作**：原生 `localized: true` vs 自訂 `locale` select。
   P1 初始化時對照 Payload 3.x 官方文件實測後定案，本決策以原生為預設。
2. **`readingTime` 來源**：建議由 `content` 字數計算（不儲存）。
   若要手動可控則改為數字欄位。
3. **OG 圖片產生方式**：文章發佈時預先產生寫入 R2（快，需發佈鉤子）
   vs 請求時即時繪製（簡單，但每次請求要運算，D1 單執行緒下耗時不可控）。
4. **`interactionNotes` 與 `techBreakdown` 是否也該多語**：
   目前決策是多語（它們是寫給訪客看的文案）。
   若實作階段發現維護負擔明顯，可降級為單語。
