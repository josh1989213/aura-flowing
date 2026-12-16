# 決策 05：Agent 規則與工作框架

**狀態**：已定案
**決策日期**：2026-12-06
**對應實作**：[`AGENTS.md`](../AGENTS.md)、[`.cursor/rules/`](../.cursor/rules/)、[`.cursor/skills/`](../.cursor/skills/)、[`specs/`](../specs/)

---

## 決策內容

### 1. 規則分兩層

| 層 | 檔案 | 載入方式 | 跨工具 |
|---|---|---|---|
| 常駐 | `AGENTS.md`（專案根目錄） | 每次 session 全文載入 | Cursor / Terminal UI / 其他支援 AGENTS.md 的工具 |
| 分域 | `.cursor/rules/*.mdc` | 依 `globs` 自動掛載，或依 `description` 由 Agent 判斷 | Cursor Agents Window |

`.cursor/rules/` 下八份 `.mdc` 的觸發範圍：

| 檔案 | globs / 條件 | 涵蓋領域 |
|---|---|---|
| `010-visual-system.mdc` | `apps/web/**`、`apps/demos/**` 的 tsx / css | 色彩階層、字體、版面裝置、動效規格 |
| `020-cloudflare-platform.mdc` | wrangler、payload config、collections、lib、scripts | Workers / D1 / R2 / Payload 約束 |
| `030-workflow-conventions.mdc` | 全部 ts / tsx / mjs / json | 目錄、命名、檢查清單、落地流程 |
| `040-methodology.mdc` | alwaysApply | 四級分流、SDD 觸發時機、強制決策情境 |
| `041-tdd.mdc` | 全部 test / spec 檔 | Red-Green-Refactor、測試分層、動效替代驗證 |
| `042-verification.mdc` | alwaysApply | 完工前驗證指令、改檔前檢查、commit 格式 |
| `043-uiux-gate.mdc` | `apps/web/**`、`apps/demos/**` 的 tsx / css / ts | 對比與 token gate 的執行方式與違規型態 |
| `044-mcp-pattern.mdc` | alwaysApply | MCP 工具呼叫方式，避免 descriptor not found |

`.cursor/skills/` 下三份 skill，依 `description` 由 Agent 判斷載入：

| 檔案 | 何時載入 | 涵蓋領域 |
|---|---|---|
| `aura-task-router/SKILL.md` | 收到任何新任務 | 四級分流表、腦霧檢查、自動升級條件 |
| `aura-spec-workflow/SKILL.md` | L3 Heavy 與 L3 Escape Hatch | spec / plan / tasks 三階段步驟與判準 |
| `aura-self-improvement/SKILL.md` | session 結束前、同錯誤第二次出現 | 教訓落地、rules 同步、索引更新 |

### 2. 工作流程分 P0–P5

| 階段 | 產出 | 驗收關卡 |
|---|---|---|
| P0 規則與規格 | `AGENTS.md`、8 份 `.mdc`、3 份 skill、`specs/` 模板 | 規則與 `MASTER.md` 無矛盾；三支 gate 全綠 |
| P1 專案初始化 | `apps/web` 可啟動 | 本機 `next dev` 取得 D1 / R2 bindings |
| P2 設計系統落地 | `tokens.css`、`ui/` 元件 | 抽樣比對與 `MASTER.md` 一致 |
| P3 靜態版面 | 各頁版面 | 四寬度驗證 |
| P4 動效與展示專案 | `apps/demos/*`、動效模組 | reduced-motion 通過；每視窗 ≤2 動畫 |
| P5 上線與維運 | 正式站台 | 視覺回歸；後台可登入並發文 |

### 3. 規格體系自建，不引入 spec-kit

採 SDD（Spec-Driven Development）的三階段紀律，實作放在 `specs/`：

```
specs/00N-<slug>/spec.md    為什麼做、給誰用、成功標準
specs/00N-<slug>/plan.md    怎麼做：技術選型、檔案異動、資料流
specs/00N-<slug>/tasks.md   做哪些步驟，每步怎麼驗收
```

**不用 spec-kit**：它需要 `.specify/` 設定檔、integration manifest、
10 個 skill 檔與版本相容性管理（需 `uvx` 執行環境）。對單人接案專案
是淨負擔。自建體系保留 discipline，捨棄工具鏈。

### 4. UI/UX 門檻改為可執行 gate

本專案的視覺方向已定案（藍主朱輔），不需要每次動 UI 都重新評估風格方向。
因此不引入風格挑選流程，改用自動化 gate 把紅線變成跑得出來的結果：

| Gate | 腳本 | 做什麼 |
|---|---|---|
| 對比驗證 | `scripts/check-contrast.mjs` | 重算 `MASTER.md` 3.2 節對比表、規則檔 1.3 節對比值、跨檔配色組合 |
| Token 合規 | `scripts/check-visual-tokens.mjs` | 掃描 hard-code hex、圓角、陰影、間距、朱色越界、動畫屬性 |
| 規則索引 | `scripts/check-rules-index.mjs` | `AGENTS.md` 索引與磁碟實體一致性、frontmatter 解析 |
| 頁面規格 | `scripts/check-page-specs.mjs` | 路由表 ↔ 頁面規格 ↔ Payload collection 三方對應 |
| MCP 呼叫 | `scripts/check-mcp-calls.mjs` | `CallMcpTool` 是否包住 pre-listed server |
| 埠號一致性 | `scripts/check-dev-ports.mjs` | 埠號在事實來源與各消費檔案間一致，且已接線 |

`scripts/check-all.mjs` 是 orchestrator，一次跑完全部並把結果
整理成 PASS / FAIL / SKIP。

MCP 呼叫與埠號一致性這兩支 gate 的存在理由見下一節。

### 4.1 對比門檻分兩級

正文對比 4.5:1，非文字元件邊界 3:1（WCAG 1.4.11）。

`MASTER.md` 把 `--sumi-600` 與 `--border-on-light` 標為「髮絲邊框」，
這兩支 token 是**裝飾性分隔線**而非元件邊界，3:1 不適用。
腳本從 `MASTER.md` 的用途欄位讀出這個標記，不另外硬編碼一份名單——
否則兩處會漂移。

### 5. 索引與磁碟的一致性必須自動驗證

SAOME-REBUILD 曾發生 spec-kit merge 誤刪 12 條 rules，已寫入 `AGENTS.md`
的引用路徑全部失效，下個 session 引用不到規則而重複犯錯。

教訓不寫成備忘錄，寫成 `scripts/check-rules-index.mjs`：

- 磁碟上每個 rule 與 skill 都必須出現在 `AGENTS.md` 索引表中
- 索引表列出的每個路徑都必須在磁碟上存在
- 規則與 skill 內引用的 repo 路徑都必須存在
- 每個 rule 與 skill 的 frontmatter 必須能解析，且有 `description`
  與 `alwaysApply`／`globs` 其中之一——三者皆無的 rule 永遠不會載入

最後一項是「索引一致但永遠不載入」的防線。檔案在磁碟上、也在索引表上，
卻因為 frontmatter 缺欄位而從未被 Cursor 讀取過，
這是索引一致性檢查單獨看不出來的失效模式。

違規 exit code 1，與另外幾支 gate 同一套約定。

### 6. MCP 呼叫模式也要能靜態檢查

同一個專案曾兩次發生 `MCP descriptor not found`：agent 把 pre-listed 的
MCP 工具包進 `CallMcpTool` 呼叫，而 `CallMcpTool` 走 runtime dispatch，
不知道 `<mcp_meta_tools>` 已有的 descriptor。

`scripts/check-mcp-calls.mjs` 把這件事變成 grep。

### 7. 工作期紀錄的路徑分工

| 資料夾 | 層級 | 命名 | 內容 |
|---|---|---|---|
| `runs/decisions/` | 單次任務 | `YYYY-MM-DD-<topic>.md` | 三段式：背景 / 選項與決定 / 影響 |
| `runs/feedback/` | 單次 session | `YYYYMMDD-<topic>.md` | 四段式：背景 / 根因 / 修法 / 學習 |
| `runs/DEV/` | 單次 session | `<MM>-YYYY/<DD>-dev.md` | 三段式：做了什麼 / 驗證輸出 / 留下的問題 |
| `decideLogs/` | 專案層 | `0X-<topic>.md` | 架構決策，長期有效 |

判準：**只對這個任務有效** → `runs/`；**會改變專案長期架構** → `decideLogs/`。

`runs/DEV/` 與 `runs/feedback/` 同一個 session 通常都要寫：
前者是「發生了什麼」，後者是「學到什麼」。

---

## 理由

### 為什麼需要規則層

決策文件是給**人**讀的，規則檔是給**Agent** 讀的。兩者用途不同：

- 決策文件記錄「為什麼這樣決定」，需要保留理由與取捨
- 規則檔只記「不能怎樣做」，要短、要可執行、能被自動觸發

沒有規則層的話，下次開工時 Agent 讀不到「朱色只能用在五處」、
「深藍不可放墨底」、「Edge runtime 不支援」這些會直接造成錯誤的約束，
只能靠人每次重述。文件已經寫得很完整，缺的是**讓 Agent 自動取得**的管道。

### 為什麼要拆兩層而不是只寫 AGENTS.md

依 Cursor 官方文件的機制差異：

| 機制 | Agents Window | Terminal UI |
|---|---|---|
| `.cursor/rules/*.mdc` | 讀取 | **不讀取** |
| `.cursor/rules/*.md` | **忽略**（無 frontmatter） | 讀取 |
| `AGENTS.md` | 讀取 | 讀取 |

只用 `.mdc` 會在 Terminal UI 失效；只用 `AGENTS.md` 則所有分域細節都會
塞進每個 session 的 context，成本過高。

因此採**兩層並存**：

- `AGENTS.md` 收錄**所有紅線**（色彩階層、效能、平台、內容安全），
  加上文件索引與工作流程，確保在兩種介面都不失效
- `.mdc` 承載**分域細節**（禁用組合表、陷阱對照表、檢查清單），
  只在相關檔案進入 context 時才載入

重複是刻意的：紅線在兩處都有，以確保介面無死角。

### 為什麼 rules 與 skills 分開

兩者載入時機不同：

- **rule** 是約束（「不可用 `box-shadow`」），觸發條件是檔案路徑或全域
- **skill** 是程序（「怎麼做一個 spec」），觸發條件是任務情境

把程序塞進 rule 會讓 rule 變長且在無關情境被載入；把約束塞進 skill
則失去自動掛載的能力。三個 skill 各自對應一條常駐 rule
（`040` 分流、`042` 驗證、`043` gate），互相參照。

### 為什麼規則要引用既有文件而非複製內容

Cursor 官方建議「引用檔案而非複製內容，避免過期」。若把 `MASTER.md`
的色票整份抄進 `.mdc`，往後調色就會出現兩份不一致的來源。

因此規則檔的寫法是：

- **可執行的規則**寫在規則檔（階階限制、白名單、禁用組合）
- **理由與取捨**引用 `design-system/DECISIONS.md` 的 UX 編號
- **數值表**引用 `design-system/MASTER.md` 的章節

`010-visual-system.mdc` 的第一節以「決策 → 可執行規則」對照表呈現，
每條都能追溯到 `UX-0xx`，方便日後驗證規則是否過期。

### 為什麼 P0 是規則與規格而不是寫程式

因為規格尚未落地成 token 與元件時就先寫規則，規則本身沒有對照物可驗證。
順序反過來：先建立規格（`design-system/`），再讓規則引用規格。

### 為什麼每階段要求「能在本機跑起來」

只做 code review 會漏掉「動畫沒有 cleanup」「reduced-motion 沒接上」
這類只有執行才會暴露的問題。動效密集的站尤其如此。

### 為什麼動效不做單元測試

動畫的正確性取決於視覺結果與瀏覽器行為。單元測試只能驗證
「呼叫了哪些 API」，驗不到「看起來對不對」。硬寫測試只會產出
對毫無意義的 mock 斷言。

這類改動的驗證方式：視覺回歸（Playwright 截圖比對，P4 建置）＋人工驗收，
commit 記錄截圖證據。其餘可靜態掃描的部分（`renderer.dispose()`、
`cancelAnimationFrame()`、reduced-motion 分支存在）仍可自動檢查。

---

## 已確認的技術事實

### Cursor 規則機制（依 2026-12 官方文件）

- 專案規則放在 `.cursor/rules`，副檔名**必須**是 `.mdc`，
  純 `.md` 因缺少 frontmatter 會被忽略
- 四種啟動模式由 `alwaysApply` / `description` / `globs` 三欄組合決定：
  - `alwaysApply: true` → 每次都載入，忽略 globs 與 description
  - `alwaysApply: false` + `globs` → 檔案符合時自動掛載
  - `alwaysApply: false` + `description` → 由 Agent 依相關性判斷
  - 兩者皆無 → 僅在被 `@` 提及時套用
- 支援巢狀 `AGENTS.md`（子目錄的會與父層合併，更具體者優先），
  本專案預留 `apps/demos/AGENTS.md` 於 P4 建立
- 建議規則檔維持 500 行以內，並以 `@path` 引用其他檔案

### 既有決策與規則的對應關係

| 來源 | 條數 | 落到哪裡 |
|---|---|---|
| `design-system/DECISIONS.md` UX-001~019 | 19 | `010-visual-system.mdc`（主要）、`AGENTS.md` 紅線 |
| `decideLogs/01-deployment.md` | 1 | `020-cloudflare-platform.mdc`、`AGENTS.md` 4.3 |
| `decideLogs/02-tech-stack.md` | 1 | `030-workflow-conventions.mdc`、`010` 的 GSAP 寫法 |
| `decideLogs/03-site-layout.md` | 1 | `AGENTS.md` 4.4（無表單、無付款資訊） |
| `decideLogs/04-visual-design.md` | 1 | `010-visual-system.mdc` 的依據、`043` 的 gate 規則 |

**沒有任何規則是憑空新增的設計判斷**，全部可追溯到既有決策。

---

## 取捨

- **放棄「所有內容都在 AGENTS.md」** → 每個 session 都載入全部細節，
  context 成本高且噪音大。改採分層後，`.mdc` 只在相關時載入。
  代價是紅線必須在兩處重複維護，有過期風險。
- **放棄「只寫 `.mdc` 不寫 AGENTS.md」** → Terminal UI 完全失效。
  代價是兩層內容要對齊，靠本文件的對應關係表維護。
- **放棄在規則檔內嵌 token 定義** → 避免與 `MASTER.md` 產生雙重來源。
  代價是 Agent 必須額外讀 `MASTER.md` 才能拿到數值。
- **放棄為每個 UX 決策各開一份 `.mdc`** → 19 份規則檔難以維護，
  且觸發範圍重疊會同時載入。改按「視覺／平台／流程／方法論」四個領域切分。
- **放棄移植 SAOME-REBUILD 的全部 40+ 條規則** → 其中認證、金流、
  多租戶、Postgres migration 對單人作品集是無用規則，
  只移植可轉移的機制（四級分流、SDD 紀律、MCP 呼叫模式、
  索引一致性驗證）。
- **放棄引入 spec-kit** → 工具鏈重量（設定檔、manifest、10 個 skill 檔、
  版本相容性管理）大於紀律本身的價值。自建 `specs/` 保留紀律。
- **放棄引入風格挑選流程（ui-ux-pro-max 式）** → 視覺方向已定案，
  需要的是把紅線變成可跑的 gate，不是重新評估風格。

