# Plan：導覽收斂與常見問題頁（方案 B）

**狀態**：實作中
**任務級距**：L3 Escape Hatch
> 對應 spec：[`spec.md`](spec.md) · 任務清單：[`tasks.md`](tasks.md) · 施工計畫：`~/.cursor/plans/faq_page_and_nav_consolidation_39f525e6.plan.md`

## 一、檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `specs/020-nav-consolidation-faq/spec.md` `plan.md` `tasks.md` | SDD 三階段 |
| `runs/decisions/2026-12-29-nav-consolidation-and-faq.md` | 工作期決策 |
| `apps/web/app/(frontend)/[locale]/(site)/faq/page.tsx` | 靜態 SSG FAQ 頁、`generateMetadata`、`FAQPage`＋`BreadcrumbList` JSON-LD |
| `apps/web/components/faq/FaqAccordion.tsx` | 「滲」問答展開，SSR 全文可見 |
| `apps/web/components/faq/FaqProcessLine.tsx` | 「流」1px 藍線，scrub 不 pin |
| `design-system/pages/faq.md` | FAQ 頁介面覆寫規格（含必填「內容來源」） |

### 修改

| 檔案 | 改動 |
|---|---|
| `apps/web/components/layout/Nav.tsx` | `NAV_ITEMS` 改錨點＋新增 `faq`；WhatsApp fallback 改 `/#cta` |
| `apps/web/components/home/MakerSignature.tsx` | `<section>` 加 `id="maker"`、`scroll-mt-16` |
| `apps/web/app/(frontend)/[locale]/(site)/page.tsx` | CTA `<section>` 加 `id="cta"`、`scroll-mt-16` |
| `apps/web/messages/en.json`、`zh-TW.json` | `nav.faq` 與 `faq.*`（TL;DR、29 題分組、不適合清單） |
| `apps/web/middleware.ts` | 四條 `NextResponse.redirect(url, 308)` |
| `apps/web/app/sitemap.ts`、`apps/web/app/llms.txt/route.ts` | 移除 about／contact、加入 `/faq` |
| `decideLogs/03-site-layout.md`、`decideLogs/09-seo.md` | 路由表、關鍵詞表 |
| `design-system/pages/README.md`、`design-system/DECISIONS.md` | 頁面索引、UX-032、UX-016／UX-019 影響欄 |
| `apps/web/components/layout/Nav.test.tsx` 等測試 | href 順序、fallback、308、FAQ JSON-LD 與問答一致性 |

### 刪除

| 檔案 | 原因 |
|---|---|
| `apps/web/app/(frontend)/[locale]/(site)/about/page.tsx` | 由首頁 `#maker` 取代 |
| `apps/web/app/(frontend)/[locale]/(site)/contact/page.tsx` | 由首頁 `#cta` 取代 |
| `design-system/pages/about.md`、`design-system/pages/contact.md` | 路由移除，規格同步刪除 |

## 二、技術選型

| 問題 | 選擇 | 理由 |
|---|---|---|
| FAQ 內容存放 | `next-intl` messages（server 端載入） | 29 題固定商務說明，不需 D1／Payload；SSR 保證初始 HTML 全可讀 |
| 移除頁處理 | middleware 308 永久轉址 | 符合 SEO 權益轉移；不碰 `robots.ts` |
| 動效 | 兩項受控 GSAP（`permeate`／`current`） | 符合 MASTER 6.0 的「滲／流」兩動詞、每視窗 ≤ 2 個元素、不 pin |
| AEO | 無 `loading.tsx`＋`FAQPage`＋`BreadcrumbList` | Google 已停 FAQ rich result，僅作語意與抽取用途 |

## 三、資料流

```
messages/{en,zh-TW}.json (faq.*)
  ├→ (site)/faq/page.tsx (setRequestLocale, SSG)
  │    ├→ <FaqAccordion /> (SSR 全文 DOM + GSAP permeate)
  │    ├→ <FaqProcessLine /> (GSAP current, scrub)
  │    └→ <JsonLd FAQPage / BreadcrumbList />（與可見文字同源）
  └→ generateMetadata → alternates(locale, '/faq')

/about, /contact, /zh-TW/about, /zh-TW/contact
  └→ middleware.ts 308 → /#maker, /#cta, /zh-TW#maker, /zh-TW#cta
```

## 四、對既有文件的影響

- `decideLogs/03-site-layout.md` 路由表與對照表移除 about／contact、加入 faq；`decideLogs/09-seo.md` 商業關鍵詞轉至 `/faq`。
- `design-system/DECISIONS.md` 新增 UX-032、更新 UX-016／UX-019 的落點註記；`design-system/pages/README.md` 同步索引。
- `AGENTS.md` 與 rules／skills 索引不變（不新增規則或 skill）。

## 五、驗證方式

- `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check`（11 gates）
- 375／768／1024／1440 目視與 `prefers-reduced-motion` 檢查
- 部署後 `curl` 驗四條 308、雙語 `/faq` 200、初始 HTML 29 題可讀、JSON-LD 與 sitemap／llms.txt
