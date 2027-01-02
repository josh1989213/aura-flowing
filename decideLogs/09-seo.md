# 09. SEO

本檔是 SEO 的架構層事實來源。技術細節與紅線在
[`.cursor/rules/049-seo.mdc`](../.cursor/rules/049-seo.mdc)，
語系路由在 [`07-i18n-routing.md`](./07-i18n-routing.md)，
工作流程在 [`specs/010-seo-growth/`](../specs/010-seo-growth/spec.md)。

## 決策

1. **可爬取優先於保守阻擋**：要移除的頁面讓爬蟲進來讀 `noindex`，
   不用 robots.txt。
2. **sitemap 只輸出真實 origin**：站台網域未知時輸出空 sitemap，
   不輸出範例網域。
3. **結構化資料用絕對 URL**，由 `lib/jsonld.ts` 集中產生。
4. **關鍵詞表是單一真實來源**：每頁一個主查詢，記錄在本檔。
5. **外部 SEO 方法論以 skill 形式引入**，放在 `.agents/skills/`，
   不改本站紅線。
6. **sitemap 的 alternate 由文件本身推導**：`getLocalizedEntries` 依 id 把
   同一文件在各語系的真實 slug 配在一起。用單一語系的 slug 重算 alternate
   會產生不存在的 URL，整組 hreflang 會被丟棄。
7. **集合頁（tag / category）是文章叢集的骨幹**：標籤與分類不再是純文字，
   每個都有可索引的落地頁。

## 理由

- robots.txt 阻擋與 noindex 同時存在時，搜尋引擎讀不到 noindex，
  URL 仍可能因外鏈被索引（Google 官方文件明確建議不要用 robots.txt
  做 deindex）。
- sitemap 中的範例網域會被爬取器當成真實 URL，比沒有 sitemap 更糟。
- 每頁一個主查詢可避免 cannibalization：兩頁競爭同一查詢時，兩頁都排不好。
- 外部 skill 若放進 `.cursor/skills/`，會讓
  `scripts/check-rules-index.mjs` 因第三方路徑引用而失敗。

## 已確認的技術事實

| 項目 | 事實 | 來源 |
|---|---|---|
| canonical | 指向自身語系，`x-default` 指向預設語系 | `apps/web/lib/seo.ts` |
| `/en/*` | 308 轉到無前綴路徑，避免兩組 URL 競爭 | `apps/web/middleware.ts` |
| demo 包裝頁 | metadata `noindex, nofollow` | `demo/[slug]/page.tsx` |
| 靜態 demo | `/demos/<slug>/` 是建置產出，不是頁面 | `build-demos.mjs` |
| 既有缺口（2026-12-21 發現） | sitemap 缺動態頁、robots 擋 `/demo`、無 JSON-LD、預覽可索引 | 本批 spec |
| 既有缺口（第二輪，2026-12-21） | sitemap 動態項目的 hreflang 指向錯誤 slug、無 RSS、無 tag/category 頁、文章無內部連結與錨點、meta 無 `metadataBase` 與 twitter 卡 | `runs/decisions/2026-12-21-blog-seo-audit.md` |

## robots 原則

| 路徑 | 處理 | 原因 |
|---|---|---|
| `/demo/[slug]` | 放行，頁面 noindex | 需要被爬才知道不要索引 |
| `/demos/*` | 阻擋 | 靜態資產 |
| `/admin`、`/api` | 阻擋 | 非公開 |
| 未設定網域（預覽、本機） | 全部阻擋 | 預覽不得被索引 |

AI 爬蟲（`GPTBot`、`OAI-SearchBot`、`ChatGPT-User`、`ClaudeBot`、
`Claude-SearchBot`、`PerplexityBot`、`Perplexity-User`、`Google-Extended`、
`Applebot-Extended`）具名宣告，不依賴 `User-agent: *` 的預設值。
名單在 `apps/web/app/robots.ts` 的 `AI_CRAWLERS`，兩處必須一致。

## AEO / AI 可讀性

AI 助手讀不讀得到一頁，取決於**內容是否在初始 HTML 裡**，不是 robots。
robots 只決定「能不能抓」，能不能被引用取決於抓下來的內容完不完整。

| 項目 | 規則 |
|---|---|
| 串流 | 路由層 `loading.tsx` 會把整頁包進 Suspense，內容以 `<template>` + hidden `<div>` 串流，需要 JS 才進 DOM。2026-12-23 已移除 `(site)/loading.tsx`。若區段真的慢，只在該區塊外包窄範圍 `<Suspense>`，不要放整頁 loading |
| `llms.txt` | `apps/web/app/llms.txt/route.ts` 在請求時產生：頁面地圖、兩語系文章清單、feed 與 sitemap。新增公開路由時同步加進 `PAGES` |
| OG 圖 | 每頁都要有 `og:image` / `twitter:image`。預設圖由 `scripts/make-og.mjs` 從 `tokens.css` 生成 `apps/web/public/og/default.png`；改 token 後重跑腳本 |
| sitemap | 靜態頁不帶 `lastModified`（假的更新時間會被爬蟲忽略）；只有 D1 的動態項目帶真實 `updatedAt` |
| 驗證 | 部署後用 `curl` 檢查各頁的 `<div hidden id="S:` 數量與文章標題是否在初始 HTML；不要只看首頁 |

決策紀錄：`runs/decisions/2026-12-23-aeo-crawler-readability.md`。

## JSON-LD 型別表

| 頁面 | 型別 | 產生函式 |
|---|---|---|
| 全站（`[locale]/layout.tsx`） | `WebSite`、`Person` | `websiteJsonLd`、`personJsonLd` |
| `/blog/[slug]` | `BlogPosting`、`BreadcrumbList` | `blogPostingJsonLd`、`breadcrumbJsonLd` |
| `/works/[slug]` | `CreativeWork`、`BreadcrumbList` | `creativeWorkJsonLd`、`breadcrumbJsonLd` |
| `/blog`、`/works`、`/blog/tag/[slug]`、`/blog/category/[slug]` | `CollectionPage`、`ItemList` | `collectionPageJsonLd`、`itemListJsonLd` |
| `/faq` | `FAQPage`、`BreadcrumbList` | `faqJsonLd`、`breadcrumbJsonLd` |
| `/inspiration/[slug]` | `TechArticle`、`HowTo`、`FAQPage`（有步驟／FAQ 段時） | `techArticleJsonLd`、`howToJsonLd`、`faqJsonLd` |

`BlogPosting` 另帶 `keywords`（tags + 分類）、`articleSection`、`wordCount`、
`isPartOf`（指 `#website`）與 cover + ogImage 兩張圖。

## 關鍵詞表

每個頁面只能有一個主查詢。新增前先確認未被占用，並用
`.agents/skills/` 的關鍵詞流水線（`keyword-research` → `keyword-discovery` →
`keyword-clustering` → `keyword-opportunity` → `keyword-mapping`）產生候選。

初始表由既有事實資產推導：既有文章 slug、`content/settings.md` 的 skills 與地點、
posts 的 tags、`apps/demos/*` 的四個 demo。

| URL | 主查詢 | 意圖 | 事實來源 |
|---|---|---|---|
| `/` | AURA FLOWING interactive portfolio | 品牌 | `content/settings.md` `seoTitle` |
| `/works` | interactive web design portfolio | 商業 | `aboutIntro` |
| `/works/[slug]` | 每個作品一個服務型查詢（輪到該作品時填） | 商業 | project 的 `techTags` |
| `/blog` | webgl gsap payload notes | 資訊 | 既有文章集合 |
| `/blog/payload-on-workers` | payload cms cloudflare workers | 資訊 | 文章本體 |
| `/blog/ink-scene-threejs` | three.js ink shader | 資訊 | 文章本體 |
| `/blog/scroll-driven-motion` | gsap scrolltrigger tutorial | 資訊 | 文章本體 |
| `/blog/vermilion-sweep` | gsap hover card sweep effect | 資訊 | 文章本體 |
| `/blog/process-line-draw` | svg line draw scroll animation | 資訊 | 文章本體 |
| `/blog/mobile-menu-motion` | gsap mobile menu animation | 資訊 | 文章本體 |
| `/blog/ink-ring-to-seal` | canvas ink ring animation | 資訊 | 文章本體 |
| `/blog/principle-card-stack` | gsap scrolltrigger card stack | 資訊 | 文章本體 |
| `/blog/section-weighted-daylight` | three.js scroll progress sections | 資訊 | 文章本體（對應 `apps/demos/architecture-studio/src/scene/progress.ts`） |
| `/blog/tower-yaw-shadow-sweep` | three.js rotating building shadow | 資訊 | 文章本體（對應 `src/scene/sun.ts` 的 `shadowGroundPoint`） |
| `/blog/dusk-tower-visibility` | three.js dusk lighting contrast | 資訊 | 文章本體（對應 `src/scene/sun.ts` 的 `skyAt`） |
| `/blog/coffee-cup-threejs` | three.js coffee cup lathe geometry | 資訊 | 文章本體（對應 `apps/demos/coffee-roastery/src/scene/CoffeeCupScene.tsx`） |
| `/blog/dual-damping-scroll-progress` | scroll progress dual damping three.js | 資訊 | 文章本體（對應 `apps/demos/coffee-roastery/src/App.tsx`） |
| `/inspiration/card-stack-3d` | gsap scrolltrigger pin duration | 資訊 | 文章本體 |
| `/inspiration/section-weighted-daylight` | three.js scroll progress sections | 資訊 | 文章本體（對應 `apps/demos/architecture-studio/src/scene/progress.ts`） |
| `/inspiration/tower-yaw-shadow-sweep` | three.js shadow ground projection formula | 資訊 | 文章本體（對應 `src/scene/sun.ts` 的 `shadowGroundPoint`） |
| `/inspiration/dusk-visibility` | three.js dusk sky gradient threshold | 資訊 | 文章本體（對應 `src/scene/sun.ts` 的 `skyAt`） |
| `/inspiration/joystick-cup-slosh` | three.js coffee cup liquid slosh joystick | 資訊 | 文章本體（對應 `apps/demos/coffee-roastery/src/scene/cupPhysics.ts`） |
| `/inspiration/dual-damping-progress` | dual damping scroll parallax canvas demo | 資訊 | 文章本體（對應 `apps/web/lib/motion/dual-damping-progress.ts`） |
| `/faq` | hire gsap three.js developer / interactive web developer pricing | 商業 | FAQ 本體（報價、原始碼、保固問答） |

中文頁面各自對應中文查詢（例如 `/zh-TW/blog/payload-on-workers` →
`Payload CMS Cloudflare Workers 錯誤`），不與英文共用同一列。

### 中文主查詢

英文與中文是兩套查詢，不是翻譯。中文列的 URL 加 `/zh-TW` 前綴
（英文為無前綴）。

| URL | 主查詢 | 意圖 | 事實來源 |
|---|---|---|---|
| `/zh-TW` | 互動網頁設計 作品集 | 品牌 | `zhSeoTitle`、`zhTagline` |
| `/zh-TW/works` | 互動網站 作品集 | 商業 | `zhAboutIntro` |
| `/zh-TW/works/[slug]` | 每個作品一個中文服務型查詢（輪到該作品時填） | 商業 | project 的 `techTags` |
| `/zh-TW/blog` | 前端 動效 webgl 筆記 | 資訊 | 既有文章集合 |
| `/zh-TW/blog/payload-on-workers` | Payload CMS Cloudflare Workers 錯誤 | 資訊 | 文章本體 |
| `/zh-TW/blog/ink-scene-threejs` | three.js 墨暈 粒子 教學 | 資訊 | 文章本體 |
| `/zh-TW/blog/scroll-driven-motion` | GSAP ScrollTrigger 效能 | 資訊 | 文章本體 |
| `/zh-TW/blog/vermilion-sweep` | 卡片 hover 掃光 動效 | 資訊 | 文章本體 |
| `/zh-TW/blog/process-line-draw` | SVG 線條繪製 捲動動畫 | 資訊 | 文章本體 |
| `/zh-TW/blog/mobile-menu-motion` | GSAP 手機選單 動畫 | 資訊 | 文章本體 |
| `/zh-TW/blog/ink-ring-to-seal` | Canvas 墨環 動畫 | 資訊 | 文章本體 |
| `/zh-TW/blog/principle-card-stack` | GSAP 卡片堆疊 翻卡 動效 | 資訊 | 文章本體 |
| `/zh-TW/blog/section-weighted-daylight` | three.js 捲動進度 段落等權重 | 資訊 | 文章本體 |
| `/zh-TW/blog/tower-yaw-shadow-sweep` | three.js 大樓旋轉 影子同步 | 資訊 | 文章本體 |
| `/zh-TW/blog/dusk-tower-visibility` | three.js 日落 大樓 可見性 | 資訊 | 文章本體 |
| `/zh-TW/blog/coffee-cup-threejs` | three.js 咖啡杯 建模 液面 | 資訊 | 文章本體（對應 `apps/demos/coffee-roastery/src/scene/CoffeeCupScene.tsx`） |
| `/zh-TW/blog/dual-damping-scroll-progress` | three.js 捲動進度 雙阻尼 視差 | 資訊 | 文章本體（對應 `apps/demos/coffee-roastery/src/App.tsx`） |
| `/zh-TW/inspiration/card-stack-3d` | GSAP 釘住捲動 距離 | 資訊 | 文章本體 |
| `/zh-TW/inspiration/section-weighted-daylight` | three.js 捲動進度 段落錨點 | 資訊 | 文章本體 |
| `/zh-TW/inspiration/tower-yaw-shadow-sweep` | three.js 地面影子 投影公式 | 資訊 | 文章本體 |
| `/zh-TW/inspiration/dusk-visibility` | three.js 暮色 天空 漸層 下限 | 資訊 | 文章本體 |
| `/zh-TW/inspiration/joystick-cup-slosh` | three.js 咖啡杯 液面晃動 搖桿 | 資訊 | 文章本體（對應 `apps/demos/coffee-roastery/src/scene/cupPhysics.ts`） |
| `/zh-TW/inspiration/dual-damping-progress` | 雙阻尼 捲動視差 互動範例 | 資訊 | 文章本體（對應 `apps/web/lib/motion/dual-damping-progress.ts`） |
| `/zh-TW/faq` | GSAP three.js 接案 報價 常見問題 | 商業 | FAQ 本體（報價、原始碼、保固問答） |

### 查表規則

1. 每個 URL 只能出現在一列；同一查詢也只能由一頁負責（cannibalization）。
2. 新頁面或新文章先查表，沒有對應列時才新增。
3. 新增或重排查詢要跑一次流水線，而不是憑直覺填。
4. 列的主查詢必須寫得出「事實來源」欄的出處。

## 取捨

- 不引入付費 SEO 工具（Ahrefs / Semrush），關鍵詞靠既有資產與 skill 推導。
- 不用 `next-sitemap` 之類套件：路由數量少，原生 `app/sitemap.ts` 足夠。
- 預覽環境全面阻擋，代價是預覽無法被分享到搜尋結果，但那是正確行為。
