# Tasks：靈感庫（Inspiration Library）

> 對應 spec：[`spec.md`](spec.md) · 計畫：[`plan.md`](plan.md)
> 每項都可獨立驗收。`[x]` 已驗證通過。

## 一、規格與文件

- [x] 寫 `specs/014-inspiration-library/spec.md`
- [x] 寫 `specs/014-inspiration-library/plan.md`
- [x] 寫 `specs/014-inspiration-library/tasks.md`
- [x] 寫 `runs/decisions/2026-12-23-inspiration-library.md`
- [x] 更新 `decideLogs/03-site-layout.md` 路由表與導覽列
- [x] 更新 `decideLogs/08-content-model.md`：`inspirations` collection 與欄位
- [x] 新增 `design-system/pages/inspiration.md`
- [x] 更新 `design-system/pages/README.md`

## 二、內容模型

- [x] 建立 `apps/web/collections/Inspirations.ts`（versions/drafts、SEO group、slug hook）
- [x] 在 `payload.config.ts` 註冊 `Inspirations`
- [x] 定義 `demoStage` block：`inlineKey` / `demoPath` / `caption` / `steps`
- [x] 定義 `codeSample` block：`language` / `filename` / `code`
- [x] 產生並套用 D1 migration（本機）
- [x] 重跑型別產生，確認 `payload-types.ts` 有 `Inspiration`

## 三、查詢層

- [x] `lib/queries.ts` 新增 `getInspirations`
- [x] 新增 `getInspirationBySlug`
- [x] 新增 `getRelatedInspirations`（tags 交集）
- [x] 新增 `getAdjacentInspirations`
- [x] `resolveLocalizedSlug` 與 `getLocalizedEntries` 支援 `inspirations`

## 四、純函式與 TDD

- [x] `lib/inspiration.ts`：`sortByPublishedAt`
- [x] `filterByStack`
- [x] `demoFromContent` / `demoSteps`
- [x] `faqFromContent`（遇到同層或更淺的標題即結束 FAQ）
- [x] `resolveDemoTarget`（不接受越界路徑）
- [x] `lib/preview-arbiter.ts`：`createPreviewState` / `reducePreview` / `remainingBudget` / `canStart`
- [x] `lib/relationship.ts`：抽出純 `populated<T>`
- [x] `lib/jsonld.ts`：`techArticleJsonLd` / `howToJsonLd` / `faqJsonLd` / `collectionPageJsonLd` / `itemListJsonLd`
- [x] 單元測試全綠（27 檔 / 171 tests）

## 五、列表頁

- [x] `app/(frontend)/[locale]/(site)/inspiration/page.tsx`
- [x] `WallGrid.tsx` 三欄／兩欄／單欄網格
- [x] `WallFilter` 使用 `?stack=`（`FilterBar` 加 `param`）
- [x] `PreviewContext.tsx` 單例仲裁
- [x] `PreviewCard.tsx` hover / tap
- [x] 預覽三重門：hover/tap + IntersectionObserver + `visibilitychange`
- [x] 預覽資源上限：3s / 1 loop、30fps、`dpr <= 1.5`
- [x] 停止時 `cancelAnimationFrame()` 與 `renderer.dispose()`
- [x] 降級：reduced-motion / saveData 只顯示靜態封面；手機 tap-to-play

## 六、文章頁

- [x] `app/(frontend)/[locale]/(site)/inspiration/[slug]/page.tsx`
- [x] 封面、目錄（≥ 3 標題）、正文、標籤、WhatsApp、相關文章、上下篇
- [x] `generateMetadata`：canonical、OG article、twitter
- [x] `RichText.tsx` 渲染 `demoStage`
- [x] 渲染 `codeSample`
- [x] `DemoStage.tsx` 工具列（提示 / 重播 / 切換程式碼）
- [x] `registry.ts` inline 對照 + `dynamic(..., { ssr: false })`
- [x] iframe 模式 `sandbox="allow-scripts"` + `public/inspiration-demos/ink-particles/index.html`
- [x] 無對應 demo 時顯示 fallback 說明
- [x] 桌機兩欄（左正文、右 sticky 舞台 420px），手機單欄且舞台在正文前
- [x] `lib/inspiration.ts` `stagesFromContent`；`RichText` 支援 `renderStages={false}`（舞台只掛載一次）
- [x] `DemoStage` 移除 `w-screen` 破版；`compact` 時內容區固定上限 420px
- [x] `DemoProps.pinned`；`CardStack3D` 在 sticky 欄改 `scrub` 不 `pin`、移除 `70vh`

## 七、SEO / AEO

- [x] 文章頁 `TechArticle`
- [x] 有 stage 步驟時 `HowTo`
- [x] 有 FAQ 段落時 `FAQPage`
- [x] 列表頁 `CollectionPage` + `ItemList`
- [x] `sitemap.ts` 加入雙語 `/inspiration` 與文章 URL
- [x] `robots.ts` 阻擋 `/inspiration-demos`
- [x] iframe 頁面 `noindex, nofollow`
- [x] AEO 撰寫規範寫進 `design-system/pages/inspiration.md`

## 八、i18n 與導覽

- [x] `messages/en.json` 加 `inspiration.*`
- [x] `messages/zh-TW.json` 加 `inspiration.*`
- [x] `Nav.tsx` 加入 `/inspiration`（含 `Nav.test.tsx` 期望值）

## 九、驗證

- [x] `node scripts/check-all.mjs`：六支 gate 全 PASS
- [x] `npx tsc --noEmit -p apps/web/tsconfig.json`：exit 0
- [x] `npx vitest run`：全綠
- [x] `pnpm --filter web lint`
- [x] `pnpm --filter web build`：exit 0
- [x] 負向探針：token gate 與 MCP gate 各用一個違規樣本確認會擋
- [x] 同步 `AGENTS.md`、`decideLogs/README.md`、`runs/DEV/12-2026/23-dev.md`
- [ ] 人工驗收：hover 換卡、手機 tap、捲出視窗、切分頁、reduced-motion、saveData
