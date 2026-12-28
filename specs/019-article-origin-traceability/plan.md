# 計畫：文章出處與可玩入口溯源（Article Origin Traceability）

**狀態**：施工中
**任務級距**：L3 Heavy（Payload collection 欄位變更 + 跨層改動，依 `AGENTS.md` 0.3）
**建立日期**：2026-12-29
**對應規格**：[`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)、[`design-system/pages/blog.md`](../../design-system/pages/blog.md)、[`design-system/pages/inspiration.md`](../../design-system/pages/inspiration.md)
**工作期決策**：[`runs/decisions/2026-12-29-article-origin-traceability.md`](../../runs/decisions/2026-12-29-article-origin-traceability.md)

> 這份文件回答怎麼做：技術選型、檔案異動、資料流、驗收關卡。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 資料模型 | `Posts` 與 `Inspirations` 各加 `sourceProject`（relationship → `projects`）與 `sourcePath`（text），皆選填、不 locally 翻倍 | 作品關聯共用既有 `projects` collection；原始碼路徑是repo 字串，不需翻譯 |
| 呈現 A | 16 篇英中正文固定 H2 `## Where this effect lives` ／ `## 這個效果做在哪裡` | 讓讀者直接讀到「效果做在哪裡、完整可玩版在哪」，可被搜尋與 AEO 索引 |
| 呈現 B | `components/ui/OriginCallout.tsx`，由 `demoAction()` 推導 `/demo/<slug>`，字串走 `next-intl` | 單一事實來源渲染在 `<header>` 後、封面之前，不新增 RSC payload（049 五之一節） |
| 連結 | `/works/<project.slug>` + `/demo/<project.slug>`（僅 `demoAction === 'ready'`），另依 `apps/web/lib/origin.ts` 連對應靈感條目或 `/inspiration`；`sourcePath` 仅為內部欄位 | 沿用既有 `demo/[slug]` wrapper 與 Static Assets 路由，不對外揭露 repo 路徑 |
| JSON-LD | `blogPostingJsonLd`／`techArticleJsonLd` 在 `sourceProject` 存在時補 `about` 作品頁 URL | 不覆蓋既有 `isPartOf: WebSite`，SEO 能指出文章所屬作品 |

---

## 16 篇出處對應表

| 文章 | `sourceProject` | `sourcePath` | 可玩入口 |
|---|---|---|---|
| `posts/section-weighted-daylight.md` | `architecture-studio` | `apps/demos/architecture-studio/src/scene/sun.ts` | `/demo/architecture-studio` |
| `posts/tower-yaw-shadow-sweep.md` | `architecture-studio` | `apps/demos/architecture-studio/src/scene/TowerScene.tsx` | `/demo/architecture-studio` |
| `posts/dusk-tower-visibility.md` | `architecture-studio` | `apps/demos/architecture-studio/src/scene/TowerScene.tsx` | `/demo/architecture-studio` |
| `inspirations/section-weighted-daylight.md` | `architecture-studio` | `apps/web/lib/motion/daylight-cluster.ts` | `/demo/architecture-studio` |
| `inspirations/tower-yaw-shadow-sweep.md` | `architecture-studio` | `apps/web/lib/motion/daylight-cluster.ts` | `/demo/architecture-studio` |
| `inspirations/dusk-visibility.md` | `architecture-studio` | `apps/web/lib/motion/daylight-cluster.ts` | `/demo/architecture-studio` |
| `posts/ink-scene-threejs.md` | — | `apps/web/components/hero/InkScene.tsx` | 首頁 `/` |
| `posts/ink-ring-to-seal.md` | — | `apps/web/components/hero/InkScene.tsx` | 首頁 `/` + `/inspiration/ring-to-ink` |
| `posts/mobile-menu-motion.md` | — | `apps/web/components/layout/Nav.tsx` | 全站導覽列 |
| `posts/payload-on-workers.md` | — | `apps/web/payload.config.ts` | 無（平台底層） |
| `posts/principle-card-stack.md` | — | `apps/web/components/home/PrincipleCardStack.tsx` | 首頁 `/` + `/inspiration/card-stack-3d` |
| `posts/process-line-draw.md` | — | `apps/web/components/home/ProcessLine.tsx` | 首頁 `/` |
| `posts/scroll-driven-motion.md` | — | `apps/web/components/motion/MotionProvider.tsx` | 全站動效系統 |
| `posts/vermilion-sweep.md` | — | `apps/web/components/ui/ProjectCard.tsx` | `/works` 卡片 hover |
| `inspirations/card-stack-3d.md` | — | `apps/web/components/home/PrincipleCardStack.tsx` | 首頁 `/` + `/inspiration/card-stack-3d` |
| `inspirations/ring-to-ink.md` | — | `apps/web/components/hero/InkScene.tsx` | 首頁 `/` + `/inspiration/ring-to-ink` |

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `specs/019-article-origin-traceability/tasks.md` | 施工清單 |
| `runs/decisions/2026-12-29-article-origin-traceability.md` | 三段式工作期決策 |
| `apps/web/components/ui/OriginCallout.tsx` | 共用出處 callout（1px 線、靛藍、無朱色） |
| `apps/web/components/ui/OriginCallout.test.tsx` | 元件測試：作品連結、demo 按鈕、靈感庫連結、不渲染 `sourcePath` |

### 修改

| 檔案 | 內容 |
|---|---|
| `decideLogs/08-content-model.md` | `posts` / `inspirations` 欄位表補兩欄 |
| `apps/web/collections/Posts.ts`、`apps/web/collections/Inspirations.ts` | 新增 `sourceProject`、`sourcePath` |
| `apps/web/payload-types.ts` | 同步生成的型別 |
| `apps/web/scripts/content-loader.ts`、`.test.ts` | 解析兩欄 + RED/GREEN 測試 |
| `apps/web/scripts/sync-core.ts`、`apps/web/scripts/local-client.ts` | 解析 `sourceProject` slug → project id；en 與 zh-TW 都寫兩欄 |
| `apps/web/lib/jsonld.ts`、`.test.ts` | `sourceProject` 存在時補 `about` 作品頁 URL |
| `apps/web/messages/en.json`、`zh-TW.json` | `origin.*` 字串 |
| `apps/web/app/(frontend)/[locale]/(site)/blog/[slug]/page.tsx`、`inspiration/[slug]/page.tsx` | `<header>` 後接 `<OriginCallout />` |
| `content/posts/*.md`（11 篇）、`content/inspirations/*.md`（5 篇） | frontmatter 兩欄 + 英中「Where this effect lives／這個效果做在哪裡」 |
| `AGENTS.md`、`.cursor/rules/046`、`047`、`050` | 紅線、frontmatter 與出處揭露规定 |
| `.cursor/skills/aura-blog-post/SKILL.md`、`.cursor/skills/aura-inspiration-post/SKILL.md` | 施工步驟與檢查清單 |
| `design-system/pages/blog.md`、`design-system/pages/inspiration.md` | `<OriginCallout />` 位置與視覺約束 |

---

## 資料流

```mermaid
flowchart TD
  MD["content/posts/*.md<br/>content/inspirations/*.md<br/>frontmatter: sourceProject, sourcePath"] --> LOAD["apps/web/scripts/content-loader.ts"]
  LOAD --> SYNC["apps/web/scripts/sync-core.ts<br/>apps/web/scripts/local-client.ts"]
  SYNC --> D1["Payload Posts / Inspirations<br/>sourceProject + sourcePath"]
  D1 --> PAGE["blog/[slug]/page.tsx<br/>inspiration/[slug]/page.tsx"]
  D1 --> CALL["components/ui/OriginCallout.tsx"]
  CALL --> LINKS["/works/&lt;project.slug&gt;<br/>/demo/&lt;project.slug&gt; via demoAction()<br/>inspiration note via apps/web/lib/origin.ts"]
```

- `sourceProject` 在 frontmatter 存的是 **project slug**；sync 時解析為與 `projects` collection 相符的數值 id（不存在則明確報錯，不靜默略過）。
- `sourcePath` 是 repo 內實際檔案路徑，**僅供後台與 `content/` 內部溯源**：不渲染在 `<OriginCallout />`、文章正文、JSON-LD 或 metadata；由 `scripts/content-origin.internal.test.ts` 掃描正文把關。
- zh-TW `translate()` 也帶 `sourceProject` 與 `sourcePath`，避免多語切換時 callout 消失；`inspirationOriginHref()` 依 locale 回傳中文或英文靈感條目 URL。

---

## 驗收關卡

1. **TDD**：`content-loader.test.ts`、`jsonld.test.ts`、`OriginCallout.test.tsx` 先 RED 再 GREEN。
2. **Gate**：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check` 全綠；`check:rules` 確認 35 indexed paths、16 rules、7 skills 一致，無新增孤立規則。
3. **負向探針**：不存在 `sourceProject` slug 使 sync 明確報錯；移除 `next-intl` key 使 typecheck／測試抓到；探測後還原。
4. **本機目視**：停 dev servers → 分批 `SYNC_SECTIONS=posts` / `SYNC_ONLY_INSPIRATION=<slug>` sync → 重啟；抽驗 6 篇集群英中與 2 篇舊文，確認 `/works/architecture-studio`／`/demo/architecture-studio` 可點、無 `localhost`、FAQ 仍各 3 題、375／768／1024／1440 無水平溢出、reduced-motion 不變。
5. **送出授權**：交付 `git status --short` 與驗證截錄；commit／push 與正式站分批 seed 由使用者明確下達，agent 不執行 deploy／正式站 seed（`.cursor/rules/052-release-authority.mdc`）。
