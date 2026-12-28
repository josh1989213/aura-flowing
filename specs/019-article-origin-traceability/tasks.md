# 施工清單：文章出處與可玩入口溯源（019）

## 1. SDD 與決策
- [ ] `specs/019-article-origin-traceability/plan.md`  Completion: 技術選型、16 篇對應表、檔案異動、資料流、驗收關卡
- [ ] `specs/019-article-origin-traceability/tasks.md`  Completion: 可獨立驗收的施工步驟
- [ ] `runs/decisions/2026-12-29-article-origin-traceability.md`  Completion: 背景／選項與決定／影響三段式
- [ ] `decideLogs/08-content-model.md`  Completion: `posts` / `inspirations` 補 `sourceProject`／`sourcePath` 欄位表

## 2. B：結構化資料層（TDD Red → Green）
- [ ] `apps/web/scripts/content-loader.test.ts` 加 RED：frontmatter 解析 `sourceProject`／`sourcePath`
- [ ] `apps/web/collections/Posts.ts`、`Inspirations.ts` 加兩欄位；`payload-types.ts` 同步
- [ ] `apps/web/scripts/content-loader.ts` 解析兩欄 → 測試 GREEN
- [ ] `apps/web/scripts/sync-core.ts`、`local-client.ts` 解析 project slug → id，en/zh-TW 皆寫入，未知 slug 明確報錯
- [ ] `apps/web/lib/jsonld.test.ts` 加 RED；`lib/jsonld.ts` 在 `sourceProject` 時補 `about` 作品頁 URL → GREEN

## 3. B：呈现層（TDD Red → Green）
- [ ] `apps/web/messages/en.json`、`zh-TW.json` 加 `origin.*` 字串
- [ ] `apps/web/components/ui/OriginCallout.test.tsx` 加 RED：作品連結、demo 按鈕、靈感庫連結、不渲染 `sourcePath`
- [ ] `apps/web/components/ui/OriginCallout.tsx` 實作 → GREEN
- [ ] `blog/[slug]/page.tsx`、`inspiration/[slug]/page.tsx` 在 `<header>` 後、封面 `<figure>` 前接 `<OriginCallout />`

## 4. A：16 篇文章（英中雙語）
- [ ] 6 篇建築日照集群（3 posts + 3 inspirations）補 frontmatter 與「Where this effect lives／這個效果做在哪裡」，連 `/works/architecture-studio` 與 `/demo/architecture-studio`
- [ ] 10 篇既有文章（8 posts + 2 inspirations）補內部 `sourcePath` 與英中出處段落，點名首頁／全站區塊與靈感庫文章，**不寫任何原始碼路徑或檔名**
- [ ] 全部 16 篇不更動 `title`／`zhTitle`、不把出處段落塞進 `## FAQ` 內，且通過 `scripts/content-origin.internal.test.ts` 無路徑外洩

## 5. RULES／SKILLS／AGENTS.md
- [ ] `AGENTS.md` 4.4 加出處揭露紅線（不新增規則檔，維持索引 35 paths／16 rules／7 skills）
- [ ] `.cursor/rules/047-blog-authoring.mdc` 補兩欄 frontmatter 與「效果出處揭露」節
- [ ] `.cursor/rules/050-inspiration-authoring.mdc` 補兩欄 frontmatter、出處段落與 FAQ 位置限制
- [ ] `.cursor/rules/046-content-publishing.mdc` 第四步補分批 sync 與 `sourceProject` 先決條件
- [ ] `.cursor/skills/aura-blog-post/SKILL.md`、`.cursor/skills/aura-inspiration-post/SKILL.md` 補步驟與檢查清單
- [ ] `design-system/pages/blog.md`、`design-system/pages/inspiration.md` 記錄 `<OriginCallout />` 位置與視覺約束

## 6. 驗證與交付
- [ ] `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check` 全綠
- [ ] 負向探針：不存在 `sourceProject` slug 被 sync 擋下；缺 `next-intl` key 被測到；還原探針
- [ ] 本機分批 sync（`SYNC_SECTIONS=posts`、`SYNC_ONLY_INSPIRATION=<slug>`）後四寬度目視與連結檢查
- [ ] 產出 `git status --short` 與驗證截錄，交付使用者授權 commit／push 與正式站分批 seed
