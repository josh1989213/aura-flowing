---
name: aura-inspiration-post
description: 端到端靈感庫流程 — 選級距、命名效果、確認 demo key 三方一致、寫 content/inspirations/*.md 並內嵌可玩 demo、生成封面、本機同步目視、部署（若有程式改動）、同步正式站並驗證。使用者說「靈感庫」「/inspiration」「可玩的 demo」「新增 inspiration」時載入。
---

# AURA Inspiration Post

> 一則靈感庫條目從效果到正式站的可重複流程。
> 規則細節在 `.cursor/rules/050-inspiration-authoring.mdc`，此處只給步驟。

## Step 0：分流

依 `.cursor/skills/aura-task-router/SKILL.md` 標記級距。
只改文案 → L1。新增一則條目 → L2。改 demo 互動、新增 demo key、
動到 registry → L3（動效自動升級）。

## Step 0.5：命名效果

**標題是效果的名稱，不是句子。** 先決定英文與中文名字（例如
`Card Stack 3D` / `卡片堆疊 3D`），技術細節留給 `excerpt` 與正文。
同時到 `decideLogs/09-seo.md` 找這個 URL 的主查詢列。

## Step 1：確認 demo

1. 選一個既有的 inline demo（`lib/inspiration.ts` 的 `DEMO_KEYS`），
   或新增一個：
   - `components/inspiration/demos/<Name>.tsx`
   - `lib/inspiration.ts` 加 `DEMO_KEYS`
   - `components/inspiration/registry.ts` 加 lazy 匯入
   - `collections/Inspirations.ts` 的 `inlineKey` 加選項
   - `design-system/pages/inspiration.md` 清單加一列
2. demo 必須**可玩**：指標、點擊、鍵盤或拖曳至少一種。
3. 互動算式抽到 `lib/motion/<demo>.ts` 並補測試。

## Step 2：寫條目

`content/inspirations/<slug>.md`：

1. frontmatter 依 `050` 第三節（`title`/`zhTitle`/`slug`/`zhSlug`/
   `excerpt`/`zhExcerpt`/`stack`/`cover`/`ogImage`/`coverAlt`/`publishedAt`/`status`）
   並補 `sourceProject`（可玩作品 slug）或 `sourcePath`（**內部**真實來源檔，絕不公開）至少一項
2. 英文在前，`<!--:zh-TW-->` 之後中文
3. 正文放 ```` ```demo ```` block（`mode: inline`、`inlineKey`、
   `caption` 寫操作步驟、選填 `code`）
4. 英中各補一節 `## Where this effect lives`／`## 這個效果做在哪裡`，
   明寫本頁舞台與完整作品 Demo 的關係、可玩入口與靈感庫文章導引；**不得寫 repo 檔案路徑，亦不得塞進 `## FAQ` 之內**
   （`faqFromContent` 以同層 H2 關閉 FAQ，見 `050` 三之一節）

## Step 3：生成封面

同 `aura-blog-post` Step 2：在 `apps/web/scripts/make-cover.mjs` 的
`THEMES` 顯式登記 slug，再

```powershell
cd apps/web
node scripts/make-cover.mjs --slug <slug> --theme <slug>
```

三個 preset 一次寫入 `content/media/`，打開圖目視再回來補 `coverAlt`。

## Step 4：本機驗證

本機 sync 走 `getPlatformProxy` + Payload Local API，必須**先停 dev servers**
（見 `.cursor/rules/045-local-dev.mdc` 第三之一節）：

```powershell
.\scripts\dev-servers.cmd -Stop
$env:SYNC_SECTIONS='inspirations'
pnpm --filter web sync:content
.\scripts\dev-servers.cmd -Restart
```

不需 `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`；5174／8789 仍被佔用時
sync 會主動拒絕執行。重啟後打開 `/inspiration/<slug>` 與 `/zh-TW/inspiration/<zhSlug>`：

- 標題是效果名稱
- 封面與 alt 正確
- 右欄舞台可玩（指標、點擊、鍵盤）
- `/inspiration` 展牆 hover 有預覽反應
- reduced motion 下是靜態堆疊

## Step 5：需要時才由使用者下達 commit + push 觸發部署

只改 `content/` 不用部署。改了 demo、registry 或頁面程式才需要新版本上線：
agent 交付本機驗證輸出與待送出檔案清單，**由使用者明確下達 `commit & push` 後代為執行限定範圍**
觸發 Workers Builds 自動執行 `pnpm build:worker`（含 `prebuild:worker`）與
`npx wrangler deploy`；agent 不自行跑本機 `build:worker` 或 `wrangler deploy`
（見 `.cursor/rules/052-release-authority.mdc`）。

## Step 6：同步正式站（由使用者下達）

見 `.cursor/rules/046-content-publishing.mdc` 第四節。sync 不會刪除舊文件，
搬移或改名後要手動刪除正式站的舊條目。

## Step 7：驗證正式站

- `/inspiration/<slug>` 與 `/zh-TW/inspiration/<zhSlug>` → 200，舞台可玩
- 舊的 `/blog/<slug>`（若曾誤放）→ 404
- `/sitemap.xml` 只有靈感庫 URL
- `TechArticle`（與有舞台時的 `HowTo`）JSON-LD 零錯誤

## 檢查清單

- [ ] 放在 `content/inspirations/`，不是 `content/posts/`
- [ ] 標題是效果名稱（英中對應）
- [ ] frontmatter 必填欄位齊全
- [ ] `sourceProject`／內部 `sourcePath` 至少填一項，英中「Where this effect lives／這個效果做在哪裡」齊全、在 FAQ 之外且無 repo 路徑外洩（050 三之一）
- [ ] 有 `demo` block，`inlineKey` 三方一致
- [ ] demo 可玩，算式有測試
- [ ] 封面母題已在 `THEMES` 登記且朱印存在
- [ ] 本機兩語系頁面目視通過
- [ ] 有程式改動才由使用者 push 觸發 Workers Builds
- [ ] 正式站已同步並驗證 200，舊路徑 404

## 參照

- `.cursor/rules/050-inspiration-authoring.mdc`
- `.cursor/rules/046-content-publishing.mdc`
- `.cursor/rules/047-blog-authoring.mdc`
- `design-system/pages/inspiration.md`
