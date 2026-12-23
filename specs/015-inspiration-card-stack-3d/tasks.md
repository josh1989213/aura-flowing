# 任務：靈感庫 3D 卡片堆疊 demo

**狀態**：進行中
**對應計畫**：[plan.md](./plan.md)
**更新日期**：2026-12-23

> 每項可獨立驗收。

## 階段一：前置

- [x] **T-001** 確認需求只放在靈感庫展示（不是首頁）
- [x] **T-002** 確認卡片內容為數字 + 朱印，以 SVG / token 生成
- [x] **T-003** Lenis 評估：不加，理由寫進 `runs/decisions`
- [x] **T-004** 朱印白名單決策 `UX-029` 已寫入 `DECISIONS.md` 並同步 `MASTER.md` 3.4

## 階段二：測試先行

- [x] **T-010** 寫 `card-stack.test.ts`（RED：模組不存在）
- [x] **T-011** 確認失敗原因是功能不存在（`Failed to resolve import "./card-stack"`）
- [x] **T-012** 涵蓋邊界：progress 0 / 1 / 越界、單卡除零、交接點連續性

## 階段三：實作

- [x] **T-020** 實作 `lib/motion/card-stack.ts`（GREEN，13 tests pass）
- [x] **T-021** 實作 `CardStack3D.tsx`：五張卡、數字朱印、pin + scrub、matchMedia
- [x] **T-022** preview 模式：一次性時間軸，`budgetMs` 後暫停
- [x] **T-023** reduced-motion：不建立任何 tween
- [x] **T-024** 只動 `transform` / `opacity`
- [x] **T-025** 舞台內同時運動元素 ≤ 2
- [x] **T-026** 登記 `DEMO_KEYS`、`registry.ts`、`Inspirations.inlineKey`、`inspiration.md`

## 階段四：驗證

- [x] **T-030** `pnpm typecheck` exit 0
- [x] **T-031** `pnpm lint` exit 0
- [x] **T-032** `pnpm test` 全綠（200 tests / 30 files，含 `card-stack.test.ts` 13 個）
- [x] **T-033** `check:contrast` PASS
- [x] **T-034** `check:tokens` PASS（含負向探針：未白名單的朱色仍會 FAIL）
- [x] **T-035** `check:rules` PASS
- [x] **T-036** `check:mcp` PASS
- [x] **T-037** `pnpm build`（`next build`）exit 0
- [ ] **T-038** 本機可跑起來，preview 與 stage 目視正常
- [ ] **T-039** 四寬度：375 / 768 / 1024 / 1440
- [ ] **T-040** 視覺回歸截圖寫入 `runs/DEV/12-2026/23-dev.md`

> T-038 至 T-040 待有一篇 `inlineKey=card-stack` 的靈感庫文章（或本機 seed 資料）
> 才能目視驗收；元件本身已通過型別、lint、單元測試與建置。
>
> 2026-12-23 以暫時探針頁 + headless Chrome DOM 斷言驗證：1440 釘住、375/768 不釘住、
> reduced-motion 無 pin（修正 `matchMedia` 查詢後）。探針頁已刪除，截圖驗收仍需人工。

## 階段五：收尾

- [x] **T-050** 文件同步：`MASTER.md`、`DECISIONS.md`、`inspiration.md`
- [x] **T-051** `specs/015` plan / tasks 與 `runs/decisions` 已建立
- [ ] **T-052** commit message 附驗證輸出
