---
name: aura-dev-servers
description: 啟動 aura-flowing 的本機開發伺服器（前端 next dev 5174 / 後端 wrangler dev 8789）。當用戶說「開啟」、「啟動」、「重啟」、「開發環境」、「跑起來」、「本機伺服器」或需要排查埠號佔用、wrangler 認證失敗時使用此 skill。
---

# Aura Dev Servers

## 環境架構

```
                    ┌─ http://localhost:5174 ─┐
瀏覽器 ────────────►│  next dev -p 5174       │  ← 前端（Next.js App Router + Payload API）
                    └─────────────────────────┘

                    ┌─ http://localhost:8789 ─┐
測試 / curl ───────►│  wrangler dev --port 8789│  ← 後端（Workers runtime，D1 / R2 bindings）
                    └─────────────────────────┘
```

**這兩個是同一份 app 的兩種執行環境**，不是兩個不同的服務：

| 伺服器 | 跑的是什麼 | 用途 |
|---|---|---|
| 5174 | Next.js dev server | 日常開發，HMR 快，Payload API 可用 |
| 8789 | OpenNext 產物在 Workers runtime | 驗證 Worker runtime 行為、D1 / R2 bindings、部署前預演 |

**Worker runtime 的錯誤只有執行才會暴露**（Payload 的 `fs.write`、
D1 非原子寫入、edge runtime 限制）。只跑 5174 不算驗證過。

## 埠號

| 角色 | 埠號 | 預設值（禁止使用） |
|---|---|---|
| 前端 | **5174** | 3000 |
| 後端 | **8789** | 8787 |

5173 與 8787 是 SAOME-REBUILD 使用的埠號，**本專案一律不得占用**。

## Step 1：重啟開發環境（推薦 wrapper）

```powershell
# 完整重啟（清點 + surgical kill + 啟動 + 健康檢查）
.\scripts\dev-servers.cmd -Restart

# 只看狀態，不動系統
.\scripts\dev-servers.cmd -Status

# 只驗健康，不重啟
.\scripts\dev-servers.cmd -HealthOnly
```

預期輸出：

| Phase | 預期 |
|---|---|
| [1/5] Recon | listener table（含 parent chain）+ wrangler 認證狀態 |
| [2/5] Surgical kill | 列出要殺的 PID 與祖先鏈，非 `-Force` 時要求確認 |
| [3/5] Start backend | `logs/worker.log` + PID 寫入 `.dev.pids.tmp` |
| [4/5] Start frontend | `logs/web.log` + PID 寫入 `.dev.pids.tmp` |
| [5/5] Health check | retry loop，最後 exit 0/1/2/3 |

Exit codes：

| Code | 意義 |
|---|---|
| 0 | 全綠（兩個 listener 都健康） |
| 1 | Backend fail |
| 2 | Frontend fail |
| 3 | 兩個都 fail |
| 64 | 使用者取消確認 |
| 65 | 參數錯誤（`-HealthOnly` 與 `-Status` 互斥同時給） |
| 66 | `apps/web` 尚未建立（P1 未完成） |

## Step 2：Manual Recon

```powershell
# 5174 / 8789 listener
Get-NetTCPConnection -LocalPort 5174,8789 -State Listen |
    Select-Object LocalPort, OwningProcess, State

# 對應 process
Get-CimInstance Win32_Process -Filter "ProcessId=<PID>" |
    Select-Object ProcessId, Name, ParentProcessId, CommandLine

# Wrangler 認證
npx wrangler whoami
```

## Step 3：Surgical Kill

WMI parent walk 範本（殺 leaf PID，但先警告 user 若祖先含 IDE）：

```powershell
function Walk-ParentChain {
    param([int]$StartPid, [int]$MaxDepth = 10)
    $chain = @(); $current = $StartPid; $visited = @{}
    for ($i = 0; $i -lt $MaxDepth; $i++) {
        if ($current -le 0 -or $visited[$current]) { break }
        $visited[$current] = $true
        $info = Get-CimInstance Win32_Process -Filter "ProcessId=$current" -ErrorAction Stop
        $chain += [PSCustomObject]@{ Pid = $info.ProcessId; Name = $info.Name; ParentPid = $info.ParentProcessId }
        $current = [int]$info.ParentProcessId
    }
    $chain
}

$chain = Walk-ParentChain -StartPid <LEAF_PID>
$chain | Format-Table -AutoSize
# 若祖先含 Code.exe / Cursor.exe，先問 user 再殺 leaf
```

## Step 4：Start Backend

```powershell
Start-Process -FilePath "npx.cmd" `
    -ArgumentList "wrangler","dev","--port","8789" `
    -WorkingDirectory "$PSScriptRoot\..\apps\web" `
    -RedirectStandardOutput "$PSScriptRoot\..\logs\worker.log" `
    -RedirectStandardError  "$PSScriptRoot\..\logs\worker.err.log" `
    -WindowStyle Hidden `
    -PassThru | % { $_.Id } | Out-Null
```

## Step 5：Start Frontend

```powershell
Start-Process -FilePath "npx.cmd" `
    -ArgumentList "next","dev","-p","5174" `
    -WorkingDirectory "$PSScriptRoot\..\apps\web" `
    -RedirectStandardOutput "$PSScriptRoot\..\logs\web.log" `
    -RedirectStandardError  "$PSScriptRoot\..\logs\web.err.log" `
    -WindowStyle Hidden `
    -PassThru | % { $_.Id } | Out-Null
```

## Step 6：Health Check

```powershell
$backendOk = $false; $frontendOk = $false
for ($i = 1; $i -le 30; $i++) {
    try {
        $b = Invoke-WebRequest http://127.0.0.1:8789 -UseBasicParsing -TimeoutSec 2
        $backendOk = ($b.StatusCode -ge 200 -and $b.StatusCode -le 499)
    } catch { $backendOk = $false }
    try {
        $f = Invoke-WebRequest http://localhost:5174 -UseBasicParsing -TimeoutSec 2
        $frontendOk = ($f.StatusCode -eq 200)
    } catch { $frontendOk = $false }
    if ($backendOk -and $frontendOk) { break }
    Start-Sleep -Seconds 1
}
```

## 常見錯誤排查

### ECONNREFUSED 127.0.0.1:8789

**原因**：前端先啟動，後端還在啟動中。正常現象，等後端出現
`Ready on http://127.0.0.1:8789` 即可。Health check 的 retry loop 會自動 catch。

### 多個 node.exe 占用埠號

**徵兆**：`netstat -ano | findstr "8789"` 出現多個 PID。

**原因**：先前的 wrangler / next 進程殘留。

**解決**：
- **推薦**：`.\scripts\dev-servers.cmd -Restart`（會自動 surgical kill）
- **Manual fallback**：先 `-Status` 看 parent chain，再對每個 PID 跑
  `Walk-ParentChain` 判斷要不要殺
- **核武 fallback（會誤殺 IDE helper）**：`taskkill /IM node.exe /F`

### 埠號 5173 或 8787 被占用

**原因**：某個程序用了 SAOME-REBUILD 的埠號，或本專案的開機指令漏了
`-p 5174` / `--port 8789`。

**解決**：確認開機指令帶了覆寫參數。`scripts/check-dev-ports.mjs` 會擋掉
「文件與腳本寫了別的埠號」的情況。

### 本機 seed 或 production build 的正確順序

本機 `pnpm --filter web seed` / `sync:content` 走 `getPlatformProxy()` +
Payload Local API，直接寫 `apps/web/.wrangler/state/v3`。Miniflare 未啟用跨行程
共用儲存鎖，且 production build 與 `next dev` 共用 `apps/web/.next`，因此：

```powershell
.\scripts\dev-servers.cmd -Stop
pnpm --filter web seed
# pnpm --filter web build:worker  # 僅在需要本機 worker 預演時，且已受 build-guard.mjs 守衛
.\scripts\dev-servers.cmd -Restart
```

本機 production build 另受 `scripts/build-guard.mjs` 的 5174／8789 listener 守衛：
dev server 開著時會直接以 exit 1 拒絕（`pnpm check:build-guard` 驗證接線）。
**commit / push / 正式站 seed / 遠端部署須由使用者明確下達，agent 確認後代為執行；deploy 一律禁止**（`.cursor/rules/052-release-authority.mdc`）。

若 5174／8789 仍被佔用，seed 會主動以非 0 退出並列出佔用的埠號。
**同時只能跑一個 seed/sync process**：`local-payload.ts` 以
`apps/web/.wrangler/state/v3/.seed.lock` 為行程級鎖；第二個 process 會立即以非 0 退出並列出 holder pid。
crash 後的 stale lock 會自動回收。見 `.cursor/rules/045-local-dev.mdc` 第七之一節。
本機 seed 不需要 `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`；
`SEED_BASE_URL=https://aura-flowing.com` 的正式站 REST seed 不受此限制。
見 `.cursor/rules/045-local-dev.mdc` 第三之一節與 `scripts/check-local-seed.mjs`。

### Runtime Error: Cannot find module './<n>.js'

**徵兆**：`webpack-runtime.js` → `app/icon.svg/route.js` → `pages/_document.js`
報找不到 chunk，或 `Cannot find module './vendor-chunks/lexical.js'`。

**原因**：`.next` 被 production build 與 `next dev` 交錯改寫，或 dev webpack
compiler 在大量 REST 寫入下逾時，使 entry 指向已刪除的 chunk id。

**標準復原**：

```powershell
.\scripts\dev-servers.cmd -Stop
Remove-Item -Recurse -Force apps\web\.next
.\scripts\dev-servers.cmd -Restart
```

復原後先跑一次 `pnpm --filter web seed`（在停止狀態）再重啟，避免再次觸發。
若是 dev server 開著時誤跑 production build，先確認
`pnpm check:build-guard` 仍為 PASS（守衛未被移除）。

### 授權界線

本 skill 只管本機開發伺服器。`git push` 須由使用者明確下達後由 agent 代為執行；
任何 `wrangler deploy`、`pnpm --filter web build:worker` 的正式上線動作一律不由 agent 執行
（見 `.cursor/rules/052-release-authority.mdc`）。

### ECONNRESET（陸續多筆）

**原因**：後端在運行中被終止（crash / token 過期 / 手動關閉）。

**解決**：重啟後端：`-Restart`。

### wrangler "Failed to establish remote session"

```
[ERROR] Failed to establish remote session due to an authentication issue.
```

**原因**：Cloudflare 認證 token 過期（約 24 小時）。

**解決**：

```powershell
npx wrangler logout
npx wrangler login
```

然後重新啟動後端。

### wrangler 一直顯示 "Refreshing preview token..."

**原因**：token 即將過期或已過期，wrangler 持續重試。

**解決**：立即執行 `npx wrangler logout && npx wrangler login` 後重啟後端。

### `apps/web` 不存在

**原因**：P1 專案初始化尚未完成。

**解決**：本專案的伺服器依賴 `apps/web`。在 P1 完成前，只有規則與腳本骨架，
無法實際開機。這是預期狀態，不是錯誤。

## Wrangler 認證管理

```powershell
# 檢查狀態
npx wrangler whoami

# 更新認證
npx wrangler logout
npx wrangler login
```

**長時間開發建議**：Wrangler token 約 24 小時過期，隔天開機失敗通常就是這個原因。
前端可以一直運行，後端重啟後前端會自動恢復連線。

## PowerShell Console Encoding（MANDATORY）

Windows PowerShell 預設 console 是 CP950，`Write-Host "啟動中"` 會切成亂碼
（實測 `LastWriteTime` 欄變 `W`）。

任何新的 `.ps1` 開頭**必須**加：

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null
```

**`.ps1` 內的字串訊息一律用 ASCII。**
Windows PowerShell 5.1 讀 `.ps1` 原始檔時會用 ANSI 解碼，
即使檔案本身是 UTF-8，中文字串仍會變亂碼。
中文說明放在本 skill 與 `decideLogs/06-local-dev-environment.md`，
不要放進腳本字串。

## 寫檔紀律

本專案在 Windows + PowerShell 環境，**一律用 Cursor `Write` / `StrReplace`
工具**建立與修改檔案。禁止 `Set-Content` / `Out-File` / `Add-Content` /
here-string / pipeline 重導寫檔。

讀檔可用 PowerShell，但印非 ASCII 內容改用：

```
node -e "console.log(require('fs').readFileSync(p,'utf8'))"
```

## Quick Copy

### 推薦（完整重啟）

```powershell
.\scripts\dev-servers.cmd -Restart
```

### 只看狀態

```powershell
.\scripts\dev-servers.cmd -Status
```

### 只驗健康

```powershell
.\scripts\dev-servers.cmd -HealthOnly
```

### Manual fallback（無 wrapper 環境）

```powershell
# kill
Get-NetTCPConnection -LocalPort 5174,8789 -State Listen |
    ForEach-Object { taskkill /PID $_.OwningProcess /F }

# start
cd apps/web; npx wrangler dev --port 8789 &
cd apps/web; npx next dev -p 5174 &

# verify
curl http://127.0.0.1:8789 ; curl http://localhost:5174
```

## 參照

- `decideLogs/06-local-dev-environment.md` — 埠號與帳號的事實來源
- `.cursor/rules/045-local-dev.mdc` — 本機開發環境約束
- `.cursor/rules/042-verification.mdc` — 完工前驗證
