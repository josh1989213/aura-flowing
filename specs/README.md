# specs/ — 規格資料夾

本資料夾存放 aura-flowing 的**功能規格**。採 SDD（Spec-Driven Development）：
先有規格，才有實作。

## 什麼時候需要寫 spec

| 任務級距 | 需要什麼 |
|---|---|
| L1 Trivial | 不需要 |
| L2 Standard | 不需要 spec 檔，但 commit 說明要寫清驗收方式 |
| L3 Heavy | 需要 `plan.md` + `tasks.md`（spec 可併入 plan） |
| L3 Escape Hatch | 三階段全寫：`spec.md` + `plan.md` + `tasks.md` |

級距判定見 `.cursor/skills/aura-task-router/SKILL.md`。

## 命名與編號

```
specs/
├─ 000-template/       # 模板，勿直接編輯
├─ 001-hero-scene/
│  ├─ spec.md
│  ├─ plan.md
│  └─ tasks.md
└─ 002-blog-reading/
```

- 編號 `00N` 遞增，**不重用**
- slug 用小寫連字號，取功能核心名詞（`hero-scene`、`blog-reading`）
- 建立新 spec 前先掃描本目錄確認編號

## 三階段的職責

| 檔案 | 回答什麼 | 不該有什麼 |
|---|---|---|
| `spec.md` | **為什麼做**、給誰用、要達成什麼 | 框架、API、檔案結構、套件名稱 |
| `plan.md` | **怎麼做**：技術選型、檔案異動、資料流 | 與 spec 重複的需求描述 |
| `tasks.md` | **做哪些步驟**，每步怎麼驗收 | 沒有驗收方式的步驟 |

**spec.md 不得含實作細節**。理由：規格寫給「未來忘記細節的自己」與
「驗收者」看。混入實作細節會讓規格過期，且驗收時會被實作綁架。

## spec.md 必要段落

```
## 背景          為什麼做這個
## 使用者情境    誰、在什麼情境、要做什麼、預期什麼結果
## 功能需求      FR-001 格式，每條可獨立測試
## 成功標準      可量化，技術無關
## 假設與邊界    明確排除的範圍
## 驗收方式      對應哪個檢查指令
```

### 功能需求格式

```markdown
- **FR-001**：系統必須在 `prefers-reduced-motion: reduce` 時不載入 three.js
```

每條需求要能被一個測試或一個檢查指令驗證。寫不出驗證方式的，
代表需求還不夠清楚。

### 成功標準的寫法

必須**可量化**且**技術無關**：

| 好 | 不好 |
|---|---|
| 使用者能在 2 秒內看到首屏完整內容 | 首屏 LCP < 2.5s |
| 動畫期間畫面不同步的次數為 0 | GSAP timeline 正確 |
| 每一頁在 375px 寬度下無橫向捲動 | RWD 正常 |

判準：不需要知道實作方式就能驗證。

### NEEDS CLARIFICATION

需求不清楚時最多標 3 個 `[NEEDS CLARIFICATION: ...]`，優先序：

```
scope > 安全／隱私 > 使用者體驗 > 技術細節
```

超過 3 個就做合理假設，並把假設寫進「假設與邊界」。
參考 SAOME-REBUILD 與 spec-kit 的做法。

## 完成狀態

spec 完成後在 `plan.md` 開頭標記：

```markdown
**狀態**：實作中 / 已完成 / 已擱置
**任務級距**：L3 Heavy
```

完成後 `tasks.md` 的所有項目應為已勾選。

## 與其他文件的關係

| 問題 | 來源 |
|---|---|
| 這個功能為什麼存在 | `specs/00N-<slug>/spec.md` |
| 這個功能怎麼做 | `specs/00N-<slug>/plan.md` |
| 這個任務當下做了什麼選擇 | `runs/decisions/YYYY-MM-DD-<topic>.md` |
| 架構層的技術決定 | `decideLogs/` |
| 介面層的視覺決定 | `design-system/DECISIONS.md` |
| 視覺數值與 token | `design-system/MASTER.md` |
| 工作流程與檢查指令 | `AGENTS.md` 第 5 與第 8 節 |

## 規格與 gate 的關係

`spec.md` 的「驗收方式」欄位對應的指令，全部列在 `AGENTS.md` 第 8 節：

| 指令 | 檢查什麼 |
|---|---|
| `node scripts/check-all.mjs` | 一次跑完六支 gate（P1 後為 `pnpm check`） |
| `node scripts/check-contrast.mjs` | 對比值與色票一致性 |
| `node scripts/check-visual-tokens.mjs` | token 合規 |
| `node scripts/check-rules-index.mjs` | 規則索引一致性 |
| `node scripts/check-page-specs.mjs` | 路由 ↔ 頁面規格 ↔ 內容模型對應 |
| `node scripts/check-mcp-calls.mjs` | MCP 呼叫方式 |

寫「驗收方式」時要指到這裡的指令，不要寫不存在的指令。
