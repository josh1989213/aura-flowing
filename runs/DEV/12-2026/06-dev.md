# Dev Log — 2026-12-06

## 做了什麼

執行已核准的 `tdd-sdd-workflow-framework` 計畫。上一輪已建立 8 條 rules、
3 個 skills、`specs/` 骨架與兩支 gate 腳本；本輪補齊計畫中尚未落地的部分。

**新增檔案**

- `scripts/check-rules-index.mjs` — 規則索引與磁碟實體一致性 gate
- `scripts/check-mcp-calls.mjs` — `CallMcpTool` 包 pre-listed server 的靜態檢查
- `scripts/check-all.mjs` — 四支 gate 的 orchestrator
- `package.json` — `pnpm check` 等快捷指令
- `runs/decisions/README.md`、`runs/feedback/README.md`、`runs/DEV/README.md`
- `runs/feedback/20261206-rules-index-drift.md`

**修改檔案**

- `AGENTS.md` — 新增第 0 節「工作方法論」、第 7 節「測試與驗證」、
  第 8 節「規則與技能索引」（含 MCP 決策樹）、第 9 節「檢查指令」；
  原本第 7、8 節整併重編
- `decideLogs/05-agent-rules.md`、`decideLogs/README.md` — 決策內容與索引
- `.cursor/rules/030` / `042` / `043` / `044` — 目錄結構、驗證清單、gate 說明
- `.cursor/skills/aura-self-improvement/SKILL.md` — 補 Step 5 dev log
- `specs/README.md`、`specs/000-template/*` — 驗收指令同步

## 驗證輸出

```
node scripts/check-all.mjs
  PASS  contrast  (MASTER.md 對比表與跨檔配色組合)
  SKIP  tokens    (token 合規掃描) — nothing to check yet
  PASS  rules     (規則索引與磁碟一致性)
  PASS  mcp       (MCP 工具呼叫方式)
  all gates passed    exit 0
```

對比 gate 細項：22 支 token、30 列 MASTER.md 對比值全部重算通過、
5 列 `010-visual-system.mdc` 對比值交叉驗證通過。

規則 gate 細項：8 條 rule + 3 個 skill 全部有可解析的 frontmatter，
15 個索引路徑與磁碟實體一致。

**負向測試（用暫存探針，測完已刪）**

| 探針 | 預期 | 結果 |
|---|---|---|
| 違規 CSS（硬編碼 hex、圓角、陰影、間距、朱色、動畫屬性、z-index） | 8 條規則全命中 | 命中 |
| 合規 CSS（token 化寫法） | 0 違規 | 0 違規 |
| TSX inline style（camelCase） | 4 條規則命中 | 命中 |
| 3:1 非文字門檻（`--sumi-700` 邊框 1.19） | 被擋 | 被擋 |
| 髮絲線（`--border-on-light` 1.25） | 豁免 | 豁免 |
| 壞掉的 rule（無 description、無 globs） | 3 個問題被列出 | 命中 |

## 留下的問題

1. **`check-visual-tokens.mjs` 與 `check-contrast.mjs` 的「跨檔配色組合」檢查
   尚未在真實原始碼上跑過**——`apps/` 還沒建立（屬 P1）。
   兩者目前都以 SKIP 或「no app sources」通過。
2. **Playwright 視覺回歸未實作**，屬 P4 產出，本次只寫流程說明。
3. **git 未初始化**，`Self-improvement:` commit 標記與 pre-commit hook
   掛載要等 P1。
4. **`pnpm typecheck` / `pnpm lint` / `pnpm test` / `pnpm build` 尚無實際執行環境**，
   需 P1 初始化套件管理後才有意義。
5. **對比 gate 的非文字檢查以「同 block 的 background」為基準**。
   若背景由父層繼承而該 block 自身未宣告 `background`，
   該 block 的邊框對比不會被檢查。這是靜態分析的已知限制。

---

# 第二輪 session：本機開發伺服器與工作流事實落地

## 做了什麼

執行已核准的 `local-dev-server-framework` 計畫。把「本機開發伺服器（前端 5174 /
後端 8789）、GitHub 遠端、Cloudflare 帳號與資源現況」寫進既有的四層事實架構，
並新增第五支 gate 守住埠號一致性。

**新增檔案**

- `decideLogs/06-local-dev-environment.md` — 埠號、遠端、帳號的事實來源。
  內含一段 `<!-- ports:source -->` 標記的 `yaml` 區塊，是埠號的唯一機讀來源。
- `.cursor/rules/045-local-dev.mdc` — 埠號不可變更、開機指令、remote bindings、
  wrangler 認證過期、禁止事項。
- `.cursor/skills/aura-dev-servers/SKILL.md` — 啟動 / 重啟 / 狀態 / 健康檢查 /
  排查程序，含 surgical kill 的 parent chain 範本。
- `scripts/dev-servers.ps1` — 單一 PowerShell 控制腳本，參數
  `-Status` / `-HealthOnly` / `-Start` / `-Stop` / `-Restart` / `-Force`。
- `scripts/dev-servers.cmd` — cmd 包裝層。
- `scripts/check-dev-ports.mjs` — 第五支 gate。

**修改檔案**

- `AGENTS.md` — 第 3 節事實來源索引新增 06 一列；第 8 節規則索引新增 045、
  技能索引新增 `aura-dev-servers`；新增 8.3 節「本機開發伺服器」；
  第 9 節檢查指令表新增 `check-dev-ports.mjs`。
- `decideLogs/README.md` — 索引新增 06；規則八份改九份、skills 三份改四份；
  gate 表由四支改五支。
- `scripts/check-all.mjs` — `GATES` 新增 `ports`。
- `package.json` — 新增 `"check:ports"`。
- `.cursor/rules/030-workflow-conventions.mdc` — 目錄結構補 `logs/` 與
  `dev-servers.*`；提交前檢查清單加「改過埠號就跑 `check:ports`」。
- `.cursor/rules/042-verification.mdc` — 驗證指令清單新增 `pnpm check:ports`。
- `scripts/dev-servers.cmd` — 開頭註解補上 5174 / 8789。
- `.cursor/rules/045-local-dev.mdc` — 補 GitHub 遠端章節。

**gate 設計**：`check-dev-ports.mjs` 從 decideLog 的 `yaml` 區塊解析期望值，
然後驗四件事：消費者文件都提到兩個埠號、命令位置沒有第三個埠號、
`dev-servers.ps1` 真的把 `--port` / `-p` 傳給程序、事實（remote、account id）
在 rule 與 AGENTS.md 都找得到。

**第一版 gate 有洞，修正了**：禁止埠號出現在命令位置時，原本用「上下 4 行的
context window」判斷它是不是在講「不要用」。於是把 rule 表格裡的
`next dev -p 5173` 改成 `5174` 以外的值時，gate 竟然 PASS——因為表格標題列
「預設值（禁止使用）」剛好就在上方。改成「同一行」必須含禁止字樣才豁免，
並把埠號匹配補上行號，probe 才會被擋。

## 驗證輸出

```
node scripts/check-all.mjs
  PASS  contrast  (MASTER.md 對比表與跨檔配色組合)
  SKIP  tokens    (token 合規掃描) — nothing to check yet
  PASS  rules     (規則索引與磁碟一致性)
  PASS  mcp       (MCP 工具呼叫方式)
  PASS  ports     (本機埠號一致且已接線)
  all gates passed    exit 0
```

**負向探針（用暫存探針，測完已還原）**

| 探針 | 預期 | 結果 |
|---|---|---|
| `dev-servers.ps1` 的 `$BackendPort` 改成 8788 | 被擋 | 被擋（3 個問題） |
| rule 045 的前端埠號改成 5173 | 被擋 | 被擋（第一版漏掉，修正後命中） |
| `dev-servers.ps1` 的 `-p` 參數改用硬編碼字串 | 被擋 | 被擋（接線檢查） |
| 全部還原 | PASS | PASS |

## 留下的問題

1. **R2 尚未啟用**。`aura-flowing` 帳號的 R2 API 回 403
   `Please enable R2 through the Cloudflare Dashboard`，需人工在後台啟用一次。
   在此之前不能宣稱媒體上傳可用。
2. **D1 與 Workers 都是 0 個**。帳號底下還沒建任何資源，屬 P1 的工作期決策。
3. **GitHub repo 是空的**，本機也還沒 `git init`。
   遠端 `https://github.com/josh1989213/aura-flowing.git` 已確認存在但無 commit。
4. **`apps/` 尚未建立**，所以 `dev-servers.ps1` 只經過靜態檢查，
   還沒有真的啟動過。它對 `apps/web` 不存在的情況會明確報錯並以 exit 66 結束。
5. **`check-dev-ports.mjs` 的「命令位置」判定是啟發式的**。
   它認得 `--port`、`-p`、`localhost:`、`LocalPort` 這些常見寫法；
   換一種沒被收錄的參數寫法（例如 `--listen 5174`）可能掃不到。
6. **Workers Paid 方案是否已啟用仍未確認**，`decideLogs/01-deployment.md`
   已列為 P1 的前置條件。
