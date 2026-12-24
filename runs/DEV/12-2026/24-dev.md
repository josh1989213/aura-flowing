# Dev Log — 2026-12-24

## 做了什麼

- 新增 `specs/015-local-seed-isolation/{spec,plan,tasks}.md`、
  `runs/decisions/2026-12-24-local-seed-via-local-api.md`、
  `runs/feedback/20261224-seed-breaks-dev-webpack.md`
- `apps/web/payload.config.ts`：抽出 `buildPayloadConfig(bindings)`，
  關閉 `admin.importMap.autoGenerate` 與 `typescript.autoGenerate`
- 新增 `apps/web/scripts/local-payload.ts`（dev port 守衛 + `getPlatformProxy` +
  `getPayload` + dispose）、`apps/web/scripts/local-client.ts`（Local API 版 sync）
  與 `local-client.test.ts`（6 tests）
- `apps/web/scripts/seed.ts`、`sync-content.ts`：本機走 Local API，
  `SEED_BASE_URL` 走 REST；`sync-core.ts` 路徑解析改為 `fileURLToPath` 相容 Vitest
- 新增 `scripts/check-local-seed.mjs`、`scripts/probe-local-seed.mjs`，
  接進 `scripts/check-all.mjs` 與 `package.json` 的 `check:local-seed`
- 更新 `.cursor/rules/045-local-dev.mdc`、`.cursor/rules/046-content-publishing.mdc`、
  `.cursor/skills/aura-dev-servers/SKILL.md`、`aura-blog-post/SKILL.md`、
  `aura-inspiration-post/SKILL.md`、`AGENTS.md`、`decideLogs/06-local-dev-environment.md`

## 驗證輸出

- `pnpm typecheck`: exit 0
- `pnpm lint`: exit 0（1 預存 warning：`ConsentBanner.test.tsx` 未使用 `vi`）
- `pnpm test`: exit 0，31 files / 220 tests passed（含新增 `scripts/local-client.test.ts` 6 tests）
- `pnpm check`: exit 0，7 gates 全綠（contrast / tokens / rules / pages / mcp / ports / local-seed）
- `node scripts/probe-local-seed.mjs`: exit 0，4 個負向探針皆 fail 且命中預期原因
- 本機 seed 連跑 3 次 + `sync:content`: 全數 exit 0，
  `Synced 5 projects, 8 posts and 2 inspirations ... local D1/R2 (getPlatformProxy + Local API)`
- listener 守衛：dev servers 開著時跑 seed → exit 1，命中
  `Local seed cannot run while dev server(s) listen on port(s) 5174, 8789`
- `.\scripts\dev-servers.cmd -Restart`: exit 0，前後端 health check True；
  `/`、`/works`、`/blog`、`/about`、`/contact`、`/inspiration`、
  `/blog/ink-ring-to-seal`、`/zh-TW/blog/ink-ring-to-seal` 等皆 200；
  `logs/web.err.log` 無 `Cannot find module`

## 留下的問題

- 正式站 REST seed 流程未在本輪實際寫入驗證（僅確認分流與 gate）
- 首次啟動 dev server 時 `logs/web.err.log` 出現一次性 `/en` 的
  `Unexpected end of JSON input` 與 `clientReferenceManifest` 警告，
  隨後所有頁面 200 且日誌未再增長；與 seed 無關（seed 執行時 dev server 已停止）
