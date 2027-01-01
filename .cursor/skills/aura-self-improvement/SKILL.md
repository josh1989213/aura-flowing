---
name: aura-self-improvement
description: 流程閉環 — session 結束前或同一錯誤第二次出現時，把教訓寫成 feedback，並在需要時同步回 rules / skills。觸發條件包含「規則檔被引用但磁碟上不存在」。
---

# AURA Self-Improvement

> 讓每次 session 的「教訓」真的會累積，避免 agent 重複犯同一個錯。

## 目的

這條 skill 是「補上 `AGENTS.md` 列的規則實際只有一部分存在於磁碟」這個斷裂點。

`AGENTS.md` 與 rules 檔案寫了不等於 agent runtime 看得見。
只有把教訓寫回磁碟並在規則中加上**容易觸發的關鍵字**，下一個 session 才會避開。

## 何時必須觸發

下列任一情況發生時，**必須**立即引用本 skill：

1. session 結束、要關掉 Cursor 之前
2. 同一個結構性問題第二次出現（root cause 重複）
3. 使用者明確要求「反省」「檢討」「改善」「今天學到什麼」
4. **`.cursor/rules/` 或 `.cursor/skills/` 內任何檔案被引用，卻發現磁碟上不存在**
5. 連續 2 次出現同類錯誤（例如同一個部署錯誤出現在不同步驟）

> 第 4 點是 SAOME-REBUILD 的真實教訓：該專案曾發生 spec-kit merge
> 誤刪 12 條 rules，且已寫入 `AGENTS.md` 的引用路徑全部失效，
> 下個 session 引用不到規則而重複犯錯。

## 流程

### Step 1：寫 feedback

新增檔案 `runs/feedback/YYYYMMDD-<topic>.md`，至少包含四段：
```markdown
# Feedback：<主題>

## 背景
什麼情境下發生

## 根因
是根因，不是症狀

## 修法
這次具體做了什麼

## 學習
下次怎麼預防
```

**寫法**：raw data 優先，簡短，不要 AI 痕跡，不要 emoji。

### Step 2：決定要不要 sync 回 rules / skills

| 根因類型 | 處置 |
|---|---|
| 規範本身缺失或過時 | 在 `.cursor/rules/` 新增或更新對應 `.mdc`；或在 `.cursor/skills/` 更新對應 `SKILL.md`；**並同步更新 `AGENTS.md` 的索引** |
| agent 沒照規範做 | 加強觸發關鍵字（讓規範更容易被自動引用）；或在 `AGENTS.md` 的強制檢查清單加上對應條目 |
| 一次性環境問題（網路、依賴版本） | 只寫 feedback，不動規範 |

**判準**：如果下個 session 不看這份 feedback 也會再犯，就必須同步到規範。

### Step 3：更新索引（不可省略）

同步 rules 或 skills 之後，**必須**確認 `AGENTS.md` 的規則索引表
包含新增或修改的檔案，且引用的每個路徑在磁碟上確實存在。

檢查方式：

```bash
node scripts/check-rules-index.mjs
```

這支 gate 會確認三件事：磁碟上每個 rule 與 skill 都出現在 `AGENTS.md` 索引表、
索引表列出的每個路徑都存在、規則與 skill 內引用的 repo 路徑都存在。

### Step 4：交付給使用者確認，授權後代為 commit（052）

P1 初始化 git 後啟用。agent 先列出待送出檔案清單、本機驗證輸出與建議 commit 訊息；
**須由使用者明確下達 commit / push 後**，agent 才代為執行限定範圍的 commit / push
（見 `.cursor/rules/052-release-authority.mdc`），不得帶入其他對話的 WIP：

```
Self-improvement: runs/feedback/20261227-<topic>.md
```

**規範層的檔案（rules / skills / AGENTS.md / feedback）必須進 commit**，
不能只留在本機——留在本機等於下個 session 看不到，會重複犯錯。

### Step 5：寫 dev log

寫成 `runs/DEV/<MM>-YYYY/<DD>-dev.md`，記錄這次 session 實際做了什麼。

**`<MM>-YYYY`** 是月份與年份（例：`12-2026`），**`<DD>`** 是兩位數日期。

```markdown
# Dev Log — <YYYY-MM-DD>

## 做了什麼
<實際改動，附檔案路徑>

## 驗證輸出
<指令與 exit code>

## 留下的問題
<沒解決的、留給下次 session 的>
```

`runs/DEV/` 是流水帳，與 `runs/feedback/` 的差別：

| 資料夾 | 性質 | 寫什麼 |
|---|---|---|
| `runs/DEV/` | 逐日流水 | 這次 session 做了什麼、驗證結果 |
| `runs/feedback/` | 教訓蒸餾 | 從這次學到什麼、下次怎麼防 |

## 與其他 skill 的關係

- `aura-task-router`：本 skill 反省的是「級距判斷是否正確」
- `aura-spec-workflow`：本 skill 處理的是「規格流程是否有效」
- `.cursor/rules/042-verification.mdc`：驗證是「這次做對了嗎」，本 skill 是「下次會更好嗎」

## 禁止

- 跳過 Step 1 直接改 rules（沒有記錄就不知道為什麼改）
- 同步了 rules 但沒更新 `AGENTS.md` 索引
- 引用 `AGENTS.md` 或 rules 中不存在的檔案路徑
- feedback 寫得太長（AI 痕跡風險）、寫進 emoji
- 規範層的檔案不進 commit（agent 提醒其必須進 commit，經使用者授權後一併代為送出）
- agent 未經使用者明確下達就 commit / push / seed / deploy（052）

## 授權界線

commit / push / 正式站 seed / 遠端部署須由使用者明確下達，agent 確認狀態無誤後代為執行限定範圍；
未經授權不得自行對外寫入。agent 止於寫 feedback、同步規範、更新索引並跑
`check-rules-index.mjs`。詳見 `.cursor/rules/052-release-authority.mdc`。

## 參照

- `AGENTS.md` — 規則索引與強制檢查清單
- `runs/feedback/README.md` — feedback 撰寫格式
- `runs/decisions/README.md` — 工作期決策記錄
- `.cursor/rules/040-methodology.mdc` — 分流表
- `.cursor/rules/042-verification.mdc` — 完工前驗證
- `scripts/check-rules-index.mjs` — 索引一致性 gate
