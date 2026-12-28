# 2026-12-29 DEV

## 隱藏原始碼路徑＋清除本機空白文章卡片

- 使用者回饋：`sourcePath` 不可公開，改導向靈感庫文章；靈感庫與部落格列表出現空白且點不開的卡片。
- 決策：`runs/decisions/2026-12-29-hide-source-path.md`、`runs/decisions/2026-12-29-clean-blank-local-docs.md`。
- `OriginCallout` 移除 `sourcePath` 渲染，改為 `origin.inspirationLink` 連結；`apps/web/lib/origin.ts` 集中英中配對與 `/inspiration` 後備。
- 16 篇英中文章 (`content/posts/*.md`, `content/inspirations/*.md`) 公開正文移除所有 `apps/`、檔名與 `filename=` caption，改寫為作品／Demo ＋ 靈感庫文章導引；frontmatter `sourcePath` 保留為內部欄位。
- 本機 D1 清除 27 筆無 locale 的 published shell（posts 1–22、inspirations 1–5），`queries.ts` 全面改用以 `slug: { exists: true }` 強化的 `PUBLISHED_LOCALIZED`。
