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

（見本次 session 最終驗證截錄）

## 留下的問題

- 正式站 REST seed 流程未在本輪實際寫入驗證（僅確認分流）
