# 任務：展示專案改版為五個品牌敘事 demo

**狀態**：草稿
**任務級距**：L3 Escape Hatch
**建立日期**：2026-12-15
**對應規格**：[spec.md](./spec.md) · [plan.md](./plan.md)

每項都能獨立驗收。依序勾選。

---

## 文件與決策

- [ ] **T-001** `runs/decisions/2026-12-15-demo-repertoire.md` 三段式決策已寫
- [ ] **T-002** `DECISIONS.md` 索引：UX-022 標為「已被 UX-024 取代」
- [ ] **T-003** `DECISIONS.md` 新增 UX-024（五個品牌敘事）與 UX-025（影片卡片 + hover scrub）
- [ ] **T-004** `decideLogs/02-tech-stack.md` 目錄結構改為五個新 slug，補影片管線
- [ ] **T-005** `decideLogs/03-site-layout.md` demo 表與卡片呈現改寫
- [ ] **T-006** `decideLogs/07-i18n-routing.md` slug 範例更新
- [ ] **T-007** `decideLogs/08-content-model.md` `projects` 新欄位與 `media` 影片

## 介面規格

- [ ] **T-008** `design-system/pages/works.md` 卡片改為影片卡，篩選改產業
- [ ] **T-009** `design-system/pages/home.md` 精選卡規格同步
- [ ] **T-010** `design-system/pages/demo.md` 本站 demo 直連 `/`
- [ ] **T-011** `design-system/pages/admin.md` 欄位分組更新

## 規則與 gate

- [ ] **T-012** `010-visual-system.mdc` globs 收斂至 `apps/web/**`
- [ ] **T-013** `check-visual-tokens.mjs` 排除產業 demo
- [ ] **T-014** 負向探針：`apps/web` 留一個違規 hex，確認 gate 仍會擋（exit 1 且訊息正確），之後刪除探針
- [ ] **T-015** `030-workflow-conventions.mdc` 目錄與命名範例更新
- [ ] **T-016** `AGENTS.md` P4 改為五個 demo

## 內容模型與卡片

- [ ] **T-017** `projects` 欄位：`industry`、`designConcept`、`cardVideo`、`cardPoster`、`demoKind`；`demoSlug` 非必填
- [ ] **T-018** `media` 接受 `video/webm`、`video/mp4`，大小上限說明
- [ ] **T-019** 卡片元件：影片 + hover scrub + 微傾斜 + 游標標籤
- [ ] **T-020** 卡片降級：無影片退回 poster；手機點擊播放；reduced-motion 不載入影片
- [ ] **T-021** 同一時間只播放一張卡片影片
- [ ] **T-022** 篩選列 `?industry=` 與 locale 前綴並存

## Demo 實作（各自一份規格）

- [ ] **T-023** `specs/003-architecture-studio/` 規格並實作
- [x] **T-024** `specs/004-coffee-roastery/` 規格並實作（以 `specs/002-demo-repertoire/coffee-roastery/uiux-spec.md` 與 `specs/021-coffee-riverside-demo/` 落地）
- [ ] **T-025** `specs/005-saas-product/` 規格並實作
- [ ] **T-026** `specs/006-skincare-brand/` 規格並實作
- [ ] **T-027** 舊 demo 目錄刪除（若已存在）

## 影片錄製

- [ ] **T-028** `scripts/record-demos.mjs` 規格：Playwright `recordVideo` + ffmpeg 轉 AV1/WebM + poster
- [ ] **T-029** 五段卡片影片錄製完成，單段 < 2 MiB、8–12 秒

## 驗收

- [ ] **T-030** `node scripts/check-rules-index.mjs` exit 0
- [ ] **T-031** `node scripts/check-page-specs.mjs` exit 0
- [ ] **T-032** `node scripts/check-contrast.mjs` exit 0
- [ ] **T-033** `node scripts/check-visual-tokens.mjs`（含負向探針）行為正確
- [ ] **T-034** `node scripts/check-all.mjs` 全通過或 SKIP
- [ ] **T-035** 全文搜尋無殘留舊 slug（歷史紀錄除外）
