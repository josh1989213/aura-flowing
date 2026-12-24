# Decision：本機 seed 行程級鎖守衛

## 背景

`assertDevServersStopped()` 只檢查 5174 / 8789 是否有 process 監聽，不檢查
另一個 seed process 是否正在執行。Miniflare 未啟用 `unsafeEnableSharedStorage`，
兩個 process 各自打開同一份 SQLite，會 `SQLITE_BUSY` 或寫出半成品。

## 選項與決定

- 選項 A：用 `proper-lockfile` 等第三方套件做檔案鎖。**決定：不採用**。
  理由：引入依賴、Windows 相容性不確定、gate 需額外 mock。
- 選項 B：用 Node 內建 `fs.openSync(path, 'wx')` 原子性建立鎖檔，含 stale-lock
  回收。**決定：採用**。
  理由：零依賴、Windows 可用、與 D1/R2 state 同目錄 lifecycle 一致。

## 影響

- `apps/web/scripts/local-payload.ts` 新增 `acquireSeedLock()` / `releaseSeedLock()`。
- `createLocalPayload()` 在 `getPlatformProxy` 前取得鎖，`dispose()` 釋放。
- `scripts/check-local-seed.mjs` 新增 5 項檢查；`probe-local-seed.mjs` 新增 2 個 probe。
- Rule 045、aura-dev-servers、aura-blog-post、AGENTS.md 同步更新。
- 本機 seed 同時只能跑一個 process；切片用 `SYNC_ONLY_INSPIRATION=<slug>`。