**狀態**：實作中
**任務級距**：L3 Heavy

# Plan：本機 seed 與開発伺服器隔離

## 技術選型

- 以 `wrangler` 的 `getPlatformProxy()` 在獨立 Node process 取得本機 `DB`（D1）與
  `MEDIA`（R2）bindings，持久化路徑固定為 `apps/web/.wrangler/state/v3`。
- 以 Payload Local API（`getPayload({ config })`）直接讀寫 D1／R2；
  R2 上傳由 `@payloadcms/storage-r2` 的 `afterChange` hook 處理，不經 HTTP／multipart。
- `payload.config.ts` 抽出 `buildPayloadConfig(env)` factory；預設匯出維持
  `buildPayloadConfig(getBindings())`，讓 Next.js／Worker 行為不變。
- 本機與正式站分流：`SEED_BASE_URL` 為 `https://` 時用既有 REST client；
  未指定時用 Local API client。

## 檔案異動清單

| 檔案 | 動作 |
|---|---|
| `specs/015-local-seed-isolation/{spec,plan,tasks}.md` | 新增 SDD 三階段 |
| `runs/decisions/2026-12-24-local-seed-via-local-api.md` | 新增工作期決策 |
| `runs/feedback/20261224-seed-breaks-dev-webpack.md` | 新增教訓 |
| `apps/web/payload.config.ts` | 抽出 `buildPayloadConfig(env)`，關掉 importMap/types 自動生成 |
| `apps/web/scripts/local-payload.ts` | 新增：port listener 守衛 + getPlatformProxy + getPayload |
| `apps/web/scripts/local-client.ts` | 新增：Local API 版 `upsert/translate/translateGlobal/media/syncContent` |
| `apps/web/scripts/seed.ts`、`sync-content.ts` | 改分流（本機 Local API／遠端 REST） |
| `apps/web/scripts/local-client.test.ts` | 新增：Local API client 單元測試 |
| `scripts/check-local-seed.mjs` | 新增：seed 隔離 gate |
| `scripts/check-all.mjs`、`package.json` | 接線新 gate |
| `.cursor/rules/045-local-dev.mdc`、`046-content-publishing.mdc` | 新增隔離與復原約束 |
| `.cursor/skills/aura-dev-servers/SKILL.md`、`aura-blog-post/SKILL.md`、`aura-inspiration-post/SKILL.md` | 更新本機 seed 程序 |
| `AGENTS.md`、`decideLogs/06-local-dev-environment.md` | 更新索引、紅線與技術事實 |
| `runs/DEV/12-2026/24-dev.md` | 記錄實作與驗證 |

## 資料流

```mermaid
flowchart TD
  Content[content Markdown + media] --> Router{Seed entry}
  Router -->|"SEED_BASE_URL=https://..."| Rest[createClient REST]
  Rest --> Live[Remote Payload REST API]
  Router -->|本機（無 SEED_BASE_URL）| Guard{5174/8789 listener?}
  Guard -->|有| Fail[exit 1: stop dev servers]
  Guard -->|無| Proxy[getPlatformProxy local D1/R2]
  Proxy --> Factory[buildPayloadConfig env]
  Factory --> Local[getPayload Local API]
  Local --> State[apps/web/.wrangler/state/v3]
  State --> Dev[dev servers 啟動後讀取]
```

## 關鍵約束

1. `getPlatformProxy` 必須傳絕對 `configPath` 與絕對 `persist.path`，
   避免 cwd 不同導致讀到別的 state。
2. `DISABLE_PAYLOAD_HMR=true` 與 `admin.importMap.autoGenerate: false` 避免
   背景產生檔案或開 WebSocket。
3. `typescript.autoGenerate: false` 避免 `BasePayload.init()` 在 plain Node
   產生 `generate:types` 子行程。
4. 本機 seed 全程 `finally` 釋放 `payload.destroy()` 與 `proxy.dispose()`。
5. 不新增 rule／skill 檔案；只更新既有檔案與 `AGENTS.md` 索引描述。
