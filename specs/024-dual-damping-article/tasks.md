# 任務：雙遲滯捲動進度寫作與可玩舞台

**狀態**：待施工
**任務級距**：L3 Heavy
**建立日期**：2027-01-02
**對應規格**：[plan.md](./plan.md)
**工作期決策**：[`runs/decisions/2027-01-02-dual-damping-article.md`](../../runs/decisions/2027-01-02-dual-damping-article.md)

## 文件與決策

- [ ] **T-001** `runs/decisions/2027-01-02-dual-damping-article.md` 三段式決策已寫
- [ ] **T-002** `specs/024-dual-damping-article/plan.md` 已寫
- [ ] **T-003** `specs/024-dual-damping-article/tasks.md` 施工清單
- [ ] **T-004** `decideLogs/09-seo.md` 新增 4 列英中主查詢，無 cannibalization

## 純函式（先 RED 再 GREEN）

- [ ] **T-010** `apps/web/lib/motion/dual-damping-progress.test.ts` 先寫失敗案例
- [ ] **T-011** `apps/web/lib/motion/dual-damping-progress.ts` 實作阻尼／量化／收斂／stage variables
- [ ] **T-012** `pnpm --filter web test` 全綠

## 舞台與 demo key

- [ ] **T-020** `apps/web/components/inspiration/demos/DualDampingProgress.tsx`
- [ ] **T-021** `DEMO_KEYS`／`REGISTRY`／`Inspirations.ts`／`design-system/pages/inspiration.md` 四方一致
- [ ] **T-022** `pnpm typecheck` exit 0

## 內容

- [ ] **T-030** 英中雙語部落格 `content/posts/dual-damping-scroll-progress.md`（AEO 問答骨架＋Where this effect lives）
- [ ] **T-031** 英中雙語靈感庫 `content/inspirations/dual-damping-progress.md`（`demo` block＋Where this effect lives）
- [ ] **T-032** `make-cover.mjs` 新 `dual-damping` 母題＋六張三 preset＋`coverAlt`

## 驗證

- [ ] **T-040** `pnpm lint`／`pnpm test`／`pnpm check` 全綠，負向探針驗證門檻接線
- [ ] **T-041** 本機 seed 與四個 URL／375–1440 四寬度／舞台拖曳與鍵盤／reduced-motion 目視
- [ ] **T-042** 交付 `git status --short` 與驗證輸出，等使用者授權才 commit／push／正式站 seed
