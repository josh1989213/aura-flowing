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

## Step 1：寫文章

1. `content/posts/<slug>.md`，frontmatter 依 `.cursor/rules/047-blog-authoring.mdc`
2. 英文在前，`<!--:zh-TW-->` 之後中文
3. `cover: <slug>-cover.webp`、`ogImage: <slug>-og.webp`
4. `coverAlt` 先寫草稿（圖生成後再依實際構圖修正）

## Step 2：生成封面

```powershell
cd apps/web
node scripts/make-cover.mjs --slug <slug>
```

- 新 slug 會自動由 `hash(slug)` 選一個主題，避免與既有文章撞圖
- 想指定構圖：`--theme <theme>`，或在 `THEMES` 加自己的 slug
- 三個 preset（cover / card / og）會一次寫入 `content/media/`
- 超過大小上限時品質會自動下調；仍超過則**報錯**，需要簡化構圖

檢查輸出：

```powershell
Get-ChildItem ../../content/media/<slug>-*.webp | Select-Object Name, Length
```

## Step 3：補 coverAlt

依實際構圖更新 frontmatter 的 `coverAlt`：

- 主體＋材質＋品牌標記＋朱印位置
- 80–125 字元，單句，不以「image of」開頭
- 每篇不同

## Step 4：本機驗證

dev server（:5174）跑著的前提下：

```powershell
$env:SEED_ADMIN_EMAIL='dev@aura.local'
$env:SEED_ADMIN_PASSWORD='dev-password-123'
pnpm --filter web seed
```

打開 `/blog/<slug>` 與 `/zh-TW/blog/<zhSlug>`，確認：

- 卡片與文章頁顯示正確封面
- alt 文字正確
- 程式碼區塊與內文完整

## Step 5：需要時才部署

只改 `content/` 不用部署。改了程式（元件、腳本、collection）才：

```powershell
pnpm --filter web build:worker
$env:CLOUDFLARE_ACCOUNT_ID='cd7b540f1629801932098c2f55cc372c'
cd apps/web; npx wrangler deploy
```

## Step 6：同步正式站

見 `.cursor/rules/046-content-publishing.mdc`：

```powershell
$env:SEED_BASE_URL='https://aura-flowing.com'
$env:SEED_ADMIN_EMAIL='<向使用者索取>'
$env:SEED_ADMIN_PASSWORD='<向使用者索取，不存檔>'
pnpm --filter web seed
```

## Step 7：驗證正式站

抓 `https://aura-flowing.com/blog/<slug>` 與
`https://aura-flowing.com/zh-TW/blog/<zhSlug>`，確認 200、title 正確、
封面與 OG 圖可取得。

## 檢查清單

- [ ] frontmatter 必填欄位齊全（047）
- [ ] 三個 preset 都生成且在上限內（048）
- [ ] `coverAlt` 與實際構圖一致、每篇不同
- [ ] 本機頁面目視通過
- [ ] 若有程式改動，已部署
- [ ] 正式站已同步並驗證 200

## 參照

- `.cursor/rules/046-content-publishing.mdc`
- `.cursor/rules/047-blog-authoring.mdc`
- `.cursor/rules/048-blog-media.mdc`
- `design-system/pages/blog.md`
