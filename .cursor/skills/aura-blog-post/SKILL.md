---
name: aura-blog-post
description: 端到端部落格文章流程 — 選級距、寫 content/posts/*.md、生成封面圖並最佳化、補 coverAlt、本機 seed 目視、部署（若有程式改動）、同步正式站並驗證。使用者說「寫文章」「新增文章」「改封面」時載入。
---

# AURA Blog Post

> 一篇文章從草稿到正式站的可重複流程。
> 規則細節在 `.cursor/rules/046` / `047` / `048`，此處只給步驟。

## Step 0：分流

依 `.cursor/skills/aura-task-router/SKILL.md` 標記級距。
只改文案 → L1。改 frontmatter／換圖 → L2。新頁面、新 collection 欄位、
動到 Worker 寫入路徑 → L3。

**若是靈感庫條目（`/inspiration` 的可玩 demo），不要走這條流程**，
改走 `.cursor/skills/aura-inspiration-post/SKILL.md` 與
`.cursor/rules/050-inspiration-authoring.mdc`。

## Step 0.5：選定主查詢

讀 `decideLogs/09-seo.md` 的關鍵詞表，選定本篇的主查詢：

1. 在表中找到本篇要負責的那一列（URL 對應）。
2. 若沒有對應列，先確認其他頁面沒有占用同一個查詢（避免 cannibalization），
   再新增一列。新增或重排查詢需要跑流水線：

   `keyword-research`（找候選）→ `keyword-discovery`（擴充）→
   `keyword-clustering`（去重分群）→ `keyword-opportunity`（排序）→
   `keyword-mapping`（指派到 URL）

   這些是 `.agents/skills/` 裡的外部 skill。
3. 主查詢必須可追溯至事實來源（既有文章、`content/settings.md` 的技能與地點、
   tags、demo 清單）。
4. 英文與中文是兩套查詢：`title` 對英文查詢，`zhTitle` 對中文查詢。

只查表選詞屬於 L2；修改關鍵詞表本身屬於 L3。

## Step 1：寫文章

1. `content/posts/<slug>.md`，frontmatter 依 `.cursor/rules/047-blog-authoring.mdc`
2. 英文在前，`<!--:zh-TW-->` 之後中文
3. `cover: <slug>-cover.webp`、`ogImage: <slug>-og.webp`
4. `coverAlt` 先寫草稿（圖生成後再依實際構圖修正）
5. 補 `sourceProject`（可玩作品 slug）或 `sourcePath`（**內部**真實來源檔，絕不公開）至少一項，
   並在英中開場後各寫一節 `## Where this effect lives`／`## 這個效果做在哪裡`
   （含 `/works/<slug>` 與 `/demo/<slug>` 或首頁區塊說明，以及靈感庫文章連結，
   不寫任何 repo 檔案路徑，見 `047` 二之一節）

## Step 2：生成封面

先回答「這篇的圖該長什麼樣」：封面是**該篇主題的視覺化 + 朱印**，
不是預設一張墨。翻 `.cursor/rules/048-blog-media.mdc` 的母題表：

- 有合適的既有母題 → 在 `THEMES` 加該 slug 的一筆（含 `motif`）
- 沒有 → 直接改 `make-cover.mjs`，在 `coverSvg()` 新增繪製分支

```powershell
cd apps/web
node scripts/make-cover.mjs --slug <slug> --theme <slug>
```

- 新 slug 必須在 `THEMES` 顯式加一筆；沒加時 hash 會挑一個既有主題，
  等於又拿到別的母題，這只是保底，不是流程
- 改了 `make-cover.mjs` 的共用碼 → 先跑 `node scripts/check-visual-tokens.mjs`，
  再生成一篇既有文章的圖，確認舊母題輸出沒被改壞
- 三個 preset（cover / card / og）會一次寫入 `content/media/`
- 超過大小上限時品質會自動下調；仍超過則**報錯**，需要簡化構圖

檢查輸出與圖片：

```powershell
Get-ChildItem ../../content/media/<slug>-*.webp | Select-Object Name, Length
```

打開圖目視：母題是否表達文章主題、朱印是否在。不符就改圖重生成，
不要接受默認輸出。

## Step 3：補 coverAlt

依實際構圖更新 frontmatter 的 `coverAlt`：

- 主體＋材質＋品牌標記＋朱印位置
- 80–125 字元，單句，不以「image of」開頭
- 每篇不同

## Step 4：本機驗證

本機 seed 走 `getPlatformProxy` + Payload Local API，必須**先停 dev servers**
（見 `.cursor/rules/045-local-dev.mdc` 第三之一節）：

```powershell
.\scripts\dev-servers.cmd -Stop
pnpm --filter web seed
.\scripts\dev-servers.cmd -Restart
```

不需 `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`；5174／8789 仍被佔用時
seed 會主動拒絕執行。**同時只能跑一個 seed process**：行程級鎖
`apps/web/.wrangler/state/v3/.seed.lock` 會擋下第二個 process；循序執行，
或用 `SYNC_ONLY_INSPIRATION=<slug>` 切片。重啟後打開 `/blog/<slug>` 與 `/zh-TW/blog/<zhSlug>`，確認：

- 卡片與文章頁顯示正確封面
- alt 文字正確
- 程式碼區塊與內文完整

## Step 5：需要時才由使用者下達 commit + push 觸發部署

只改 `content/` 不用部署。改了程式（元件、腳本、collection）才需要新版本上線：
agent 交付本機驗證輸出與待送出檔案清單，**由使用者明確下達 `commit & push` 後代為執行限定範圍**
觸發 Workers Builds 自動執行 `pnpm build:worker`（含 `prebuild:worker`）與
`npx wrangler deploy`；agent 不自行跑本機 `build:worker` 或 `wrangler deploy`
（見 `.cursor/rules/052-release-authority.mdc`）。

## Step 6：同步正式站（由使用者下達）

見 `.cursor/rules/046-content-publishing.mdc`：

```powershell
$env:SEED_BASE_URL='https://aura-flowing.com'
$env:SEED_ADMIN_EMAIL='<向使用者索取>'
$env:SEED_ADMIN_PASSWORD='<向使用者索取，不存檔>'
pnpm --filter web seed
```

## Step 7：驗證正式站

抓 `https://aura-flowing.com/blog/<slug>` 與
`https://aura-flowing.com/zh-TW/blog/<zhSlug>`，確認：

- 200、title 正確、封面與 OG 圖可取得
- `<link rel="canonical">` 指向自身語系，且 `<link rel="alternate" hreflang>` 成對
- 文章 URL 已出現在 `/sitemap.xml`
- `BlogPosting` JSON-LD 可被 Rich Results Test 解析（零錯誤）
- `/zh-TW` 版本內文是中文，不是英文 fallback

## 檢查清單

- [ ] frontmatter 必填欄位齊全（047）
- [ ] `sourceProject`／內部 `sourcePath` 至少填一項，英中「Where this effect lives／這個效果做在哪裡」齊全、可玩與靈感庫連結可點，且正文無 repo 檔案路徑（047 二之一）
- [ ] 封面母題表達文章主題、朱印存在，且已在 `THEMES` 顯式登記（048）
- [ ] 三個 preset 都生成且在上限內（048）
- [ ] `coverAlt` 與實際構圖一致、每篇不同
- [ ] 本機頁面目視通過
- [ ] 若有程式改動，已由使用者 push 觸發 Workers Builds（agent 不自行 deploy）
- [ ] 正式站已同步並驗證 200
- [ ] 主查詢已在 `decideLogs/09-seo.md` 登記且無重複
- [ ] 文章 URL 已出現在 `/sitemap.xml`，canonical 與 hreflang 正確
- [ ] `BlogPosting` JSON-LD 驗證零錯誤
- [ ] `/zh-TW` 版本是真中文

## 參照

- `.cursor/rules/046-content-publishing.mdc`
- `.cursor/rules/047-blog-authoring.mdc`
- `.cursor/rules/048-blog-media.mdc`
- `design-system/pages/blog.md`
