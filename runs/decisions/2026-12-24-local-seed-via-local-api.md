# Decision：本機 seed 改走 getPlatformProxy + Payload Local API

## 背景

`pnpm --filter web seed` 反覆把 `next dev`（:5174）弄壞，
報 `Runtime Error: Cannot find module './7496.js'`，必須重建開發伺服器。
根因是 seed 是純 Node 行程，看不到 Wrangler 的本地 D1／R2 bindings，
因此改打 :5174 的 REST API：80+ 次寫入全數觸發 Next.js webpack dev compiler
recompile，加上 Payload 初始化，在 Windows 檔案系統上造成 compile 逾時、
chunk manifest 與磁碟不同步。混用 production build 與 dev 共用 `.next` 會加劇。

## 選項與決定

- 選項 A：只補文件，禁止 dev server 開著時跑 seed。
  風險：agent 或開發者仍會踩到，沒有技術性隔離。
- 選項 B：本機 seed 改打 `:8789`（OpenNext Worker）。
  仍須先有完整 `build:worker` 產物，且與 `wrangler dev` 共用 SQLite 無鎖。
- 選項 C：在 `payload.config.ts` 關掉 `admin.importMap.autoGenerate`。
  只切斷一條觸發，80+ 次 REST 寫入仍壓迫 webpack dev compiler。
- **決定**：選項 D，本機 seed 在獨立 Node process 用
  `getPlatformProxy()` 取得本機 D1／R2 bindings，改呼叫 Payload Local API；
  並在 5174／8789 有 listener 時拒絕執行。理由：徹底移除 HTTP／webpack／
  OpenNext 層，與 dev servers 完全隔離，且與 `wrangler dev` 共享同一份
  `apps/web/.wrangler/state/v3` 資料。正式站 `SEED_BASE_URL=https://` 維持 REST。

## 影響

- `payload.config.ts` 需匯出 `buildPayloadConfig(env)` factory；預設匯出維持不變。
- 新增 `scripts/local-payload.ts`、`scripts/local-client.ts`、`scripts/check-local-seed.mjs`。
- `.cursor/rules/045-local-dev.mdc`、`.cursor/rules/046-content-publishing.mdc`
  與三個 skills 需改寫本機 seed／建置順序；`AGENTS.md` 同步紅線與 gate 清單。
- 本機 seed 與 dev servers 不可並行（Miniflare `unsafeEnableSharedStorage` 未啟用，
  兩個行程寫同一 SQLite 無協調）；由 listener 守衛強制。
- 正式站 REST seed、部署流程、內容模型與 collections 皆不變。
