# 計畫：SEO 成長基礎

**狀態**：進行中
**任務級距**：L3 Escape Hatch
**建立日期**：2026-12-21
**對應規格**：[`spec.md`](./spec.md)
**工作期決策**：[`runs/decisions/2026-12-21-seo-skills.md`](../../runs/decisions/2026-12-21-seo-skills.md)

> 這份文件回答**怎麼做**。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 結構化資料 | 自寫 `JsonLd.tsx`，不引入 `schema-dts` 以外的套件 | 只有五種型別，手寫 object 即可；`schema-dts` 尚未安裝 |
| sitemap 資料來源 | 既有 `lib/queries.ts` 的 `getPosts` / `getProjects` | 不新增查詢層，沿用 published 過濾 |
| 站台網域 | `lib/seo.ts` 的 `siteUrl()`，null 時明確拋錯 | 靜默 fallback 會產出假網域 |
| 預覽偵測 | `NEXT_PUBLIC_SITE_URL` 不存在即視為非正式 | 不再另外引入環境變數 |
| 外部 skill | `.agents/skills/`（已安裝 18 個） | 不在 `check-rules-index.mjs` 的掃描範圍 |

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/components/seo/JsonLd.tsx` | `<script type="application/ld+json">`，轉義 `<` |
| `apps/web/lib/jsonld.ts` | `websiteJsonLd`、`personJsonLd`、`blogPostingJsonLd`、`creativeWorkJsonLd`、`breadcrumbJsonLd` |
| `apps/web/lib/jsonld.test.ts` | 單元測試（型別欄位齊全、URL 為絕對路徑） |
| `specs/010-seo-growth/{spec,plan,tasks}.md` | 本批文件 |
| `.cursor/rules/049-seo.mdc` | SEO 紅線 |
| `.cursor/skills/aura-seo/SKILL.md` | 稽核與修復流程 |
| `decideLogs/09-seo.md` | 索引策略、robots 原則、JSON-LD 型別表、關鍵詞表 |
| `runs/decisions/2026-12-21-seo-skills.md` | skill 來源與安裝位置決策 |

### 修改

| 檔案 | 異動 |
|---|---|
| `apps/web/app/robots.ts` | 移除 `/demo`、預覽全面阻擋、AI 爬蟲具名 |
| `apps/web/app/sitemap.ts` | 加動態文章與作品、移除 `.example` fallback |
| `apps/web/app/(frontend)/[locale]/layout.tsx` | 全域 `WebSite` + `Person` JSON-LD |
| `apps/web/app/(frontend)/[locale]/(site)/blog/[slug]/page.tsx` | `BlogPosting` + `BreadcrumbList` |
| `apps/web/app/(frontend)/[locale]/(site)/works/[slug]/page.tsx` | `CreativeWork` + `BreadcrumbList` |
| `AGENTS.md` | 第 3 節與第 8 節索引 |
| `decideLogs/README.md` | 加 `09-seo.md` |
| `.cursor/skills/aura-task-router/SKILL.md` | SEO 任務的級距補充 |
| `.cursor/skills/aura-blog-post/SKILL.md` | Step 0.5 與 Step 7 擴充 |

---

## 資料流

```mermaid
flowchart TD
    Payload[(Payload / D1)] --> Queries[lib/queries.ts]
    Queries --> Sitemap[app/sitemap.ts]
    Queries --> BlogPage["blog/[slug]"]
    Queries --> WorkPage["works/[slug]"]
    SeoLib[lib/seo.ts siteUrl] --> Sitemap
    SeoLib --> Robots[app/robots.ts]
    SeoLib --> JsonLdLib[lib/jsonld.ts]
    JsonLdLib --> JsonLdComp[components/seo/JsonLd.tsx]
    JsonLdComp --> RootLayout["[locale]/layout.tsx"]
    JsonLdComp --> BlogPage
    JsonLdComp --> WorkPage
```

---

## 關鍵詞流程

```mermaid
flowchart TD
    Facts["content/settings.md + 既有文章 slug + tags + demos + 地點"] --> Research[keyword-research]
    Research --> Discovery[keyword-discovery]
    Discovery --> Clustering[keyword-clustering]
    Clustering --> Opportunity[keyword-opportunity]
    Opportunity --> Mapping[keyword-mapping]
    Mapping --> Map["decideLogs/09-seo.md keyword map"]
    Map --> Step05["aura-blog-post Step 0.5"]
    Step05 --> Draft[撰寫文章]
```

---

## 實作順序

1. robots（影響索引，最小改動、最高收益）
2. sitemap（需要查詢層）
3. JSON-LD（新檔案，可測）
4. rules / skills / AGENTS.md 索引
5. decideLogs 與 runs 紀錄
6. 驗證

---

## 風險

| 風險 | 對策 |
|---|---|
| `sitemap.ts` 從資料庫讀取，在 Worker 上每次請求都查 D1 | 沿用既有請求時讀取模式；首頁與部落格已如此運作 |
| 移除 `.example` fallback 後，未設 `NEXT_PUBLIC_SITE_URL` 的預覽會建置失敗 | 預覽本來就不該被索引；在 `robots.ts` 先全面阻擋，sitemap 回傳空陣列並記錄警告，避免整站 500 |
| JSON-LD 欄位與 Payload 型別不同步 | 用 `payload-types.ts` 的 `Post` / `Project` 型別，加單元測試 |
| 外部 skill 給出與本站紅線衝突的建議 | `049-seo.mdc` 明訂以 `MASTER.md` 與 `decideLogs/` 為準 |
