---
name: aura-task-router
description: 任務級距分流器 — 根據任務複雜度分流到對應深度的工作流程（L1 Trivial / L2 Standard / L3 Heavy / L3 Escape Hatch）。任何 session 開頭或收到新任務時必須先 invoke。
---

# AURA Task Router

> 任務級距分流器：避免簡單任務被當複雜任務處理，浪費 token 與時間。

## 目的

沒有「任務級距 → 流程深度」的路由器，L1 任務會被當 L3 處理。
本 skill 補上這個缺口。

## 四級分流表

| 等級 | 觸發條件 | 工作流程深度 |
|---|---|---|
| **L1 Trivial** | 改文案 / 調 token 值 / 修 typo / 改樣式數值 | 直接做 → typecheck → 檢查清單 |
| **L2 Standard** | 新增 L1 元件 / 修 bug / 加 Payload 欄位 / 小 refactor | TDD → 驗證 |
| **L3 Heavy** | 新頁面 / 動效模組 / 跨層改動 / Payload collection 變更 / 新資料模型 | Brainstorming → Decision Log → TDD → Review → 視覺回歸 |
| **L3 Escape Hatch** | 需求含糊 / 技術棧變更 / Breaking change / 跨系統整合 | L3 Heavy + 完整 SDD 三階段 |

## 觸發時機

**任何新 session 開頭或收到新任務時，必須先跑 task-router。**

## Step-by-Step

### Step 1：分析任務複雜度

觀察任務的：

- 涉及檔案數量（1 個 vs 多個）
- 架構影響範圍（單層 vs 跨層）
- 是否需要架構決策或資料模型設計
- 是否觸及動效、Worker runtime 或 Payload 寫入路徑

### Step 2：對照分流表

用 Step 1 的觀察結果對照四級分流表，選擇最合適的等級。

### Step 3：腦霧檢查（L1/L2 也適用）

即使任務看起來像 L1/L2，出現以下訊號時升級到 L3：

- 任務描述含糊（「做個好看的按鈕」「hero 要有氣勢」）
- 涉及多個假設（「假設使用者會喜歡」）
- 涉及資料模型或 Payload collection 變更
- 預估超過 30 分鐘

### Step 4：自動升級檢查（aura-flowing 特有）

即使表面級距是 L1/L2，只要觸及下列領域，**自動升 L3**：

| 領域 | 為什麼 |
|---|---|
| 動效、GSAP、three.js、Canvas | 錯誤只有執行才暴露，code review 抓不到 |
| Worker runtime、Payload 寫入路徑、D1 查詢 | D1 單執行緒導致非原子寫入，行為與直覺不符 |
| 改 robots / sitemap / JSON-LD / 新增追蹤 | 直接影響正式站索引，只有部署後才驗得出 |

SEO 任務的級距補充：

| 任務 | 級距 |
|---|---|
| 改 meta 文案、補 alt、調整文章 excerpt | L2 Standard |
| 改文章的主查詢（更新 `decideLogs/09-seo.md` 的關鍵詞表） | L3 Heavy |
| 改 robots、sitemap、canonical、JSON-LD 結構、引入 analytics | L3 Heavy |

### Step 5：標記級距

在回覆開頭明確標記：

```
[Task Level: L2 Standard]
```

**未標記不得開始實作。**

### Step 6：依級距執行

依分流表走對應流程。L3 Heavy 需先寫 `specs/00N-<slug>/plan.md` 與 `tasks.md`；
L3 Escape Hatch 需寫完整三階段（見 `aura-spec-workflow` skill）。

## L1 Trivial 範例

- 「把按鈕 variant 從 primary 改成 ghost」
- 「把『作品集』改成『案例』」
- 「修某個 typo」
- 「把 `--indigo-300` 調成 `#7A9BD1`」

**做法**：直接實作 → typecheck → 檢查清單

## L2 Standard 範例

- 「新增一個 `Seal` 元件」
- 「修某個 slug 產生函式的 bug」
- 「Payload 的 posts collection 加一個欄位」
- 「重構日期格式化函式」

**做法**：TDD → 完工前驗證

## L3 Heavy 範例

- 「實作首頁 Hero 墨場景」
- 「新增部落格分類與標籤」
- 「Payload collection 改 schema」
- 「做一個新的展示專案」

**做法**：

1. 寫 `specs/00N-<slug>/plan.md` 與 `tasks.md`
2. 寫 `runs/decisions/YYYY-MM-DD-<topic>.md`（三段式：背景 / 選項與決定 / 影響）
3. TDD
4. Code Review
5. 視覺回歸（動效類改動）

## L3 Escape Hatch 範例

- 「重新設計整個首頁」
- 「把 D1 換成 Postgres」
- 「Payload 改成 WordPress headless」
- 「加一套會員系統」

**做法**：L3 Heavy + 完整 SDD 三階段（`spec.md` → `plan.md` → `tasks.md`）

## 禁止

- L1 任務跑完整 SDD 三階段（浪費 token）
- 未標記 Task Level 就開始實作
- 跳過 brainstorming 直接寫 spec（需求含糊時）
- L3 任務用 L1 的 shallow 處理（會欠技術債）
- 動效或 Worker runtime 改動未升 L3 就直接實作

## 與其他 skill 的關係

- `aura-spec-workflow`：本 skill 決定級距後，該 skill 說明要寫哪些規格檔
- `aura-self-improvement`：任何 session 結束前都要反省是否正確分流
- `.cursor/rules/040-methodology.mdc`：分流表的規則層定義

## 參照

- `.cursor/rules/040-methodology.mdc` — 方法論總覽與流程圖
- `specs/README.md` — 規格檔撰寫規範
- `runs/decisions/README.md` — 工作期決策記錄
- `.cursor/rules/041-tdd.mdc` — TDD 流程
