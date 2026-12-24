# Feedback：本機 seed 弄壞 next dev webpack chunk

## 背景

反覆跑 `pnpm --filter web seed` 後，`next dev`（:5174）報
`Runtime Error: Cannot find module './7496.js'`，require stack 從
`.next/server/webpack-runtime.js` → `app/icon.svg/route.js` → `pages/_document.js`。
日誌另有 `Request timed out after 3000ms`、`SyntaxError: Unexpected end of JSON input`、
`Cannot find module './vendor-chunks/lexical.js'`。

## 根因

Seed 是純 Node 行程，取不到 Wrangler 本地 D1／R2 bindings，因此走 :5174 REST API。
80+ 次連續寫入打進 Next.js dev webpack compiler，觸發大量 recompile；
Payload 初始化（`admin.importMap.autoGenerate`）與 Windows 檔案系統加劇負載，
compile 逾時後 `.next/server/` 的 entry 指向已被清掉的 chunk id。
此外 production build 與 `next dev` 共用 `.next`、兩個行程寫同一份
`.wrangler/state/v3` SQLite 無跨行程鎖，都是同源風險。

## 修法

在 `payload.config.ts` 抽出 `buildPayloadConfig(env)`；本機 seed 改用
`getPlatformProxy()` + Payload Local API 直接寫本機 D1／R2，
並在 5174／8789 有 listener 時拒絕執行；`SEED_BASE_URL=https://` 維持 REST。
新增 `scripts/check-local-seed.mjs` gate，更新 045／046、三個 skills 與 `AGENTS.md`。

## 學習

「純 Node 腳本需要本機 D1／R2」不等於「要打 dev server 的 HTTP API」。
先用 `getPlatformProxy` 拿 bindings，再走 Local API，可完全避開 bundler。
凡是寫在文件裡的禁止事項，都要有 listener 守衛或 gate 接線，
避免重蹈 `runs/feedback/20261206-declared-but-unwired-thresholds.md`。
