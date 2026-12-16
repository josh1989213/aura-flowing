# 覆寫：Payload 後台 `/admin`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> **本頁由 Payload CMS 自動產生**，`app/(payload)/admin/` 內的檔案不要手改
> （`AGENTS.md` 4.5）。本規格定義的是**資訊架構與欄位分組**，
> 讓自訂的 admin 部件有依據，不是重新設計 Payload 的介面。

## 為什麼需要這份規格

`decideLogs/03-site-layout.md` 只有一張 6 行的 ASCII 草圖。
但後台是本站**唯一會被高頻使用**的介面——每次發文章都要經過它。
介面層必須知道：欄位怎麼分組、哪些欄位在同一次編輯裡、
媒體庫怎麼操作、Lexical 編輯器有哪些限制。

---

## 存取控制

| 層 | 做法 | 使用者體驗 |
|---|---|---|
| 外層 | Cloudflare Access（Zero Trust）保護 `/admin/*`，只放行本人 email | 進 `/admin` 先跳 Cloudflare 的登入頁 |
| 應用層 | Payload `users` collection（單一帳號） | 通過 Access 後仍需 Payload 帳密 |

**Access 阻擋時的提示**（自訂 admin 部件）：

- 顯示「需要驗證才能進入後台」+ 說明文字（用者自己的 email）
- 不要顯示「403 Forbidden」或任何 Cloudflare 錯誤碼
- 提示背景 `--paper`（這是後台，不是前台暗色系）

> 為什麼後台用淺底？前台是 `--sumi-900` 暗底，但後台的使用者
> 是要在這裡連續工作一小時以上的人。暗底後台在長時間閱讀與填表時更累。
> 後台的視覺刻意與前台不同，避免「後台看起來像前台」造成的操作混淆。

## 側邊欄結構

Payload 預設的 collection 順序由 `payload.config.ts` 的 `admin.group`
決定。分組如下：

| 群組 | Collection | 用途 |
|---|---|---|
| **內容** | `posts` | 部落格文章（最常用，置頂） |
| **內容** | `projects` | 展示專案 |
| **內容** | `media` | 媒體庫 |
| **設定** | `settings` | 站點全域設定（單例，不需選單項） |
| **帳號** | `users` | 登入帳號（單一使用者，不需選單項） |

- `settings` 與 `users` 是**單例 / 單一文件**，不顯示在側邊欄，
  改由固定路徑直接進入（`/admin/settings`、`/admin/account`）
- `media` 群組在側邊欄第二順位——它是最常用的選單項之一

## Collection 內的欄位分組

Payload 的 `admin.group` 決定編輯頁的欄位分區。每個 collection 的分組：

### `posts`（文章）

| 分組 | 欄位 |
|---|---|
| **內容** | `title`、`slug`、`excerpt` |
| **內容** | `cover`（媒體選取器，預覽在上） |
| **正文** | `content`（Lexical） |
| **分類** | `category`、`tags` |
| **發佈** | `publishedAt` |

- `readingTime` **不顯示**在編輯頁（它是 derived，不儲存）
- `slug` 欄位旁加一個「從標題產生」的輔助按鈕
  （英文用 ASCII slug，中文可手動輸入中文 slug）
- `publishedAt` 有「現在」快捷鈕
- 草稿 / 發佈用 Payload 原生的 `_status` 切換（右上角「發佈」按鈕）

### `projects`（展示專案）

| 分組 | 欄位 |
|---|---|
| **識別** | `title`、`slug`、`summary`、`designConcept`、`industry` |
| **媒體** | `thumbnail`（網格縮圖 16:10）、`cardVideo`（卡片 hero 影片）、`cardPoster`（poster 與 reduced-motion 靜圖）、`heroMedia`（說明頁大視覺 16:9） |
| **內容** | `description`（blocks） |
| **技術** | `techTags`、`techBreakdown` |
| **互動與成果** | `interactionNotes`、`results` |
| **展示** | `demoKind`、`demoSlug`、`featured`、`order` |

- `demoSlug` 欄位旁顯示完整路徑提示：`/demos/{demoSlug}/`
  → 避免填成 `/demos/architecture-studio/` 而壞掉路徑
- `demoKind` 選 `site` 時，`demoSlug` 留空，卡片直接連到本站 `/`
- `industry` 是卡片標籤與 `/works` 篩選的依據，選單值：
  `portfolio` / `architecture` / `coffee` / `saas` / `skincare`
- `cardVideo` 上傳後在欄位下方顯示影片預覽與檔案大小，
  超過 2 MiB 顯示提醒（不硬擋）
- `featured` 旁顯示「首頁精選」的說明（首頁取 3 個）
- `order` 用數字輸入，不用拖曳排序（Payload 預設表格排序夠用）

### `media`（媒體）

- 列表以縮圖網格呈現，附 `alt` 與上傳日期
- `alt` 為必填：缺 `alt` 的上傳在 `beforeValidate` 被擋下，
  錯誤訊息寫在欄位下方而不是 toast
- 允許上傳圖片與卡片影片（`video/webm`、`video/mp4`）
- `caption` 選填
- 上傳進度條顯示百分比
- **檔案大小上限 5 MiB**，超過在前端擋下並說明
  （R2 本身不限制，但 Worker 記憶體限制 64 MiB）

### `settings`（全域設定）

| 分組 | 欄位 |
|---|---|
| **品牌** | `siteName`、`tagline` |
| **關於** | `aboutIntro`、`skills` |
| **流程** | `processSteps` |
| **聯絡** | `email`、`whatsappNumber` |
| **SEO** | `seoDefaults`（群組欄位） |

- `whatsappNumber` 欄位說明寫「E.164 格式，例：886912345678，
  不含 +、-、空白」，並在前端即時驗證格式
- `skills` 與 `processSteps` 用 Payload 的 array 欄位
  （可排序、可展開編輯）
- **付款資訊不在這裡**。`settings` 是前台公開讀取的，
  放付款連結等於公開。見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)

## Lexical 編輯器

`content` 與 `aboutIntro` 使用 Payload 的 Lexical richText。

| 項目 | 設定 |
|---|---|
| 區塊類型 | 段落、標題（H2/H3）、引言、清單、程式碼區塊、連結 |
| 程式碼區塊 | 支援語法高亮（`code` block with language） |
| 圖片 | 支援從媒體庫插入 |
| 錨點 | H2/H3 自動產生錨點，錨點可手動修改 |
| 程式碼區塊換行 | 不換行，橫向捲動（與 `blog.md` 的閱讀排版一致） |

- **禁止** drop cap（`blog.md` 已定案）
- 引言區塊的左側 2px 直線是朱色（白名單第 3 項）
- 編輯器內的字級不套用閱讀頁的 `max-width 40ch`
  （編輯器要的是寬度，不是閱讀舒適度）

## 媒體選取器

- 選取器中已上傳的媒體以 4 欄縮圖網格呈現
- 篩選：依檔名與上傳日期排序
- 選取後在欄位下方顯示目前選取的縮圖預覽與「移除」連結
- 媒體不足時，「新增」按鈕直接開啟上傳面板

## 列表頁的顯示欄位

| Collection | 列表欄位 |
|---|---|
| `posts` | 封面縮圖、`title`、`category`、`publishedAt`、`_status` |
| `projects` | 縮圖、`title`、`featured`、`order` |
| `media` | 縮圖、`alt`、上傳日期、檔案大小 |

## 操作原則

- 破壞性操作（刪除、發布）需要二次確認
- 刪除被引用的媒體（`onDelete: 'restrict'`）時，
  錯誤訊息要說明「這個檔案被 X 篇文章引用」
- 所有欄位標籤用中文（後台的使用者是本人），但**欄位名保持英文**
  （對應 Payload schema）

## 動效注意

- 後台**不做任何動效**。這是工作介面，不是展示頁 → **本頁無滲／流動效**
- Payload 預設的 loading 動畫保留
- 本頁不受 `prefers-reduced-motion` 的 three.js 降級規則影響
  （後台不載入 three.js）

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| 文章編輯 | `Posts.title` `Posts.slug` `Posts.excerpt` | 標題與摘要 |
| 文章編輯 | `Posts.cover` `Posts.content` | 封面與 Lexical 正文 |
| 文章編輯 | `Posts.category` `Posts.tags` `Posts.publishedAt` | 分類、標籤、發佈時間 |
| 專案編輯 | `Projects.title` `Projects.slug` `Projects.summary` `Projects.designConcept` `Projects.industry` | 名稱、摘要、設計構想與產業 |
| 專案編輯 | `Projects.thumbnail` `Projects.cardVideo` `Projects.cardPoster` `Projects.heroMedia` | 縮圖、卡片影片與 poster、大視覺 |
| 專案編輯 | `Projects.description` `Projects.techTags` `Projects.techBreakdown` | 說明與技術 |
| 專案編輯 | `Projects.interactionNotes` `Projects.results` | 互動指示與成果 |
| 專案編輯 | `Projects.demoSlug` `Projects.demoKind` `Projects.featured` `Projects.order` | 展示設定 |
| 媒體庫 | `Media.alt` `Media.caption` | 無障礙文字與圖說 |
| 設定 | `Settings.siteName` `Settings.tagline` | 站名與標語 |
| 設定 | `Settings.aboutIntro` `Settings.skills` `Settings.processSteps` | About 與首頁的區塊 |
| 設定 | `Settings.email` `Settings.whatsappNumber` | 聯絡資訊 |
| 設定 | `Settings.seoDefaults` | 預設 SEO 值 |

- collection 的完整欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
- `Media` 是 `posts.cover` / `projects.thumbnail` / `projects.heroMedia`
  的關聯目標
