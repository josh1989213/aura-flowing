# Dev Log — 2026-12-15

## 做了什麼

執行 Spec 007（應用骨架，P1）：從零建立可執行的 Next.js + Payload + D1/R2 骨架。
任務級距 L3 Heavy（跨層、Worker runtime、D1 寫入）。

**Workspace**

- `pnpm-workspace.yaml`（`apps/web`、`nodeLinker: hoisted`、`onlyBuiltDependencies`）
- `.gitignore`、根 `package.json` 補 app scripts（dev / build / typecheck / db:migrate）

**apps/web**

- Next.js 15.4.11（App Router、TS、Tailwind 4）
- Payload 3.96.0：`@payloadcms/next`、`db-d1-sqlite`、`richtext-lexical`、`storage-r2`
- `@opennextjs/cloudflare` 1.21、wrangler 4.173、vitest、pino
- `next.config.mjs`、`open-next.config.ts`、`wrangler.jsonc`、`public/_headers`、`.dev.vars.example`
- `payload.config.ts`：D1 adapter、R2 plugin、lexical、localization en / zh-TW、pino logger
- collections：`Users`、`Media`（影片 mime + `skipSafeFetch`）、`Posts`、`Projects`
  （含 `industry` / `designConcept` / `cardVideo` / `cardPoster` / `demoKind`）、
  `Categories`、`Tags`；global：`Settings`
- `app/(payload)/…` 路由、`app/(frontend)/…` smoke 頁、`app/tokens.css`
- `migrations/20261214_231346_initial.ts`（含品牌 demo 欄位）、`scripts/apply-migration.ts`

**修改**

- `scripts/check-visual-tokens.mjs`：豁免 `apps/web/app/tokens.css`、跳過建置產出目錄

## 遇到的問題與解法

| 問題 | 原因 | 解法 |
|---|---|---|
| pnpm 忽略 esbuild/sharp/workerd build | pnpm 11 預設不跑未核准的 postinstall | `onlyBuiltDependencies` + `pnpm approve-builds --all` |
| Payload CLI：top-level await 不支援 | config 被 bundle 成 CJS | 移除 top-level await，改用同步 `getCloudflareContext()` |
| Payload CLI：`Illegal constructor`（undici） | tsx 把 `apps/web` 當 CJS | `apps/web/package.json` 加 `"type": "module"` |
| logger 型別不符 | PayloadLogger 是完整 pino Logger | 改用原生 `pino()`，不用手寫物件 |
| wrangler 不套 Payload TS migration | wrangler 只吃 `.sql`；D1 執行時 FK 開啟 | `scripts/apply-migration.ts` 直寫本機 D1 並登記 batch |
| OpenNext build：`EPERM symlink` | Windows 未開 Developer Mode，pnpm isolated store 是 symlink | `nodeLinker: hoisted` |
| `pnpm install` 卡住 | hoisted 複製量大、postinstall 期間無進度輸出 | 確認 CPU 停滯後終止並重跑，第二次 `--prefer-offline` 秒完成 |

## 驗證

| 項目 | 結果 |
|---|---|
| `pnpm typecheck` | exit 0 |
| `node scripts/check-all.mjs` | 六個 gate 全 PASS（tokens 不再 SKIP，22 files 0 違規） |
| token gate 負向探針 | 非豁免檔的 hex 被擋，exit 1，原因 `hardcoded-hex` |
| `pnpm build:worker` | exit 0（`.open-next/worker.js` 產出） |
| `next dev -p 5174` | `/` 200、`/admin` 200、`/api/users/login` 200、`/api/projects` 200 |
| D1 | `sqlite_master` 有 Payload 資料表（users / media / posts / projects / settings…） |
| admin 使用者 | `admin@aura-flowing.local` 建立並登入成功 |

## 未完成 / 後續

- `next lint` 未接線（Next 15.4 邊界），P2 補 eslint 設定
- vitest 尚無測試檔
- R2 上傳待 Dashboard 啟用後驗證
- remote D1 migration 尚未執行（`--remote` 需帳號操作）
- 四寬度視覺回歸（P4 建置 Playwright 後）
