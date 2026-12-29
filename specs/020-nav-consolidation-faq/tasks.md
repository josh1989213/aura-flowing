# 施工清單：導覽收斂與常見問題頁（020）

## 1. SDD 與決策
- [ ] `runs/decisions/2026-12-29-nav-consolidation-and-faq.md` Completion: 背景／選項與決定／影響三段式
- [ ] `specs/020-nav-consolidation-faq/spec.md` Completion: 可測需求與成功標準，不含實作細節
- [ ] `specs/020-nav-consolidation-faq/plan.md` Completion: 檔案異動、技術選型、資料流
- [ ] `specs/020-nav-consolidation-faq/tasks.md` Completion: 可獨立驗收的施工步驟

## 2. 導覽與首頁錨點
- [ ] `apps/web/components/home/MakerSignature.tsx` `<section>` 加 `id="maker"` 與 `scroll-mt-16`
- [ ] `apps/web/app/(frontend)/[locale]/(site)/page.tsx` CTA `<section>` 加 `id="cta"` 與 `scroll-mt-16`
- [ ] `apps/web/components/layout/Nav.tsx` `NAV_ITEMS` 改 `about→/#maker`、`contact→/#cta`、新增 `faq→/faq`；WhatsApp fallback 改 `/#cta`
- [ ] `apps/web/messages/en.json`、`zh-TW.json` 加 `nav.faq`
- [ ] `apps/web/components/layout/Nav.test.tsx` 更新 href 順序與 fallback 斷言，並驗證 `/zh-TW` 下 Link 的語系前綴

## 3. 移除舊頁與 308 轉址
- [ ] 刪除 `apps/web/app/(frontend)/[locale]/(site)/about/page.tsx`、`contact/page.tsx` 與 `design-system/pages/about.md`、`contact.md`
- [ ] `apps/web/middleware.ts` 加四條 308 轉址（`/about`、`/zh-TW/about`、`/contact`、`/zh-TW/contact`）
- [ ] 同步 `decideLogs/03-site-layout.md`、`design-system/pages/README.md`、`design-system/DECISIONS.md` UX-016／UX-019 影響欄與註解

## 4. FAQ 頁與動效
- [ ] `apps/web/messages/zh-TW.json`、`en.json` 寫入 TL;DR、A–F 組共 29 題、不適合清單
- [ ] `apps/web/app/(frontend)/[locale]/(site)/faq/page.tsx`：`generateMetadata`＋`alternates('/faq')`、`setRequestLocale` SSG、不加 `loading.tsx`、`FAQPage`／`BreadcrumbList` JSON-LD
- [ ] `apps/web/components/faq/FaqAccordion.tsx`：`data-motion="permeate"`、SSR 全文可見、GSAP 只動 `opacity`／`y`、reduced-motion 不建 tween 且全部答案可見
- [ ] `apps/web/components/faq/FaqProcessLine.tsx`：`data-motion="current"`、`scrub` 不 pin；端點墨點只做 `opacity`
- [ ] `design-system/pages/faq.md`（含「內容來源」）、`design-system/DECISIONS.md` UX-032 與索引表

## 5. SEO／AEO 接線與驗證
- [ ] `apps/web/app/sitemap.ts`、`apps/web/app/llms.txt/route.ts` 移除 about／contact、加入 `/faq`
- [ ] `decideLogs/09-seo.md` 英中關鍵詞表同步；內部連結互連首頁錨點、作品頁、展示頁、技術文章與 `/terms`
- [ ] 補 FAQ JSON-LD 與可見問答一致性的單元測試
- [ ] `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check`（11 gates）全綠
- [ ] 375／768／1024／1440 目視與 reduced-motion 檢查
- [ ] 待使用者明確下達 commit & push → agent 限定範圍送出 → Workers Builds 自動部署後 `curl` 驗四條 308、雙語 `/faq` 200、初始 HTML 29 題可讀、JSON-LD 與 sitemap／llms.txt
