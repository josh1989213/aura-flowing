# 任務：建築日照內容集群

**狀態**：待施工
**任務級距**：L3 Heavy
**建立日期**：2026-12-28
**對應規格**：[plan.md](./plan.md)

## 文件與決策

- [ ] **T-001** `runs/decisions/2026-12-28-architecture-daylight-content-cluster.md` 三段式決策已寫
- [ ] **T-002** `specs/018-architecture-daylight-cluster/plan.md` 已寫
- [ ] **T-003** `specs/018-architecture-daylight-cluster/tasks.md` 施工清單
- [ ] **T-004** `decideLogs/09-seo.md` 新增 6 組英中主查詢，無 cannibalization

## 純函式（先 RED 再 GREEN）

- [ ] **T-010** `apps/web/lib/motion/daylight-cluster.test.ts` 先寫失敗案例
- [ ] **T-011** `apps/web/lib/motion/daylight-cluster.ts` 實作三組純算式
- [ ] **T-012** `pnpm --filter web test` 全綠

## 舞台與 demo key

- [ ] **T-020** `apps/web/components/inspiration/demos/DaylightBar.tsx`
- [ ] **T-021** `apps/web/components/inspiration/demos/DaylightDemos.tsx`
- [ ] **T-022** `DEMO_KEYS`／`REGISTRY`／`Inspirations.ts`／`design-system/pages/inspiration.md` 四方一致
- [ ] **T-023** `pnpm typecheck` exit 0

## 內容

- [ ] **T-030** 三篇雙語部落格（`content/posts/`），AEO 問答骨架＋雙向內部連結
- [ ] **T-031** 三則雙語靈感庫（`content/inspirations/`），`demo` block＋`codeSample`＋FAQ
- [ ] **T-032** `make-cover.mjs` 三母題（`sunpath`／`shadow-plan`／`dusk-band`）＋六篇三 preset＋`coverAlt`

## 索引接線

- [ ] **T-040** `lib/queries.ts` 的 `getLocalizedEntries` 泛化接受 `'inspirations'`
- [ ] **T-041** `app/sitemap.ts` 加 inspirations 動態條目
- [ ] **T-042** `app/llms.txt/route.ts` 加 Inspirations 清單

## 驗證

- [ ] **T-050** `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check` 全綠
- [ ] **T-051** 負向探針：不存在 demo key 顯示 fallback、違規朱色被 gate 擋
- [ ] **T-052** 本機 seed 與六頁英中目視、四寬度無溢出、hover／拖曳／reduced-motion
- [ ] **T-053** 交付 `git status --short` 與驗證截錄；commit／push／deploy 由使用者下達
