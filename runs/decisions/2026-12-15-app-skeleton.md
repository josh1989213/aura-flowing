# Decision：應用骨架（P1）的落地選擇

## 背景

P0 只產出規則與規格，專案沒有任何可執行檔案。P1 要建立能跑起來的骨架：
Next.js 主站 + Payload 後台 + D1/R2 binding + 一支 token-only 頁面。
這批工作跨層（Worker runtime、D1 寫入、Payload CLI），依
`040-methodology.mdc` 自動升 L3。實作期間遇到幾個非顯而易見的環境問題，
選擇記錄於此。

## 選項與決定

- **套件管理**：pnpm workspace，根 `package.json` 保留 gate scripts。
- **nodeLinker**：預設 `isolated`（symlink store）→ **決定改 `hoisted`**。
  原因：Windows 未開 Developer Mode 時無法建立 symlink，而 Next 的
  file tracing 會把 `node_modules` 的 symlink 複製進 `.next/standalone`，
  導致 `EPERM: operation not permitted, symlink`。hoisted 是平面複製，
  不需要 symlink。代價是 `node_modules` 體積變大、安裝較慢。
- **Payload CLI 轉譯**：`--use-swc` 需額外安裝 `@swc-node/register` →
  **決定維持預設 tsx**。tsx 執行時把 `apps/web/package.json` 視為 CJS，
  undici 在 CJS 下會拋 `Illegal constructor`（CacheStorage）。
  **決定在 `apps/web/package.json` 加 `"type": "module"`**，讓 tsx 走 ESM。
- **payload.config 的 bindings**：`getCloudflareContext()` 在請求中同步可用；
  CLI（importmap / types / migrate:create）沒有請求上下文 →
  **決定 try/catch 回傳空 bindings**，CLI 命令只讀 schema、不碰 D1/R2。
- **Workers logger**：Payload 預設 pino-pretty 依賴 `fs.write`，Workers 會拋錯 →
  **決定用原生 `pino`（不掛 pretty transport）**，輸出 JSON 給 observability。
- **本機 D1 migration**：Payload 產生 TS migration（`db.run(sql\`...\`)`），
  wrangler 只能套 `.sql`，且 D1 逐句執行時 FK 是開的，而第一支 migration
  先建子表再建父表 → **決定寫 `apps/web/scripts/apply-migration.ts`**：
  擷取 `up()` 的 SQL、以 `node:sqlite` 直寫本機 Miniflare D1（關 FK）、
  並登記 `payload_migrations` batch，讓 Payload 不會重跑。
- **Token gate 豁免**：`tokens.css` 是 hex 的唯一合法來源 →
  **決定 gate 只豁免這一個具名檔案**，並以負向探針驗證其他檔案的 hex 仍被擋。

## 影響

- `pnpm-workspace.yaml`：`nodeLinker: hoisted`、`onlyBuiltDependencies`。
- `apps/web/package.json`：`"type": "module"`、pino 依賴、app scripts。
- `scripts/check-visual-tokens.mjs`：單檔豁免 + 跳過建置產出目錄。
- 後續新增 migration 時，本機套用一律走 `scripts/apply-migration.ts`；
  remote 仍走 `wrangler d1 migrations apply --remote`（需先把 TS migration
  轉成 SQL 或改用 Payload 的 migrate）。
- 已知缺口：`next lint` 在 Next 15.4 邊界未接線，P2 補 eslint 設定。
