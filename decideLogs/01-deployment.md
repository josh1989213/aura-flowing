# 決策 01：部屬方式

**狀態**：已定案
**決策日期**：2026-12-05

---

## 決策內容

全部部署在 Cloudflare 平台：

| 資源 | 用途 |
|---|---|
| Workers | 執行 Next.js（透過 `@opennextjs/cloudflare`）與 Payload API / 後台 |
| D1 | Payload 資料庫（文章、展示專案、設定、使用者） |
| R2 | 媒體（縮圖、封面圖、示範影片、OG 圖片） |
| Workers Static Assets | 展示專案的實際檔案（`/demos/<slug>/`） |
| Cloudflare Access | 保護 `/admin/*` 路徑 |

自架 VPS 與 PaaS（Vercel / Render / Railway）方案皆已評估後排除。

---

## 理由

1. **成本**：Workers Paid $5/月 + D1 + R2 的使用量計費，遠低於 VPS 或 PaaS。
   對接案用途的低流量網站，成本結構最簡單。
2. **展示專案需要低頻寬成本**：展示專案是可互動的網頁而非影片，若每個 demo
   都放在獨立 VPS，成本會隨數量線性增加。放在 Static Assets 幾乎免費。
3. **同源架構**：展示專案與主站同網域 → iframe 嵌入沒有 CORS 問題，
   也沒有 `frame-ancestors` CSP 設定負擔，且 demo 可直接 `postMessage` 給父層。
4. **Payload 有官方支援**：Payload 提供 `@payloadcms/db-d1-sqlite` 專用 adapter
   與 `with-cloudflare-d1` 官方範本，D1 + R2 都有現成整合。

---

## 已確認的技術事實

以下為查閱 Cloudflare 與 OpenNext 官方文件後確認的當前狀態（2026-12 查證）。

### Next.js on Workers

- 官方支援路徑為 `@opennextjs/cloudflare`
- **Edge runtime 尚不支援**，不可寫 `export const runtime = "edge"`
- 本機開發需在 `next.config` 呼叫 `initOpenNextCloudflareForDev()`，
  才能在 `next dev` 時取得 D1 / R2 bindings
- `npm run preview` 會在建置後以真實 Workers runtime 啟動本機預覽
- bindings 透過 `getCloudflareContext()` 取得，且為 **async** 需 await
- 改動 `wrangler.jsonc` 後必須執行
  `wrangler types --env-interface CloudflareEnv` 產生型別
- 需要 `public/_headers` 檔案設定靜態資產快取標頭

### D1

- SQLite 基礎，單一資料庫由單一 Durable Object 支援，**單執行緒**
- 查詢耗時 1 ms 約對應 1000 qps 上限；寫入需數毫秒
- 單一 Worker invocation 內最多 50 個查詢（Free）/ 1000（Paid）
- 查詢結果大小上限 50 MB（2026-11-04 生效）
- 支援 read replicas（`first-primary` 策略），需在 Dashboard 啟用

### R2

- 公開讀取需設定 **custom domain**（網域需在同一帳號的 zone）
- `r2.dev` 僅供開發使用，官方明確標註有 rate limit，**不建議用於正式環境**
- 跨來源存取需設定 CORS policy；custom domain 會自動回傳 CORS 標頭
- 自訂網域需在 Cloudflare 帳號中建立 zone；非 Cloudflare 托管網域需 partial CNAME

### Workers 額度

| 項目 | Free | Paid |
|---|---|---|
| 請求數 | 100,000 / 日 | 無上限 |
| CPU 時間 | 10 ms | 5 分鐘（預設 30 秒） |
| Memory | 128 MB | 128 MB |
| Subrequests | 50 | 10,000 |
| Static Asset 檔案數 | 20,000 | 100,000 |
| 單一 Static Asset 檔案大小 | 25 MiB | 25 MiB |
| Worker size（未壓縮） | 64 MiB | 64 MiB |

### Payload on Workers（Cloudflare 官方部落格實測）

Payload 已被 Figma 收購。Cloudflare 以 Payload 支撐 Cloudflare TV，
官方文章提供的 D1 read replicas 實測數據：

| 指標 | 未開 read replicas | 開啟後 | 改善 |
|---|---|---|---|
| P50 | 300 ms | 120 ms | -60% |
| P90 | 480 ms | 250 ms | -48% |
| P99 | 760 ms | 550 ms | -28% |

官方範本 README 的已知限制：
- Workers Free 的 10 ms CPU 限制會被認證與 SSR 負載超出 → **必須用 Workers Paid**
- SQLite adapter 預設 `transactionOptions: false`，多步驟寫入非原子
- GraphQL 在 Workers 上不保證可用（上游 `workerd#5175`）→ 使用 REST / Local API

---

## 必須遵守的部署注意事項

1. **Workers Paid 帳戶**：Free 的 10 ms CPU 限制不足以支撐 Payload 的認證與 SSR。
2. **Payload 需自訂 logger**：Workers 沒有 `fs.write`，Payload 預設的
   `pino-pretty` 會拋出 `fs.write is not implemented`。官方範本已提供
   Workers 相容的 console logger（production 用 JSON 格式輸出到 observability）。
3. **Media collection 加 `skipSafeFetch: true`**：繞過 `undici`，避免 Workers
   的 SSRF 保護導致上傳失敗。
4. **D1 migrations 透過 remote bindings 執行**：`wrangler` remote bindings 已 GA，
   可在部署時直接對遠端 D1 跑 migrations，無需額外 API token。
5. **不要用 `r2.dev` 上線**。
6. **Observability 開啟**：`observability.enabled` 與 `observability.traces.enabled`
   都設為 `true`。Payload 官方預設關閉 API logs（會吃額度），需手動開啟。
7. **展示專案靜態產物必須隨每次部署建置**：Workers Builds 的
   `root_directory: /apps/web`、`build_command: pnpm build:worker` 會跳過根目錄
   的 `pnpm build`，而 `apps/web/public/demos/` 是 gitignored 建置產出。
   因此 `apps/web/package.json` 以 `prebuild:worker` 接上
   `node ../../scripts/build-demos.mjs`，確保不論 Workers Builds 或手動
   `pnpm --filter web build:worker` 都會先產生 `/demos/*` 並被
   `opennextjs-cloudflare build` 複製進 `.open-next/assets/`。
   部署後必須對 `/demos/<demoSlug>/` 與其 `assets/*` 做 200 smoke。
   **送出授權**：正式上線由使用者下達 commit + push、agent 代為執行並觸發 Workers Builds，
   agent 不自行 deploy；本機 production build 僅為例外，需先停 dev servers
   且受 `scripts/build-guard.mjs` 守衛（見 `.cursor/rules/052-release-authority.mdc`）。

---

## 取捨

- **放棄自架 VPS**：換來極低維運成本，但失去對 runtime 的完全控制。
- **放棄 PaaS**：省下流量計費的長期風險，但每次部署要自己管 wrangler 流程。
- **放棄各 demo 獨立 subdomain**：省掉跨來源 iframe 與多份部署設定的複雜度，
  代價是 demo 更新要跟著主站重新部署（可接受，demo 更新頻率低）。
