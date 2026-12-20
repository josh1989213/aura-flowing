# 任務：SEO 成長基礎

對應 [`plan.md`](./plan.md)。每項可獨立驗收。

## 1. 準備

- [ ] 1.1 安裝外部 skill 到 `.agents/skills/`（kostja94 技術 SEO 與關鍵詞流水線、coreyhaines 的 ai-seo / copywriting / link-building）
  - 驗收：`Get-ChildItem .agents\skills -Name` 列出 18 個目錄，`skills-lock.json` 有對應來源。
- [ ] 1.2 建立 `.agents/product-marketing.md`（本站定位、客群、地區、案型）
  - 驗收：檔內每項事實可在 `content/settings.md` 或 `AGENTS.md` 找到出處。

## 2. robots

- [ ] 2.1 移除 `'/demo'`，保留 `'/demos'`
- [ ] 2.2 `siteUrl()` 為 null 時整份 `Disallow: '/'`
- [ ] 2.3 具名 AI 爬蟲並 `Allow: '/'`
  - 驗收：存檔後抓 `/robots.txt`，無 `Disallow: /demo`，有 `Sitemap:` 行；未設網域時只剩 `Disallow: /`。

## 3. sitemap

- [ ] 3.1 文章與作品頁加入（兩語系）
- [ ] 3.2 每個 URL 帶 `alternates.languages`
- [ ] 3.3 移除 `.example` fallback
  - 驗收：`/sitemap.xml` 的 URL 數 = (5 靜態 + 已發佈文章 + 已發佈作品) × 語系數。

## 4. JSON-LD

- [ ] 4.1 `lib/jsonld.ts` 與 `components/seo/JsonLd.tsx`
- [ ] 4.2 全域 `WebSite` + `Person`
- [ ] 4.3 文章 `BlogPosting` + `BreadcrumbList`
- [ ] 4.4 作品 `CreativeWork` + `BreadcrumbList`
- [ ] 4.5 單元測試
  - 驗收：`pnpm test` 全綠；schema.org 驗證器零錯誤。

## 5. 規則與索引

- [ ] 5.1 `.cursor/rules/049-seo.mdc`
- [ ] 5.2 `AGENTS.md` 第 3 節與第 8 節索引
- [ ] 5.3 `.cursor/skills/aura-seo/SKILL.md`
- [ ] 5.4 `aura-task-router` 加 SEO 級距補充
- [ ] 5.5 `aura-blog-post` 加 Step 0.5 與擴充 Step 7
  - 驗收：`pnpm check:rules` exit 0。

## 6. 決策紀錄

- [ ] 6.1 `decideLogs/09-seo.md`（含關鍵詞表）
- [ ] 6.2 `runs/decisions/2026-12-21-seo-skills.md`
- [ ] 6.3 `decideLogs/README.md` 索引
  - 驗收：索引指向的檔案都存在。

## 7. 總驗證

- [ ] 7.1 `pnpm check` 全 PASS
- [ ] 7.2 `pnpm typecheck` exit 0
- [ ] 7.3 `pnpm test` 全綠
- [ ] 7.4 `pnpm build` exit 0
- [ ] 7.5 部署後驗證 robots / sitemap / noindex / JSON-LD
