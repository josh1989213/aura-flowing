# 計畫：應用骨架（P1）

**狀態**：已完成
**任務級距**：L3 Heavy
**建立日期**：2026-12-15
**對應規格**：[spec.md](./spec.md)

> 這份文件回答**怎麼做**。第一版骨架的技術選型、檔案異動、資料流。
> 完整規劃原文亦存於 Cursor plan `app_skeleton_2668db16.plan.md`。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 套件管理 | pnpm workspace（`apps/web`） | 根 `package.json` 已有 gate scripts；workspace 讓 demo 之後能並存 |
| 框架 | Next.js 15.4.11（App Router, TS） | Payload 3.x 的相容區間；`decideLogs/02-tech-stack.md` |
| CMS | Payload 3.96.0（`@payloadcms/next`） | 原生 Next 整合，REST + Local API |
| 資料庫 | `@payloadcms/db-d1-sqlite`（`sqliteD1Adapter`） | Workers 上跑 D1；`decideLogs/01` |
| 媒體 | `@payloadcms/storage-r2`（binding） | 不需 API token；R2 未啟用前只寫 binding |
| 部署 | `@opennextjs/cloudflare` + wrangler 4.x | Workers runtime；`decideLogs/01` |
| 轉譯器 | Payload CLI 走 tsx（`payload` 預設） | `--use-swc` 需額外套件；tsx 搭配 `"type": "module"` 可行 |
| 型別來源 | `wrangler types` → `worker-configuration.d.ts` | bindings 型別與 `wrangler.jsonc` 同步 |
| 樣式 | Tailwind 4 + `tokens.css` | token 只在定義檔出現 hex，其餘引用變數 |

> 若此選擇與既有決策衝突或構成架構層改變，
> 必須另寫 `decideLogs/0X-*.md`，不可只寫在這裡。

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `pnpm-workspace.yaml` | `packages: [apps/web]`、`onlyBuiltDependencies`（esbuild/sharp/workerd） |
| `.gitignore` | `node_modules`、`.next`、`.open-next`、`.wrangler`、`.dev.vars`、`logs/` |
| `apps/web/package.json` | Next 15.4.11、Payload 3.96、D1/R2 adapters、OpenNext、wrangler、pino、vitest |
| `apps/web/next.config.mjs` | `withPayload()` + `initOpenNextCloudflareForDev()`，`serverExternalPackages: ['sharp','pino','pino-pretty']` |
| `apps/web/open-next.config.ts` | `defineCloudflareConfig({})` |
| `apps/web/wrangler.jsonc` | `nodejs_compat`、observability + traces、D1 `DB`、R2 `MEDIA`、`assets`、`dev.port: 8789` |
| `apps/web/tsconfig.json` | `@payload-config` alias、含 `*.config.ts` 與 `worker-configuration.d.ts` |
| `apps/web/payload.config.ts` | `sqliteD1Adapter`、lexical、`localization: [en, zh-TW]`、R2 plugin、pino logger |
| `apps/web/collections/{Users,Media,Posts,Projects,Categories,Tags}.ts` | 見 `spec.md` 內容模型 |
| `apps/web/globals/Settings.ts` | `settings` global |
| `apps/web/app/(payload)/…` | Payload 路由（不手改）：`layout.tsx`、`admin/[[...segments]]/`、`api/[...slug]/route.ts`、`custom.scss` |
| `apps/web/app/(frontend)/layout.tsx`、`page.tsx`、`globals.css` | smoke 頁（靜態、token-only、`data-motion`） |
| `apps/web/app/tokens.css` | MASTER.md 色票 + 字級 + 間距 + 動效變數 + Tailwind `@theme` 對應 |
| `apps/web/public/_headers` | 靜態資產快取標頭 |
| `apps/web/.dev.vars.example` | `PAYLOAD_SECRET=` 範例 |
| `apps/web/migrations/20261214_231346_initial.ts` | 第一支 migration（含 brand demo 欄位） |
| `apps/web/scripts/apply-migration.ts` | 把 Payload TS migration 套到本機 D1（見下） |
| `apps/web/payload-types.ts`、`worker-configuration.d.ts`、`app/(payload)/admin/importMap.js` | 產生檔 |

### 修改

| 檔案 | 改什麼 | 影響範圍 |
|---|---|---|
| `package.json`（根） | 補 `dev`、`dev:worker`、`build`、`preview`、`typecheck`、`lint`、`test`、`db:migrate:*` | 所有 gate 與 app scripts |
| `scripts/check-visual-tokens.mjs` | 豁免 `apps/web/app/tokens.css`；跳過 `.next` / `.open-next` / `.wrangler` | token gate 掃描範圍 |

---

## 資料流

```
.next build → opennextjs-cloudflare → .open-next/worker.js → wrangler deploy
                                           │
請求 → Next.js App Router ─┬─ /(frontend) → smoke 頁（純靜態）
                           ├─ /admin      → Payload admin（users auth）
                           └─ /api/*      → Payload REST ─┬─ D1 (DB binding)
                                                          └─ R2 (MEDIA binding，上傳時)
```

- `next dev -p 5174` 透過 `initOpenNextCloudflareForDev` 取得本機 D1/R2 bindings
- `wrangler dev --port 8789` 跑建置後的 `.open-next/worker.js`

---

## 實作順序

1. Workspace + 根 scripts
2. Scaffold `apps/web`（create-next-app 15.4），安裝 Payload/OpenNext/wrangler
3. 平台設定 + `wrangler types`
4. Payload config + collections + global + importmap + types + migration
5. 本機 D1 套 migration → 建立第一個 admin 使用者
6. `tokens.css` + smoke 頁
7. Token gate 豁免 + 負向探針
8. 文件（本目錄、decision log、DEV log）
9. 驗證（typecheck / check-all / build / dev servers / admin）

---

## 設計系統對應

| UI 元素 | 對應 token／元件 | 來源 |
|---|---|---|
| 頁面底色 | `--sumi-900` | `MASTER.md` 3.1 |
| 主標題 | `--font-serif`、`--type-display` | `MASTER.md` 4.2 |
| 內文 | `--font-sans`、`--ink-300` | `MASTER.md` 3.1 / 4.2 |
| 標籤／編號 | `--font-mono`、`--indigo-300` | `MASTER.md` 4.2 |
| AF 印記 | `.seal`、`--vermilion`、`rotate(-3deg)` | `MASTER.md` 5.4 |
| 區塊間距 | `--space-24`（96px） | `MASTER.md` 5.2 |
| 動效宣告 | `data-motion="permeate|current"` | `MASTER.md` 6.0 |

---

## 測試計畫

| 層 | 測什麼 | 工具 |
|---|---|---|
| 單元 | `scripts/apply-migration.ts` 的 SQL 擷取邏輯（後續補） | Vitest |
| 視覺 | 硬編碼 hex、圓角、陰影、朱色越界 | `pnpm check:tokens` |
| 規則 | `AGENTS.md` 索引一致性 | `pnpm check:rules` |
| 頁面 | 路由 ↔ 規格 ↔ collection | `pnpm check:pages` |
| 埠號 | 埠號一致且已接線 | `pnpm check:ports` |
| MCP | `CallMcpTool` 包裝 | `pnpm check:mcp` |
| 整合 | `/admin` 登入、REST CRUD | Playwright（P4） |

> 動效與 three.js 場景**不做單元測試**。第一版為靜態頁，動效留到 P4。

---

## 風險與緩解

| 風險 | 影響 | 緩解 |
|---|---|---|
| R2 未啟用（403） | media 上傳無法驗證 | binding 已寫，啟用後補測 |
| Workers Paid 未確認 | 部署／preview 失敗 | 部署前確認帳戶 |
| wrangler token 24h 過期 | 開機卡住 | `wrangler logout && login` |
| Payload + sharp 逼近 64 MiB | 部署失敗 | 不在 Worker 內做影像處理 |
| Token gate 豁免放太寬 | 掩蓋違規 | 限單一檔案 + 負向探針（已驗證） |
| D1 migration 無法直接經 wrangler 執行 | 本機 D1 無法初始化 | `apps/web/scripts/apply-migration.ts` 直接寫入本機 D1 並登記 batch |

---

## 驗收關卡

- [x] `pnpm typecheck` exit 0
- [x] `node scripts/check-all.mjs` exit 0（六個 gate 全 PASS，tokens 不再 SKIP）
- [x] `pnpm build:worker` exit 0
- [x] `next dev -p 5174` 健康檢查
- [x] `/admin` 200、admin 登入成功
- [x] `/api/projects` REST 200
- [x] D1 有 Payload 資料表
- [x] 文件已同步
