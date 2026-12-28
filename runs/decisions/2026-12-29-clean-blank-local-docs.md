# Decision：清除本機 D1 空白 shell 文件與查詢層防護

## 背景

本機 `/blog` 與 `/inspiration` 出現多張沒有標題、沒有內文、連結為 `/blog/undefined`、`/inspiration/undefined` 的空白卡片。直接查 `apps/web/.wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite` 確認：`posts` 有 33 列但 id `1–22` 無任何 `posts_locales` 列；`inspirations` 有 10 列但 id `1–5` 無任何 `inspirations_locales` 列。這 27 筆 `_status='published'` 的 parent shell 是先前中斷的本機 seed 留下的；Payload 在 Workers/D1 上非原子寫入，重試時又只以 slug（存在於 `*_locales`）找既有文件，因此疊出重複 shell。正式站 `https://aura-flowing.com` 查證為正常（11 篇 posts、5 篇 inspirations，0 個 `/undefined`）。

## 選項與決定

- **選項 A（只清資料）**：手動刪掉 27 筆 shell。見效快，但下一次中斷 seed 仍會復發。
- **選項 B（清資料 ＋ 查詢層防護）**：先停 dev servers、以 SQLite 精準刪除無 locale 的 27 筆 parent 與其關聯列（`*_rels`、`payload_locked_documents_rels`），之後把 `apps/web/lib/queries.ts` 的 `PUBLISHED` 包成 `PUBLISHED_LOCALIZED = { and: [PUBLISHED, { slug: { exists: true } }] }`，讓所有 localized 查詢都要求 `slug` 存在。
- **決定**：採 **選項 B**。`upsert` 不改（D1 非原子本質不變，查詢防護才是主要屏障）；以 `lib/queries.test.ts` 驗證 `getPosts`、`getInspirations`、`resolveLocalizedSlug` 的 `where` 都帶 `slug.exists: true`。

## 影響

- 本機 D1 回復 11 篇 posts（22 locale 列）、5 篇 inspirations（10 locale 列），`PRAGMA foreign_key_check` = 0；`SYNC_SECTIONS=posts,inspirations` 冪等 sync 成功且未再產生 shell。
- 任何殘留或未来中斷造成的 locale-less shell 都不會再被列表、詳情頁、sitemap 或 slug 解析渲染。
- 正式站資料未受影響；不需 agent 執行任何遠端部署，正式站更新仍由使用者授權 push → Workers Builds。
