# 任務：網站頁面清單與內容模型

**狀態**：進行中
**對應計畫**：[plan.md](./plan.md)
**對應規格**：[spec.md](./spec.md)
**更新日期**：2026-12-07

> 每個任務必須**可獨立驗收**。做完就能確認對或不對。

---

## 階段一：前置

- [x] **T-001** 已讀 `AGENTS.md` 的紅線與事實來源索引
- [x] **T-002** 已讀 `design-system/MASTER.md` 相關章節（3.1 / 3.2 / 5.4 / 8）
- [x] **T-003** 已確認此變更需要寫 `decideLogs/`（架構層）
- [x] **T-004** 已確認介面層需要寫 `design-system/DECISIONS.md`（UX-020/021/022）

---

## 階段二：規格撰寫

- [x] **T-010** 寫 `specs/001-site-inventory/spec.md`（背景、情境、FR、成功標準、假設與邊界）
- [x] **T-011** 寫 `specs/001-site-inventory/plan.md`（技術選型、檔案異動、資料流、實作順序）
- [x] **T-012** 寫 `specs/001-site-inventory/tasks.md`（本檔）
- [x] **T-013** spec 的待確認事項不超過 3 個（實際 3 個）

---

## 階段三：架構層文件

- [x] **T-020** 寫 `decideLogs/07-i18n-routing.md`
  - 驗收：文件內含 locale 前綴規則、預設語系無前綴、hreflang、語系切換保留路徑、渲染策略
- [x] **T-021** 寫 `decideLogs/08-content-model.md`
  - 驗收：Posts / Projects / Media / Categories / Tags / Settings / Users 每個欄位都有型別與必填標記
- [x] **T-022** 更新 `decideLogs/03-site-layout.md` 路由表
  - 驗收：路由表同時列出 en 與 zh-TW 兩組公開路由，補上 404/error/admin/sitemap/robots/og
- [x] **T-023** `decideLogs/03` 的展示專案數量定案為 4，移除「3～4 個」
  - 驗收：在 `decideLogs/` 與 `design-system/` 搜尋「3～4」無並存結果
- [x] **T-024** `decideLogs/03` 補「頁面 × 內容來源」對照表與 `/demo/` vs `/demos/` 用語表

---

## 階段四：介面層文件

- [x] **T-030** 新增 `design-system/pages/README.md` 頁面清單總表
- [x] **T-031** 新增 `design-system/pages/about.md`
  - 驗收：包含自我介紹、技能定義列表、合作方式三個區塊與內容來源段
- [x] **T-032** 新增 `design-system/pages/admin.md`
  - 驗收：包含欄位分組、媒體庫、Lexical 編輯器、Access 阻擋提示與內容來源段
- [x] **T-033** 新增 `design-system/pages/not-found.md`
  - 驗收：覆蓋 404 / error / loading 三種狀態與內容來源段
- [x] **T-034** 更新 `home.md` / `works.md` / `blog.md` / `demo.md` / `contact.md`
  - 驗收：五份都有「內容來源」段；`contact.md` 不再含 `/about` 內容
- [x] **T-035** 更新 `design-system/DECISIONS.md`
  - 驗收：索引表新增 UX-020 / UX-021 / UX-022 三列，內文各有一節

---

## 階段五：Gate

- [x] **T-040** 寫 `scripts/check-page-specs.mjs`
- [x] **T-041** 掛進 `scripts/check-all.mjs`
- [x] **T-042** 負向探針：路由表加一條沒有規格的路由 → 被擋
- [x] **T-043** 負向探針：多一份沒有對應路由的規格 → 被擋
- [x] **T-044** 負向探針：內容來源寫了不存在的 collection → 被擋
- [x] **T-045** 負向探針：規格缺少「內容來源」段落 → 被擋
- [x] **T-046** 負向探針：全部還原 → PASS（證明不是無差別攔截）
- [x] **T-047** 探針檔已刪除

---

## 階段六：索引同步

- [x] **T-050** 更新 `AGENTS.md` 第 3 節事實來源索引（新增 07、08、pages/README）
- [x] **T-051** 更新 `AGENTS.md` 第 7.4 節（新增 `check:pages` 快捷指令）
- [x] **T-052** 更新 `AGENTS.md` 第 8 節規格體系表（新增本 spec）
- [x] **T-053** 更新 `AGENTS.md` 第 9 節 gate 表（新增新 gate）
- [x] **T-054** 更新 `decideLogs/README.md` 索引（新增 07、08）
- [x] **T-055** 更新 `.cursor/rules/030` / `042` / `043` / `045` 的 gate 清單
- [x] **T-056** 更新 `decideLogs/05-agent-rules.md` 的 gate 表
- [x] **T-057** 更新 `specs/README.md` 的 gate 清單
- [x] **T-058** 寫 `runs/decisions/2026-12-07-site-inventory.md`
- [x] **T-059** 寫 `runs/DEV/12-2026/07-dev.md`

---

## 階段七：驗證

- [x] **T-060** `node scripts/check-page-specs.mjs` exit 0
- [x] **T-061** `node scripts/check-rules-index.mjs` exit 0
- [x] **T-062** `node scripts/check-contrast.mjs` exit 0
- [x] **T-063** `node scripts/check-all.mjs` exit 0
- [x] **T-064** 人工走查：從 `/blog` 路由查到期權欄位，開啟檔案數 ≤ 3

---

## 階段八：收尾

- [x] **T-070** 對應文件已同步更新
- [x] **T-071** 自我檢查：級距判定正確（跨層文件變更 + 新增 gate = L3 Escape Hatch）
- [x] **T-072** 已寫 `runs/feedback/20261207-probe-mutation-silent-failure.md`
      （本次負向探針的教訓：探針沒改到檔案卻看起來像 gate 失效），
      並已同步回 `.cursor/rules/042-verification.mdc` 的負向探針段
- [x] **T-073** 已寫 `runs/DEV/12-2026/07-dev.md`

---

## 驗收紀錄

| 項目 | 結果 | 備註 |
|---|---|---|
| check:pages | exit 0 | 路由表 ↔ 頁面規格 ↔ collection 三方對應無違規（16 條路由列、8 份規格、7 個 collection） |
| check:rules | exit 0 | 索引與磁碟一致 |
| check:contrast | exit 0 | 既有對比表未動 |
| check:all | exit 0 | tokens 為 SKIP（應用程式碼尚未建立） |
| 負向探針 | 9 種情境全部被擋 | 探針已刪除 |
| 人工驗收 | 通過 | `/blog` → `pages/blog.md` → `decideLogs/08` 共 3 份 |
