# 工作期決策記錄

本資料夾記錄 **L3 任務執行過程中**做出的技術決策，格式為三段式：
背景 / 選項與決定 / 影響。

## 與 `decideLogs/` 的差別

兩者都是決策記錄，但層級與用途不同：

| 資料夾 | 層級 | 內容 | 編號 |
|---|---|---|---|
| `runs/decisions/` | 單次任務的工作期紀錄 | 這個任務當下做了什麼選擇、為什麼 | 日期命名 `YYYY-MM-DD-<topic>.md` |
| `decideLogs/` | 專案層級的架構決策 | 這個決定會長期影響整個專案 | 序號命名 `0X-<topic>.md` |

判準：**這個決定只對這個任務有效** → `runs/decisions/`。
**這個決定會改變專案的長期架構** → 寫進 `decideLogs/`（用下一個 `0X` 編號）。

兩者都要寫進 `decideLogs/README.md` 索引之外的獨立說明，不要混用。

## 檔名格式

```
runs/decisions/YYYY-MM-DD-<topic>.md
```

日期為本地日期，topic 用小寫連字號。

## 內容格式

```markdown
# Decision：<主題>

## 背景
為什麼要做這個決定

## 選項與決定
- 選項 A：...
- **決定**：選項 B（理由）

## 影響
這個決定影響哪些現有系統
```

## 何時必須寫

- 任何 L3 任務（見 `.cursor/rules/040-methodology.mdc` 第五節）
- 實作過程中重大偏離原本計畫
- 改 Payload collection 結構或新增欄位
- 改既有 REST endpoint 的 method 或路徑
- 新增 D1 migration
- 變更色票、字體或版面階梯
- 變更展示專案的技術棧
- 廢除既有功能

後六項若屬架構層，**同時**要寫進 `decideLogs/`。

## 參照

- `.cursor/rules/040-methodology.mdc` — 分流表與強制決策情境
- `.cursor/skills/aura-task-router/SKILL.md` — L3 流程步驟
- `runs/feedback/README.md` — 教訓記錄（不同主題，路徑不同）
