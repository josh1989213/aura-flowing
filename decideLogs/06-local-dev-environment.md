# 決策 06：本機開發環境

**狀態**：已定案
**決策日期**：2026-12-06
**對應實作**：[`.cursor/rules/045-local-dev.mdc`](../.cursor/rules/045-local-dev.mdc)、[`.cursor/skills/aura-dev-servers/SKILL.md`](../.cursor/skills/aura-dev-servers/SKILL.md)、[`scripts/dev-servers.ps1`](../scripts/dev-servers.ps1)、[`scripts/check-dev-ports.mjs`](../scripts/check-dev-ports.mjs)

---

## 決策內容

本機固定兩個開發伺服器，各自佔用一個固定埠號，兩者同時常駐。

<!-- ports:source -->
```yaml
frontend_port: 5174
backend_port: 8789
git_remote: https://github.com/josh1989213/aura-flowing.git
git_branch: main
cf_account_name: aura-flowing
cf_account_id: cd7b540f1629801932098c2f55cc372c
```

### 埠號對照

| 角色 | 指令 | 埠號 | 對外網址 |
|---|---|---|---|
| 前端 | `next dev -p 5174` | **5174** | http://localhost:5174 |
| 後端 | `wrangler dev --port 8789` | **8789** | http://localhost:8789 |

**這份 `yaml` 區塊是埠號與遠端資訊的唯一機讀來源。**
`scripts/check-dev-ports.mjs` 從這裡解析期望值，再逐一驗證下游文件與腳本
有沒有跟上。任何下游檔案寫了別的埠號，gate 就會 fail。

### 為什麼是這兩個數字

| 工具 | 預設埠號 | 本專案 | 覆寫方式 |
|---|---|---|---|
| Next.js `next dev` | 3000 | 5174 | `next dev -p 5174` |
| Wrangler `wrangler dev` | 8787 | 8789 | `wrangler dev --port 8789` |

**刻意避開 SAOME-REBUILD 使用的 5173 與 8787**，讓兩個專案可以在同一台
Windows 機器上同時開著，不必互相搶埠號。

### 開機方式

```bash
# 後端（Workers runtime，綁定 D1 / R2）
cd apps/web && npx wrangler dev --port 8789

# 前端（Next.js，含 Payload API）
cd apps/web && npx next dev -p 5174
```

`wrangler.jsonc` 另需寫入 `dev.port: 8789`，讓 `opennextjs-cloudflare preview`
（底層仍是 wrangler dev）也落在 8789，不會與前端撞埠。

### 本機 vs 遠端綁定

| 模式 | 指令 | D1 / R2 資料來源 |
|---|---|---|
| 本機模擬 | `wrangler dev --port 8789`（預設） | 本機模擬，內容為空 |
| 遠端綁定 | 開啟 `experimental_remote: true` | 帳號上的真實資源 |
| Edge 預覽 | `wrangler dev --port 8789 --remote` | 真實資源，跑在 Cloudflare edge |

`next dev` 要拿到遠端 D1 / R2，`next.config` 需呼叫
`initOpenNextCloudflareForDev({ remoteBindings: true })`（頂層參數；
`@opennextjs/cloudflare@1.21` 不支援 `experimental` 區塊）。

### GitHub 遠端

| 項目 | 值 |
|---|---|
| Remote | https://github.com/josh1989213/aura-flowing.git |
| 分支 | `main` |
| 擁有者 | josh1989213 |
| 可見性 | public |

### Cloudflare 帳號

| 項目 | 值 |
|---|---|
| 帳號名稱 | `aura-flowing` |
| Account ID | `cd7b540f1629801932098c2f55cc372c` |
| 登入身分 | josh1989213@gmail.com |

**同一組 MCP 憑證可以存取多個 Cloudflare 帳號**（`aura-flowing` 與 `SAOME`）。
因此所有 `cloudflare-api` / `cloudflare-bindings` 工具呼叫都**必須**顯式帶
`account_id`，否則會退回錯誤訊息並列出所有可選帳號。

### Google Analytics 現況

| 項目 | 值 |
|---|---|
| GA4 帳戶 | `accounts/421730836`（aura-flowing）|
| GA4 屬性 | `properties/571245010`（Aura flowing）|
| 串流 ID | `16604756273` |
| 評估 ID | `G-HZ51KES3PW` |
| GTM 容器 | `GTM-NVB6SQF5` |
| GCP 專案 | `aura-flowing`（編號 441231467693）|

**串流 ID 不是屬性 ID。** `run_report`、`get_property_details` 這類
`analytics-mcp` 工具要的是 `properties/571245010` 的數字部分；傳串流 ID 會回
`403 User does not have sufficient permissions`。

MCP 憑證是使用者 OAuth 的 ADC 檔 `~/.cursor/ga-adc.json`
（`analytics-mcp` 在 `~/.cursor/mcp.json`）。憑證失效時重跑
`node scripts/ga-mcp-login.cjs <client_secret.json>` 重新授權。

---

## 理由

### 為什麼要固定埠號

同一台機器上同時有 SAOME-REBUILD（5173 / 8787）與本專案。
若沿用工具預設值，兩邊都會想開 3000 或 8787，結果是：

- 後啟動的那個伺服器搶不到埠號，錯誤訊息指向「埠號已被使用」，
  真正原因卻是「你同時開了兩個專案」，排查成本高
- 瀏覽器分頁與本機工具（Playwright、curl、Payload seed 腳本）
  全部得記住「哪個專案用哪個埠號」

固定埠號加上集中式的開機腳本，埠號變成專案事實而不是每次的記憶題。

### 為什麼要做成「單一事實來源 + gate」

本專案已經吃過一次「宣告了卻沒接線」的虧：
`check-contrast.mjs` 裡的 `NON_TEXT_MIN` 宣告了兩輪卻從未被接線，
`void NON_TEXT_MIN;` 讓 lint 乾淨、檔案看起來完全正常，
結果「元件邊界 < 3:1 即 fail」從未生效。
記錄在 [`runs/feedback/20261206-declared-but-unwired-thresholds.md`](../runs/feedback/20261206-declared-but-unwired-thresholds.md)。

埠號是同一類的東西：寫在文件裡不算數，**腳本真的把 `--port 8789` 傳出去才算數**。
所以 `scripts/check-dev-ports.mjs` 檢查的不是「文件有沒有提到 8789」，
而是「`scripts/dev-servers.ps1` 的啟動參數裡有沒有 `--port 8789`」。

### 為什麼文件分工成三層

沿用 `decideLogs/05-agent-rules.md` 已定案的架構：

| 層 | 檔案 | 內容 |
|---|---|---|
| 事實 | 本檔 | 埠號、遠端、帳號、為什麼這樣選 |
| 約束 | `.cursor/rules/045-local-dev.mdc` | 不能怎樣做（可執行、短、會被自動載入） |
| 程序 | `.cursor/skills/aura-dev-servers/SKILL.md` | 怎麼做（只在真的要開伺服器時載入） |

同一件事不會在三處各寫一份完整內容，否則改一處就要改三處。

---

## 已確認的技術事實

### 埠號覆寫方式（2026-12 查證 Cloudflare 官方文件）

- `wrangler dev` 的 `--port` 參數預設 8787，可用 `--port <port>` 覆寫
- Wrangler 設定檔支援 `dev.port`，`wrangler dev` 與 OpenNext 的
  `preview` 都會讀它
- `wrangler dev` 另有 `--inspector-port`（預設 9229），與對外服務埠號不同
- `wrangler pages dev` 的預設埠號是 8788，本專案不用 Pages，無此問題

### MCP 呼叫必須帶 account_id

以 `user-cloudflare-bindings-d1_databases_list` 為例，不帶 `account_id` 時
回傳錯誤並列出兩個可選帳號：

```json
{
  "error": "account_id is required because your credentials can access multiple Cloudflare accounts.",
  "available_accounts": [
    { "id": "cd7b540f1629801932098c2f55cc372c", "name": "aura-flowing" },
    { "id": "b37054989122d58d65ad27681882b470", "name": "SAOME" }
  ]
}
```

**要拿本專案的資源，必須傳 `account_id: "cd7b540f1629801932098c2f55cc372c"`。**

### 2026-12-06 資源現況盤點

以 MCP 查 `aura-flowing` 帳號的實際結果：

| 資源 | 2026-12-06 | 2026-12-17 現況 |
|---|---|---|
| D1 資料庫 | 0 個 | **`aura-flowing`** `247cb291-6f42-4082-8529-e150004a3d67`（34 張表，initial migration 已套用） |
| Workers | 0 個 | **`aura-flowing` 已部署**：https://aura-flowing.com（apex custom domain；選擇性：`/`、`/api/projects`、`/admin` 皆 200），`www.aura-flowing.com` 301 → apex |
| R2 | 尚未啟用（403） | **已啟用**：bucket `aura-flowing`（put / get / delete 已驗證） |
| GitHub repo | 存在，但 repository is empty | `main` 已有 commit；Workers Builds 綁定此 repo，push 即自動建置部署 |
| 本機 git | 尚未 `git init` | 已 `git init`，remote `origin` 指向 `josh1989213/aura-flowing` |

Workers 的 `workers.dev` 子網域是 **`saome`**。`aura-flowing` Worker 的
`workers.dev` 子網域已關閉（`enabled: false`），正式入口是 custom domain
`aura-flowing.com`。`www.aura-flowing.com` 也用 custom domain 綁到同一個
Worker，並由 zone 層 Redirect Rule（`http.host eq "www.aura-flowing.com"`）
301 導向 `https://aura-flowing.com`。`aura-web` 是先前手動部署時誤建的
第二顆 Worker（未綁 GitHub），已刪除。

D1 與 R2 的名稱都是 `aura-flowing`，與 Worker 名稱 `aura-flowing` 相同，
但概念不同：
資源名是帳號層的辨識名，Worker 名是部署單元。binding 由
`apps/web/wrangler.jsonc` 的 `DB` 與 `MEDIA` 指定。

### 共用 `.wrangler/state/v3` 與 Miniflare 無跨行程鎖

`wrangler dev --port 8789`、`initOpenNextCloudflareForDev()` 與
`getPlatformProxy()` 預設都讀 `apps/web/wrangler.jsonc`，並持久化到
`apps/web/.wrangler/state/v3`（`cli.js:224509-224512`）。三者看到同一份
D1 / R2 資料，但 Miniflare 的跨行程共用儲存（`unsafeEnableSharedStorage`）
在 Wrangler 中**未啟用**，兩個 process 同時寫同一份 SQLite 可能 `SQLITE_BUSY`。

因此本機 `seed` / `sync:content` 改走 `getPlatformProxy()` + Payload Local API，
並在 5174／8789 有 listener 時拒絕執行；標準順序是停 dev servers → seed → 重啟。
`next dev` 與 production build 又共用 `apps/web/.next`，故建置也必須在停機狀態進行。
見 [`runs/decisions/2026-12-24-local-seed-via-local-api.md`](../runs/decisions/2026-12-24-local-seed-via-local-api.md)。

### 開機腳本的 Windows 注意事項

- `wrangler` 的登入 token 約 24 小時過期，過期後 `wrangler dev` 會卡在
  `Refreshing preview token...`，需 `npx wrangler logout && npx wrangler login`
- PowerShell 預設 console code page 會把中文輸出成亂碼，
  `.ps1` 開頭必須設 `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`
- `scripts/dev-servers.ps1` 的字串訊息一律使用 ASCII，
  避免 Windows PowerShell 5.1 以 ANSI 解碼 UTF-8 原始檔造成亂碼

---

## 取捨

- **放棄沿用工具預設埠號** → 換來兩專案可在同一台機器並行，
  代價是每個啟動指令都要顯式帶埠號參數（已由開機腳本吸收）
- **放棄只有「文件記錄」不設 gate** → 換來埠號不會在各檔案間漂移，
  代價是多一支 gate 要維護，且改埠號時要同步五處
- **放棄在 P1 之前就啟動伺服器** → 換來規則與腳本在沒有真實 app 的狀態下
  先被驗證過，P1 建立 `apps/` 後直接沿用；代價是本輪腳本只經過靜態檢查，
  尚未實際跑起來（見 dev log 的「留下的問題」）
- **放棄在此文件記載 Cloudflare 資源的建立流程** → 資源建立屬 P1 的工作期決策，
  寫在 `runs/decisions/`；本檔只記帳號 id 與現況
