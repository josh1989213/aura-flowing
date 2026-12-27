---
name: aura-seo
description: SEO 稽核與修復流程 — 檢查 robots / sitemap / canonical / hreflang / JSON-LD / OG，選定關鍵詞，修程式並驗證。使用者說「SEO」、「稽核」、「robots」、「sitemap」、「關鍵詞」、「為什麼沒排名」時載入。
---

# AURA SEO

> 規則細節在 `.cursor/rules/049-seo.mdc`，此處只給步驟。
> 事實來源：`decideLogs/09-seo.md`、`decideLogs/07-i18n-routing.md`。

## Step 0：分流

依 `.cursor/skills/aura-task-router/SKILL.md` 標記級距：

- 改 meta 文案、補 alt、改文章查詢 → L2
- 改 robots / sitemap / JSON-LD / 新增追蹤 → L3（影響正式站索引）

## Step 1：讀事實來源

1. `decideLogs/09-seo.md`（索引策略、robots 原則、JSON-LD 型別表、關鍵詞表）
2. `decideLogs/07-i18n-routing.md`（canonical 與 hreflang 規則）
3. `design-system/pages/<頁面>.md`（若有該頁規格）
4. `.agents/skills/` 對應 skill 的 `SKILL.md`（需要時才讀）

本站是 Next.js App Router 跑在 Cloudflare Workers 上，靜態建置的 demo 在
`/demos/`。任何建議都要先確認適用於這個組合，不要照搬 WordPress 或純靜態站的流程。

## Step 2：稽核

逐項檢查，每項寫「現況 / 判定 / 影響」：

| 項目 | 檔案 | 看什麼 |
|---|---|---|
| robots | `apps/web/app/robots.ts` | 是否阻擋了需要 noindex 的頁；預覽是否全面阻擋；AI 爬蟲是否具名 |
| sitemap | `apps/web/app/sitemap.ts` | 靜態 + 動態是否齊全；網域是否為真實 origin（非 `.example`）；是否帶 alternates |
| canonical / hreflang | `apps/web/lib/seo.ts` | canonical 是否指向自身語系；`x-default` 是否指預設語系 |
| noindex | 各 `page.tsx` 的 metadata | 工具型頁面（`/demo`）是否 noindex |
| JSON-LD | `apps/web/lib/jsonld.ts` | 每頁是否有對應型別；URL 是否絕對 |
| meta / OG | 各頁 `generateMetadata` | title、description、og:image 是否完整；圖片是否非 `r2.dev` |
| 成效資料 | `analytics-mcp`（GA4 `properties/571245010`）| 來源/到達頁流量；同意後的資料是否有進來 |
| 內容 | `content/posts/*.md` | zh-TW 是否為真中文；excerpt 長度 |

可搭配 `.agents/skills/` 的 `seo-strategy`、`xml-sitemap`、`robots-txt`、
`indexing`、`canonical-tag`、`page-metadata`、`schema-markup` 的檢查清單。

## Step 3：決策紀錄

在 runs/decisions/ 下寫當日的 seo-audit 決策檔（三段式）：

```markdown
# Decision：<主題>

## 背景
為什麼做這個決定

## 選項與決定
- 選項 A：...
- **決定**：選項 B（理由）

## 影響
這個決定影響哪些現有系統
```

按影響排序問題：索引錯誤 > 重複內容 > 結構化資料 > 文案。

## Step 4：修復

依序處理，每項一個小改動：

1. robots / noindex 的一致性
2. sitemap 完整性
3. canonical / hreflang
4. JSON-LD
5. meta / OG
6. 內容與關鍵詞

改既有檔案一律先 `Read` 再 `StrReplace`。

## Step 5：驗證

| 項目 | 指令 / 方式 | 通過條件 |
|---|---|---|
| 型別 / 測試 / gates | `pnpm typecheck`、`pnpm test`、`pnpm check` | exit 0，全 PASS（常態完工驗證不跑 `pnpm build`；本機 worker 預演才跑，且須先停 dev servers 並受 `build-guard.mjs` 守衛） |
| 六支 gate | `pnpm check` | 全 PASS |
| 規則索引 | `pnpm check:rules` | exit 0 |
| robots | 抓 `/robots.txt` | 無 `Disallow: /demo`；有 `Sitemap:` |
| sitemap | 抓 `/sitemap.xml` | URL 數與資料庫相符；每筆有 alternate |
| noindex | 抓 `/demo/<slug>` | 200 且含 `noindex, nofollow` |
| JSON-LD | schema.org 驗證器 | 零錯誤 |

不準在沒看到輸出前說完成。

## Step 6：由使用者下達 commit + push 觸發部署後驗證

**commit / push 須由使用者明確下達，agent 確認後代為執行限定範圍；deploy 一律禁止 agent 執行**（`.cursor/rules/052-release-authority.mdc`）。
Workers Builds 完成後重新抓正式站，並在 Search Console 重新提交 sitemap。

用 GA MCP 的即時報表確認同意後的追蹤確實有送出（例如開一個無痕視窗、按同意、
再查 realtime）。GA4 不提供搜尋查詢與排名，索引與查詢仍以 Search Console 為準，
主查詢表的優先序不可只依 GA 資料決定。

## 檢查清單

- [ ] 級距已標記
- [ ] 已讀 `decideLogs/09-seo.md`
- [ ] 稽核結果已寫進 `runs/decisions/`
- [ ] robots 未阻擋 noindex 頁
- [ ] sitemap 無 `.example` 網域、有 alternates
- [ ] JSON-LD 為絕對 URL
- [ ] `pnpm check`、`typecheck`、`test` 全綠
- [ ] 送出由使用者下達 commit + push、agent 代為執行，觸發 Workers Builds 後已驗證正式站

## 參照

- `.cursor/rules/049-seo.mdc`
- `.cursor/rules/047-blog-authoring.mdc`
- `.cursor/skills/aura-blog-post/SKILL.md`
- `.cursor/rules/052-release-authority.mdc`
- `decideLogs/09-seo.md`
- `.agents/skills/`（kostja94 與 coreyhaines 的 SEO skill）
