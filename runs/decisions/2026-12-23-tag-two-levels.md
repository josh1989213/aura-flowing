# Decision：標籤兩層樹與 repo-first 靈感庫內容

## 背景

展牆的篩選 chips 直接列出 `tags` collection 的全部標籤，於是
`ScrollTrigger`、`motion` 這種其實屬於 GSAP 的項目與 `GSAP` 並列，
清單又長又平。同時，靈感庫文章只能從後台手動建立，標籤也只能靠
`slugify(title)` 猜 slug（`three.js` 會變成 `three-js`）。

## 選項與決定

- 選項 A：維持扁平標籤，只做排序與去重。
- 選項 B：在 `tags` 加自關聯 `parent`，兩層樹，全站共用一份字典。
- 選項 C：靈感庫改用獨立的 `stacks` collection。
- **決定**：選項 B。一棵樹、一份字典、posts / projects / inspirations
  共用；C 會讓 `GSAP` 在兩個 collection 各存一份，且只整理到靈感庫。

同時決定內容採 **repo-first**：

- `content/tags.md`（一行 `slug | title | parent`）是標籤樹的唯一來源，
  由 `sync-core.ts` 的 `syncTags()` 建立並 PATCH `parent`。
- `content/inspirations/<slug>.md` 是靈感庫文章來源，正文支援
  ```` ```demo ```` 與 ```` ```ts filename=... ````，分別轉成
  `demoStage` / `codeSample` block。

## 影響

- `Tags` collection 新增 `parent`（migration `20261223_064446_tags_parent`）。
- 展牆 chips 改為只列上層標籤；選上層時用 `descendantIds` 連子項一起篩選
  （`lib/tag-tree.ts`、`filterByStack` 第三參數改為 id 集合）。
- `sync-content.ts` / `seed.ts` 的計數多了 inspirations。
- `decideLogs/08-content-model.md` 與 `design-system/pages/inspiration.md`
  已同步更新。
