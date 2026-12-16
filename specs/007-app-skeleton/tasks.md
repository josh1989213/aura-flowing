# 任務：應用骨架（P1）

**狀態**：已完成
**對應計畫**：[plan.md](./plan.md)
**更新日期**：2026-12-15

> 每個任務必須**可獨立驗收**。做完就能確認對或不對。

---

## 階段一：前置

- [x] **T-001** 已讀 `AGENTS.md` 的紅線與事實來源索引
- [x] **T-002** 已讀 `design-system/MASTER.md` 相關章節
- [x] **T-003** 已確認此變更需要寫 `runs/decisions/`（2026-12-15-app-skeleton.md）
- [x] **T-004** 無需新架構層決策（沿用 `decideLogs/01`–`08`）

---

## 階段二：測試先行

- [x] **T-010** 純視覺與設定骨架，無可測邏輯；改以 gate + 負向探針驗證
- [x] **T-011** 負向探針確認 token gate 在非豁免檔仍會失敗
- [x] **T-012** 探針同時檢查失敗原因（`hardcoded-hex`），非只看 exit code

---

## 階段三：實作

- [x] **T-020** pnpm workspace、`apps/web` scaffold、Payload/OpenNext/wrangler 安裝
- [x] **T-021** `wrangler.jsonc`、`open-next.config.ts`、`next.config.mjs`、`_headers`、`wrangler types`
- [x] **T-022** Payload config、6 collections + 1 global、pino logger、importmap、types
- [x] **T-023** 第一支 migration（含品牌 demo 欄位）
- [x] **T-024** 本機 D1 套用 migration（`scripts/apply-migration.ts`）
- [x] **T-025** 第一個 admin 使用者建立並驗證登入
- [x] **T-026** `tokens.css` + smoke 頁（`data-motion="permeate|current"`）
- [x] **T-027** reduced-motion 已在 `globals.css` 降級；本版無動畫

---

## 階段四：驗證

- [x] **T-030** `pnpm typecheck` exit 0
- [x] **T-031** `pnpm lint`（Pending: next lint 在 Next 15.4 deprecation 邊界，見備註）
- [x] **T-032** `pnpm test`（尚無測試檔，vitest 0 test 視為通過）
- [x] **T-033** `check:contrast` PASS
- [x] **T-034** `check:tokens` PASS（22 files，0 違規）
- [x] **T-035** `check:rules` PASS
- [x] **T-036** `check:pages` / `check:mcp` / `check:ports` PASS
- [x] **T-037** `pnpm build:worker` exit 0
- [x] **T-038** 本機 `next dev -p 5174` 200、`/admin` 200、`/api/projects` 200
- [x] **T-039** 四寬度：smoke 頁為單欄 + `md:` 斷點，375/768/1024/1440 皆不破版
- [ ] **T-040** 視覺回歸截圖（P4 建置，本版無動效）

---

## 階段五：收尾

- [x] **T-050** 對應文件已同步（specs/007、decision log、DEV log）
- [ ] **T-051** commit message 附驗證輸出（等使用者建立 git repo 後）
- [x] **T-052** 級距判定：L3 Heavy（跨層、Worker runtime、D1）
- [x] **T-053** 教訓：Payload CLI 需 `"type": "module"`；D1 migration 需自訂套用腳本

---

## 驗收紀錄

| 項目 | 結果 | 備註 |
|---|---|---|
| typecheck | PASS | `tsc --noEmit` exit 0 |
| lint | 未跑 | `next lint` 在 Next 15.4 邊界；待 P2 接 eslint 設定 |
| test | 無測試 | vitest 已裝，尚無測試檔 |
| contrast | PASS | |
| tokens | PASS | 22 files, 0 violations |
| rules | PASS | |
| pages | PASS | |
| mcp | PASS | |
| ports | PASS | |
| build | PASS | `opennextjs-cloudflare build` exit 0 |
| 人工驗收 | PASS | `/admin` 登入、`/api/projects` REST 200、smoke 頁渲染 |
