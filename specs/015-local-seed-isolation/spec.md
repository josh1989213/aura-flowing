# Spec 015：本機 seed 與開發伺服器隔離

**狀態**：實作中
**任務級距**：L3 Heavy

## 背景

本機重複執行 `pnpm --filter web seed` 會把 `next dev`（:5174）弄壞，出現
`Runtime Error: Cannot find module './7496.js'`，必須重啟或重建開發伺服器。
Seed 是純 Node 行程，目前透過 HTTP REST 把 80+ 次寫入打進 :5174，
所有請求都要經過 Next.js 的 webpack dev compiler；同時 Payload 與
OpenNext 的本地綁定初始化又會讀寫同一份 `.wrangler/state/v3`。
Windows 檔案系統在高頻 compile + 寫入下發生逾時，webpack chunk manifest
與磁碟上的 chunk 檔案失去同步。

## 使用者情境

- 身分：在本機開發 aura-flowing 的開發者。
- 情境：修改了 `content/` 下的文章、作品或封面，想把內容同步進本機 CMS 並在瀏覽器目視。
- 預期：重複執行 seed 不會損壞開發伺服器，不需要手動清 `.next` 或重啟；
  本機看到的資料與 dev server 看到的資料一致。
- 另一情境：文章寫好後要發佈到正式站 `aura-flowing.com`，沿用既有 REST 流程，
  不受本機改動影響。

## 功能需求

- **FR-001**：本機 seed／sync 必须能在**沒有任何開發伺服器執行**的狀態下完成，
  直接寫入本機 D1 與 R2，不經由 HTTP 伺服器。
- **FR-002**：本機 seed／sync 在 5174 或 8789 有 process 監聽時必須拒絕執行，
  明確告知先停止 dev servers，不得嘗試寫入。
- **FR-003**：本機 seed／sync 必须維持既有語意：依 slug／filename idempotent upsert、
  中英文雙語寫入、localized 陣列列固定 `-zh` id、
  `SYNC_SECTIONS`／`SYNC_ONLY_INSPIRATION` 篩選、
  `SEED_EMAIL`／`SEED_WHATSAPP` 未帶入時不覆蓋聯絡資訊。
- **FR-004**：當 `SEED_BASE_URL` 指向遠端 HTTPS 站台時必須維持既有 REST 流程，
  正式站發佈行為不變。
- **FR-005**：本機 seed 不得觸發 webpack dev compiler 重編，也不得改動 `.next`。
- **FR-006**：必須有可執行的自動檢查，防止本機 seed 走回 :5174、防止 config binding
  未接線、防止並行保護被移除；並接進既有 `pnpm check`。

## 成功標準

- 在 dev servers 停止的狀態下，連續執行本機 seed 三次，每次皆成功，
  產生的文件與媒體數量不重複，且無 503／逾時。
- 三次 seed 後啟動 dev servers，首頁、文章頁、中文文章頁皆回 200，
  開發伺服器日誌中沒有 `Cannot find module` 或 chunk 缺失錯誤。
- 在 dev servers 執行時嘗試本機 seed，會立刻以非 0 退出並印出明確原因，
  且 dev servers 維持健康。
- 新增的 gate 對合規輸入回 0、對任一違規輸入回非 0 並指明原因。

## 假設與邊界

- 本機 D1／R2 的持久化目錄是 `apps/web/.wrangler/state/v3`，
  與 `wrangler dev --port 8789`、`initOpenNextCloudflareForDev()` 共用。
- Miniflare 未啟用跨行程共用儲存鎖，因此本機 seed 與 dev servers 不可並行；
  此限制由 FR-002 強制。
- 正式站 REST seed／部署流程不在本次範圍內，不寫入正式站資料。
- 不新增 rule 或 skill 檔案，只更新既有規範與索引。

## 驗收方式

- `pnpm typecheck`、`pnpm lint`、`pnpm test`
- `pnpm check`（含新增 `check:local-seed`、`check:rules`、`check:ports`）
- 手動端到端：停 dev servers → 連跑 3 次 `pnpm --filter web seed` →
  `pnpm --filter web sync:content` → 重啟 dev servers → 目視頁面與日誌
- 負向探針：dev server 開著時跑本機 seed，確認非 0 退出且命中並行保護
