# Decision：導覽錨點收斂與 FAQ 問答劇場頁

## 背景

目前導覽列的「關於」與「聯絡」各自指向獨立的 `/about` 與 `/contact` 頁，但「關於」的實質內容已濃縮在首頁 02 / The Maker（五筆落款），「聯絡」的實質入口也是首頁 CTA 區的 WhatsApp 按鈕；兩頁形成多餘的跳轉與權重分散。同時，報價邏輯、是否需提供原始碼、WordPress 界線、GSAP + three.js 常見疑慮、智慧財產權與保固原則散落在合約／對話中，潛在客戶找不到統一的公開說明，搜尋引擎與 AI 問答引擎也缺少可抽取的結構化問答。

一個只放 Word 或摺疊隱藏答案的靜態頁，會讓爬蟲讀不到內容；而路由層 `loading.tsx` 會讓 Next.js 用 Suspense 包住初始 HTML，不利 AEO。

## 選項與決定

- **方案 A（保留兩頁＋FAQ 另建）**：只新增 FAQ，導覽維持現狀。優點是改動最小；缺點是維持重複頁面，導覽仍多兩次跳轉，不利權重集中。
- **方案 B（AEO 問答劇場，決定）**：`about`／`contact` 導覽改指首頁 `#maker`／`#cta`，移除兩頁並以 308 永久轉址接住舊網址；新增靜態 SSG `/faq` 與 `/zh-TW/faq`，全部問答由伺服器輸出在初始 HTML，配 `FAQPage` 與 `BreadcrumbList` JSON-LD，以及兩項受控 GSAP 動效（「滲」的問答展開與「流」的 1px 藍線，不 pin、不 scroll-jacking）。
- **方案 C（FAQ 放 Payload collection）**：由後台管理問答。缺點是要動 collection、D1 與 seed，對一份固定商務說明而言成本過高。
- **決定**：採 **方案 B**。
  - 導覽保留 `about`／`contact` 兩個 message key 與標籤，只改 `href` 為 `/#maker`／`/#cta`，並新增 `faq` → `/faq`；桌面與行動選單共用同一份 `NAV_ITEMS`。
  - 舊 `/about`、`/contact` 與 `/zh-TW/about`、`/zh-TW/contact` 走 `middleware.ts` 的 `NextResponse.redirect(url, 308)`；不用 robots 或 noindex 處理。
  - FAQ 文案放 `next-intl` messages（29 題，英中逐題對照），server 端載入；不放路由層 `loading.tsx`；`FAQPage` 僅作語意標記，不假設 Google FAQ rich result（已於 2026-05-07 停止）。
  - 商務界線定稿：交付後所有產出歸甲方、2 個月保固（修復／維護／更新，不含新設計或改文案）含最多 5 次小幅調整、原範圍外或違背合約方向另行報價且已動工不退費；不承接整站 WordPress／WordPress SaaS，其他全棧需求另行報價；可做互動網站，不做高精度即時 3D 人物（事先告知風險，由甲方承擔；該等級模組另行報價交由專業 3D 團隊）。

## 影響

- 路由：`/about`、`/contact` 自路由表移除，`/faq` 加入；`sitemap.ts`、`llms.txt`、`decideLogs/03-site-layout.md`、`design-system/pages/README.md` 同步，關鍵詞商業意圖移轉到 `/faq`（`decideLogs/09-seo.md`）。
- 首頁：`MakerSignature.tsx` 加 `id="maker"`，CTA `<section>` 加 `id="cta"`，皆 `scroll-mt-16`。
- 導覽：`Nav.tsx` 的 `NAV_ITEMS`、WhatsApp fallback 與 `Nav.test.tsx` 斷言更新；語系前綴須在 `/zh-TW` 下實測。
- 新增 `design-system/pages/faq.md`、`design-system/DECISIONS.md` UX-032、`specs/020-nav-consolidation-faq/` 三階段文件。
- 兩項新 GSAP 元件遵循 `MASTER.md` 6.0：每視窗 ≤ 2 個動畫元素、僅 `transform`／`opacity`、進場 400–700ms／離場 200–300ms、`prefers-reduced-motion` 全部答案可見、不 pin。
