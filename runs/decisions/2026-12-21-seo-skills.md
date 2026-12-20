# Decision：引入外部 marketing skills 作為 SEO 方法論

## 背景

本站的 SEO 基礎（canonical、hreflang、robots、sitemap）已存在，但缺動態
sitemap、JSON-LD，且 robots 與 noindex 互相抵消。同時缺少可依循的關鍵詞來源。

需要一套可重複的 SEO 方法，但不能改變本站的設計紅線與既有發佈流程。

## 選項與決定

- 選項 A：自己從零寫 SEO 方法論。
- 選項 B：全裝 coreyhaines31/marketingskills。
- 選項 C：全裝 kostja94/marketing-skills。
- **決定**：兩套分工安裝。
  - kostja94（106 個中取 15 個）：技術 SEO 與關鍵詞流水線。
    它的 skill 是單一議題制（`robots-txt`、`canonical-tag`、`xml-sitemap`…），
    正好對應本次的程式碼缺口，且自帶 CI 驗證。
  - coreyhaines31（55 個中取 3 個）：`ai-seo`、`copywriting`、`link-building`。
    這兩套對 AI 搜尋與文案導向的著墨不同，只補 kostja94 較弱的部分。
  - 同議題只從一個來源安裝，避免兩套建議互相矛盾。

## 安裝位置

- **決定**：外部 skill 放 `.agents/skills/`，不放 `.cursor/skills/`。
- 理由：`scripts/check-rules-index.mjs` 要求 `.cursor/skills/` 下每個
  SKILL.md 都被 AGENTS.md 索引，且其中所有 repo 路徑都必須存在於本專案磁碟。
  第三方 skill 會引用自己 repo 的檔案，那是 gate 假設不適用，不是 skill 有問題。
- 版本與來源記在 `skills-lock.json`。

## 影響

- 新增 `.agents/product-marketing.md` 作為 marketing skill 的 context 入口。
- 新增 `.cursor/rules/049-seo.mdc`、`.cursor/skills/aura-seo/SKILL.md`。
- 修改 `aura-task-router`（SEO 級距）、`aura-blog-post`（Step 0.5 與 Step 7）。
- 修改 `apps/web/app/robots.ts`、`apps/web/app/sitemap.ts`、
  `apps/web/lib/jsonld.ts`、`apps/web/components/seo/JsonLd.tsx`
  與文章、作品頁。
- 新增 `decideLogs/09-seo.md` 與 `specs/010-seo-growth/`。

## 安全備註

`skills` CLI 的安全掃描對部分 skill 標了風險（`keyword-research` HIGH、
`link-building` CRITICAL）。已人工檢查這些目錄：只有 Markdown，
沒有可執行檔、外部下載指令或憑證處理，唯一的憑證相關文字是
「不要把 secret 寫進檔案或 log」。風險評級來自 Markdown 中提到的外部平台與工具，
不是惡意程式碼。
