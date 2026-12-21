# Decision：部落格 SEO 深度稽核與修復

## 背景

第一輪 SEO 工作（`specs/010-seo-growth`）補上了 robots、sitemap 與 JSON-LD 的
骨架。用 `aura-seo` 流程回頭稽核，發現骨架正確但內容層是空的：sitemap 的
hreflang 對本地化 slug 是錯的、文章之間沒有任何內部連結、沒有 RSS、沒有
tag / category 落地頁、文章沒有錨點與目錄、meta 缺 `metadataBase` 與 twitter 卡。

## 選項與決定

- 選項 A：只修索引層的錯誤，內容層另開任務。
- 選項 B：一次做完索引層、meta、JSON-LD、文章內部連結、RSS 與集合頁。
- **決定**：選項 B。這些缺口互相依賴：內部連結要先有 tag 頁才有地方指，
  TOC 錨點同時是 `BlogPosting` 的資料來源，`metadataBase` 又是所有 OG 圖的前提。
  分開做會重複改同一批檔案。

關鍵取捨：

1. **sitemap 的 alternate 從文件推導**（`getLocalizedEntries` 依 id 配對各語系 slug），
   而不是從當前語系 slug 重算。後者會產生不存在的 URL，Google 會整組丟棄 hreflang。
2. **RSS 放在 app 根目錄 `/feed.xml`**，因為 middleware 的 matcher 會跳過含點的
   路徑，不會被 rewrite 進 locale segment；語系改用 `?locale=zh-TW`。
3. **tag / category 頁不設 noindex**：有內容就該被索引，它們是文章叢集的骨幹。
4. **文章內部連結手動寫進 md**，不是自動生成。自動相關連結容易產生無意義的
   互相指涉，手寫才能保證語意。

## 影響

- `apps/web/app/sitemap.ts`、`app/feed.xml/route.ts`（新）、
  `app/(frontend)/[locale]/(site)/blog/tag/[slug]`、`blog/category/[slug]`（新）
- `apps/web/lib/queries.ts` 新增 `getLocalizedEntries`、`getTags`、`getCategories`、
  `getTagBySlug`、`getCategoryBySlug`、`getPostsByTag`、`getPostsByCategory`、`getRelatedPosts`
- `apps/web/lib/jsonld.ts` 新增 `collectionPageJsonLd`、`itemListJsonLd`，並強化 `BlogPosting`
- `apps/web/components/blog/RichText.tsx` 新增 `extractHeadings`、`slugifyHeading` 與 heading 錨點
- `apps/web/lib/lexical-from-markdown.ts` 現在解析行內連結（否則文章內部連結不會進正式站）
- `content/posts/*.md` 七篇互相加連結
- `decideLogs/03-site-layout.md`、`design-system/pages/blog.md`、
  `design-system/pages/README.md`、`decideLogs/09-seo.md`
