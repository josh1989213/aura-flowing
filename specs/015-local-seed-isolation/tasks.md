# Tasks：本機 seed 與開發伺服器隔離

- [x] T01 寫 `specs/015-local-seed-isolation/spec.md`、`plan.md`、`tasks.md`；驗收：三檔存在且符合 `specs/README.md` 段落規範
- [x] T02 寫 `runs/decisions/2026-12-24-local-seed-via-local-api.md` 與 `runs/feedback/20261224-seed-breaks-dev-webpack.md`；驗收：三段式／四段式齊全
- [x] T03 重構 `apps/web/payload.config.ts` 匯出 `buildPayloadConfig(env)`，關掉 `importMap.autoGenerate` 與 `typescript.autoGenerate`；驗收：`pnpm typecheck` exit 0
- [x] T04 寫 `apps/web/scripts/local-payload.ts`（port 守衛 + getPlatformProxy + getPayload + cleanup）；驗收：`pnpm typecheck` exit 0，dev server 開著時 exit 1
- [x] T05 寫 `apps/web/scripts/local-client.ts` 與 `local-client.test.ts`，先 RED 後 GREEN；驗收：`pnpm test` 全綠
- [x] T06 改 `seed.ts` 與 `sync-content.ts` 分流本機／遠端；驗收：`pnpm typecheck` exit 0，`SEED_BASE_URL=https://` 仍走 REST
- [x] T07 新增 `scripts/check-local-seed.mjs` 並接進 `check-all.mjs` 與 `package.json`；驗收：合規 0 違規，負向探針 fail 且原因正確
- [x] T08 更新 rules / skills / AGENTS.md / decideLogs / dev log；驗收：`pnpm check:rules`、`pnpm check:ports` exit 0
- [x] T09 跑全部驗證（`typecheck`、`lint`、`test`、`check`）與 3 次本機 seed 端到端、dev server 健康檢查；驗收：全綠且無 `Cannot find module`
