---
name: aura-spec-workflow
description: SDD 三階段工作流程 — spec → plan → tasks。定義各階段的必要段落、判準、觸發時機與規格檔命名規範。L3 Heavy 與 L3 Escape Hatch 任務必用。
---

# AURA Spec Workflow

> 規格驅動開發的三階段流程。取代 spec-kit 的外部 CLI，改為專案內建的自建體系。

## 目的

先想清楚要蓋什麼，再蓋。避免蓋到一半才發現需求理解錯了。

**為什麼不用 spec-kit**：spec-kit 需要 `.specify/` 設定檔、integration manifest、
10 個 skill 檔與版本相容性管理（需 `uvx` 執行環境）。對單人接案專案是淨負擔。
本專案自建 `specs/` 體系，保留 SDD 的紀律，捨棄工具的重量。

## 三階段

| 階段 | 產出 | 核心判準 |
|---|---|---|
| **spec** | `specs/00N-<slug>/spec.md` | 有使用者情境、可測需求、成功標準；**不含實作細節** |
| **plan** | `specs/00N-<slug>/plan.md` | 檔案異動清單、技術選型、資料流 |
| **tasks** | `specs/00N-<slug>/tasks.md` | 可勾選的原子步驟，每項可獨立驗收 |

## 觸發時機

| 級距 | 需要的檔案 |
|---|---|
| L1 Trivial | 不需要 |
| L2 Standard | 不需要檔案，但 commit 說明須寫驗收方式 |
| L3 Heavy | `plan.md` + `tasks.md`（spec 可由 plan 合併） |
| L3 Escape Hatch | `spec.md` + `plan.md` + `tasks.md` 全套 |

## Step 1：建立規格目錄

編號遞增，不重用。slug 用小寫連字號。

```
specs/004-hero-ink-scene/
├─ spec.md
├─ plan.md
└─ tasks.md
```

模板在 `specs/000-template/`，複製後填寫。

## Step 2：寫 spec.md

### 必要段落

```
## 背景        ← 為什麼做這件事
## 使用者情境  ← 誰、在什麼情境、要做什麼、預期結果
## 功能需求    ← FR-001 格式，每條可測
## 成功標準    ← 可量化，技術無關
## 假設與邊界  ← 明確排除範圍
## 驗收方式    ← 對應哪個檢查指令
```

### 判準

- **有使用者情境**：如果寫不出「誰在什麼情境下要什麼」，需求還沒想清楚
- **需求可測**：每條 FR 都要能寫出一個驗證方式
- **成功標準可量化且技術無關**：寫「使用者能在 3 秒內看到 hero 動畫」，
  不寫「GSAP timeline 少於 5 個 tween」
- **不含實作細節**：spec.md 不出現框架名、API 名、檔案路徑

### NEEDS CLARIFICATION 限制

最多 **3 個** `[NEEDS CLARIFICATION]` 標記。優先序：
scope > 安全與隱私 > 使用者體驗 > 技術細節。

超過 3 個時，做合理假設並寫進「假設與邊界」——不要停下來等答案。

**可做合理假設、不必詢問的例子**：

- 資料保留期限：依該領域的行業標準
- 效能目標：依一般網站期待值
- 錯誤處理：使用者友善的訊息 + 安全 fallback
- 認證方式：依專案慣用的 session 或 token

## Step 3：寫 plan.md

包含：

- **檔案異動清單**：要新增 / 修改 / 刪除哪些檔案
- **技術選型**：為什麼選這個做法，替代方案是什麼
- **資料流**：資料從哪來、經過什麼、到哪裡去
- **對既有文件的影響**：要同步更新 `MASTER.md` 或 `DECISIONS.md` 的哪些段落

## Step 4：寫 tasks.md

每個 task 必須：

- 是單一動作（可獨立完成）
- 有明確的完成定義
- 標註驗收方式（跑哪個指令、看什麼結果）

```markdown
- [ ] T-001 建立 `Seal` 元件
      - 檔案：`apps/web/components/ui/Seal.tsx`
      - 驗收：`pnpm test Seal` 通過 + 視覺符合 MASTER.md 4.2 節
```

## Step 5：實作與更新

實作過程中發現 plan 有誤：

1. 先更新 `plan.md` 與 `tasks.md`
2. 再繼續實作
3. 重大偏離（改變了原本的目的）→ 記進 `runs/decisions/`

## Step 6：完成

- [ ] 所有 task 已勾選
- [ ] `tasks.md` 的每個驗收方式都實際跑過
- [ ] 對應文件已同步更新
- [ ] 完工前驗證全數通過（見 `.cursor/rules/042-verification.mdc`）

## 禁止

- 沒有 spec 就直接寫 code（L3）
- spec.md 裡混入實作細節
- tasks.md 的項目沒有驗收方式
- 需要回答的問題超過 3 個就停下來等
- 實作中發現 plan 有誤卻不更新 plan

## 參照

- `specs/README.md` — 規格檔撰寫規範與索引
- `specs/000-template/` — 三份模板
- `runs/decisions/README.md` — 工作期決策記錄
- `.cursor/rules/040-methodology.mdc` — 分流表與觸發時機
- `.cursor/rules/042-verification.mdc` — 完工前驗證
