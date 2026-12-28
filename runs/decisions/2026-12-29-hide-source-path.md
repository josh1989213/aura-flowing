# Decision：隱藏原始碼路徑，改導向靈感庫文章

## 背景

019「文章出處與可玩入口溯源」上線後，`<OriginCallout />` 直接把 frontmatter 的 `sourcePath`（如 `apps/demos/architecture-studio/src/scene/TowerScene.tsx`）顯示成前台 mono 標籤，16 篇英中正文與部分 ` ```ts filename=...` caption 也點名真實 repo 檔案路徑。使用者明確表示不想讓有心人士取得原始碼位置，要求改寫成「想知道怎麼做可以參考靈感庫的文章」。

同時確認：`apps/web/lib/jsonld.ts` 與兩頁 `generateMetadata` 都沒有輸出 `sourcePath`，只需收斂元件與文章正文。

## 選項與決定

- **選項 A（連欄位一起移除）**：從 `Posts`／`Inspirations` collection、`content-loader`、`sync` 與所有 frontmatter 移除 `sourcePath`。優點是資料面零殘留；缺點是失去內部溯源與技術除錯線索，且需重跑型別與 sync 暖機。
- **選項 B（保留為內部欄位，前台不揭露）**：frontmatter 與 Payload 後台继续記錄真實 `sourcePath`，但 `<OriginCallout />`、文章正文、JSON-LD、metadata 全不輸出；改顯示靈感庫文章連結（有對應條目連特定 `/inspiration/<slug>`／`zhSlug`，其餘連 `/inspiration`），由 `apps/web/lib/origin.ts` 集中對應。
- **決定**：採 **選項 B**。
  - `OriginCallout` 保留 `sourcePath` prop 型別向後相容，但絕不渲染其值；`origin.sourceLabel` 改為 `origin.inspirationLink`（en：`Want to know how it's made? Browse the inspiration notes`；zh-TW：`想知道怎麼做？可以參考靈感庫的文章`）。
  - 16 篇英中正文移除所有 `apps/` 檔路徑、`../../apps/...` 連結與 `filename=` caption，補上對應靈感庫文章／列表連結。
  - `scripts/content-origin.internal.test.ts` 掃描 16 篇公開正文，攔截 `apps/`、`filename=`、`.ts/.tsx`、`../../`；`OriginCallout.test.tsx` 以負向斷言攔截路徑渲染。
  - 同步改寫 `AGENTS.md` 4.4、`.cursor/rules/047`／`050`、`aura-blog-post`／`aura-inspiration-post` skills、`design-system/pages/blog.md`／`inspiration.md`、`decideLogs/08-content-model.md`、`specs/019-*` 與原決策紀錄。

## 影響

- 前台文章的「這個效果做在哪裡」仍保留完整互動作品／可玩 Demo 連結，但不再暴露任何 repo 原始碼位置；讀者被引導至靈感庫文章取得做法說明。
- Payload collection 與 `content/` frontmatter 欄位不變，既有 sync 流程不需破壞性變更；正式站需由使用者明確授權後分批 seed 才會套用新正文。
- 兩項安全 gate（`OriginCallout.test.tsx`、`content-origin.internal.test.ts`）與 `OriginCallout.keys.test.ts` 讓未來的文章或元件改動無法再次外洩路徑。
