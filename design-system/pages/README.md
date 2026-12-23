# 頁面規格索引

> 這份檔案是**頁面規格的入口**。要找某一頁怎麼做，先查這張總表，
> 再進對應的規格檔。
>
> 路由的權威來源是 [`decideLogs/03-site-layout.md`](../../decideLogs/03-site-layout.md)
> （含 locale 前綴）。本檔的路由欄位是它的摘要，**衝突時以 03 為準**。
> 內容欄位定義見 [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)。
>
> 頁面之間的對應關係由 `scripts/check-page-specs.mjs` 驗證，
> 路由改了但規格沒改，gate 會擋下來。

---

## 公開頁面

| 規格檔 | 路由（en） | 路由（zh-TW） | 對象 | 主要區塊 | 內容來源 |
|---|---|---|---|---|---|
| [`home.md`](./home.md) | `/` | `/zh-TW` | 潛在客戶 | Hero / 精選專案 3 / 能力 / 合作流程 / 最新文章 3 / CTA | `Settings`、`Projects`、`Posts` |
| [`works.md`](./works.md) | `/works`、`/works/[slug]` | `/zh-TW/works`、`/zh-TW/works/[slug]` | 潛在客戶 | 篩選列 + 錯位網格 / 說明頁 | `Projects`、`Tags`、`Media` |
| [`blog.md`](./blog.md) | `/blog`、`/blog/[slug]`、`/blog/tag/[slug]`、`/blog/category/[slug]` | `/zh-TW/blog`、`/zh-TW/blog/[slug]`、`/zh-TW/blog/tag/[slug]`、`/zh-TW/blog/category/[slug]` | 潛在客戶 + 社群 | 分類篩選 + 置頂大卡 + 兩欄列表 / 文章正文 / 標籤與分類集合頁 | `Posts`、`Categories`、`Tags`、`Media` |
| [`inspiration.md`](./inspiration.md) | `/inspiration`、`/inspiration/[slug]` | `/zh-TW/inspiration`、`/zh-TW/inspiration/[slug]` | 開發者 | 技術棧篩選 + 展牆網格（單例預覽）/ 工作坊文章頁（成果舞台 + 程式碼區塊） | `Inspirations`、`Tags`、`Media` |
| [`demo.md`](./demo.md) | `/demo/[slug]` | `/zh-TW/demo/[slug]` | 潛在客戶 | 浮動工具列 + 全螢幕 iframe | `Projects` |
| [`about.md`](./about.md) | `/about` | `/zh-TW/about` | 潛在客戶 | 自我介紹 / 技能定義列表 / 合作方式 | `Settings` |
| [`contact.md`](./contact.md) | `/contact` | `/zh-TW/contact` | 潛在客戶 | 大標語 / WhatsApp CTA / email / 語系切換 | `Settings` |
| [`terms.md`](./terms.md) | `/terms` | `/zh-TW/terms` | 訪客 | 標題 / 最後更新日 / 條款各節 / 聯絡方式 | `Settings` |
| [`privacy.md`](./privacy.md) | `/privacy` | `/zh-TW/privacy` | 訪客 | 標題 / 最後更新日 / 政策各節 / 聯絡方式 | `Settings` |
| [`not-found.md`](./not-found.md) | `/not-found`、`/error` | `/zh-TW/not-found`、`/zh-TW/error` | 訪客 | 直排標籤 / 標題 / 返回連結 | 靜態 |

## 系統路由

| 規格檔 | 路由 | 說明 |
|---|---|---|
| [`admin.md`](./admin.md) | `/admin`、`/admin/*` | Payload CMS 後台（Cloudflare Access 外層 + Payload users 內層） |
| [`demo.md`](./demo.md) | `/demos/[slug]/` | 展示專案靜態產物（Vite `base: './'`），**非** Next.js 頁面 |

---

## 規格檔清單

| 檔案 | 一句話 | 狀態 |
|---|---|---|
| [`home.md`](./home.md) | 首頁，六個區塊的節奏設計 | 已定案 |
| [`works.md`](./works.md) | 作品網格與專案說明頁 | 已定案 |
| [`blog.md`](./blog.md) | 部落格列表與文章閱讀頁（唯一淺色閱讀區） | 已定案 |
| [`inspiration.md`](./inspiration.md) | 靈感庫展牆與工作坊文章頁（可執行的技術筆記） | 已定案 |
| [`demo.md`](./demo.md) | 互動體驗包裝頁（全螢幕 iframe） | 已定案 |
| [`about.md`](./about.md) | 關於頁，技能定義列表 | 已定案 |
| [`contact.md`](./contact.md) | 聯絡頁，只有 WhatsApp 與 email | 已定案 |
| [`terms.md`](./terms.md) | 服務條款，只在頁尾連結 | 已定案 |
| [`privacy.md`](./privacy.md) | 隱私權政策，只在頁尾連結 | 已定案 |
| [`not-found.md`](./not-found.md) | 404 / error / loading 三種狀態 | 已定案 |
| [`admin.md`](./admin.md) | Payload 後台版面 | 已定案 |

---

## 規格檔的結構

每份頁面規格檔固定包含這幾段：

| 段落 | 內容 |
|---|---|
| 標題 | 「覆寫：<頁面名> `<路由>`」 |
| 引言 | 繼承 [`MASTER.md`](../MASTER.md)，本頁規則優先 |
| 區段順序與背景 | 每個區塊的背景 token 與直排標籤 |
| 區塊細節 | 每個區塊的版面規則 |
| 動效注意 | 該頁的動畫預算與降級方式 |
| **內容來源** | 該頁的每個區塊吃哪些 collection 的哪些欄位 |

**「內容來源」段落是必填的。** `scripts/check-page-specs.mjs` 會驗證：

1. 每份規格檔都有這一段
2. 段落中引用的 collection 名稱都存在於 `decideLogs/08-content-model.md`
3. 段落中引用的 collection 涵蓋 `decideLogs/03` 路由表對同一頁所列的 collection

---

## 寫新頁面規格的流程

1. 在 `decideLogs/03-site-layout.md` 的路由表加一列（**en 與 zh-TW 兩欄都要填**）
2. 在本檔的「規格檔清單」加一列
3. 新增 `design-system/pages/<key>.md`，**必須包含「內容來源」段落**
4. 跑 `node scripts/check-page-specs.mjs` 確認通過

少任何一步，gate 都會擋下來。

---

## 相關文件

| 文件 | 內容 |
|---|---|
| [`design-system/MASTER.md`](../MASTER.md) | 全站色彩、字體、版面、動效 token（**實作依據**） |
| [`design-system/DECISIONS.md`](../DECISIONS.md) | UI/UX 決策紀錄（UX-0xx） |
| [`decideLogs/03-site-layout.md`](../../decideLogs/03-site-layout.md) | 路由表（權威）、版面草圖、認證設計 |
| [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md) | locale 前綴路由、hreflang、語系切換 |
| [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md) | Payload collection 欄位規格 |
