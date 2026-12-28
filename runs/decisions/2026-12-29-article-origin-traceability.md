# Decision：文章出處與可玩入口溯源（A + B）

## 背景

目前全站 16 篇文章（`content/posts/` 11 篇、`content/inspirations/` 5 篇）都只描述效果本身，沒有告訴讀者「這個效果實際做在哪個作品／哪一支原始碼、哪裡可以親自操作」。最明顯的斷層是建築日照集群的 6 篇新文章：它們分析了 `sun.ts`／`TowerScene.tsx`／`daylight-cluster.ts` 的取捨，卻沒有任何一篇連到 `/works/architecture-studio` 或可玩入口 `/demo/architecture-studio`。讀者看完文章無法走進作品，搜尋引擎與 AEO 也無法把文章與作品關聯起來。

既有路由已備妥：`content/projects/architecture-studio.md` 的 `demoSlug`／`demoKind: embedded` 經由 `/works/[slug]` 與 `/demo/[slug]` 指向 `/demos/architecture-studio/`，不需要新路由。

## 選項與決定

- **選項 A（純內容）**：在 16 篇英中正文加入固定 H2「Where this effect lives／這個效果做在哪裡」，手寫作品連結與原始碼位置。優點是零程式改動；缺點是無法結構化查詢、無法由元件統一呈現、每篇文章容易漏寫或寫錯連結。
- **選項 B（結構化資料＋共用元件）**：`Posts`／`Inspirations` 新增 `sourceProject`（relationship → `projects`）與 `sourcePath`（text），由 `OriginCallout.tsx` 在文章頁統一渲染作品與 demo 連結，並補進 JSON-LD。優點是單一事實來源、可随內容同步；缺點是要動 collection 欄位、sync 腳本與元件。
- **選項 C（互動式出處橫幅）**：在文章頁嵌預覽影片或 iframe。缺點是增加 payload 與載入成本，且會干擾 049 的 RSC payload 與 UX-029 朱色白名單。
- **決定**：採 **A + B**。
  - 可玩 demo 作品（6 篇集群）填 `sourceProject: architecture-studio` + `sourcePath`，由 `demoAction()` 決定是否顯示 `/demo/architecture-studio`；文章正文也明寫可玩入口與「本頁舞台是 2D 濃縮版、完整 3D 投影在作品 demo 裡」的關係。
  - 網站本體效果（其餘 10 篇）以 `sourcePath` 指向真實元件檔（如 `apps/web/components/hero/InkScene.tsx`）並點名首頁／全站區塊，不硬湊不存在的 `sourceProject`。
  - `sourceProject`／`sourcePath` 皆選填、不 locally 翻倍；`sourceProject` 在 frontmatter 存 project slug，sync 時解析為 project id，未知 slug 必須明確報錯。
  - 不新增規則檔，而是更新既有 RULES／SKILLS／AGENTS.md 與頁面規格，維持 `check:rules` 索引一致。
- **後續收斂（2026-12-29，見 `runs/decisions/2026-12-29-hide-source-path.md`）**：`sourcePath` 改為內部欄位，前台不公開任何 repo 路徑，改導向靈感庫文章；本決定中「點名真實原始碼檔／顯示 `sourcePath` mono 標籤」的部分已被取代。

## 影響

- `Posts`／`Inspirations` collection、`payload-types.ts`、`content-loader.ts`、`sync-core.ts`、`local-client.ts` 增加兩欄，既有 16 篇同步時需補 frontmatter。
- 文章頁 `<header>` 後、封面 `<figure>` 前多一塊 `<OriginCallout />`：只用 1px 線與既有靛藍 token、圓角 0、無 box-shadow、零新增朱色；所有字串走 `next-intl`。
- JSON-LD 在 `sourceProject` 存在時補 `about` 作品頁 URL，不覆蓋既有 `isPartOf: WebSite`。
- `docs`／規則面：`decideLogs/08-content-model.md`、`AGENTS.md` 4.4、`047`／`050`／`046` rules、兩個 aura-post skills、blog／inspiration 頁面規格同步更新。
- 正式站需由使用者明確授權後分批 seed（`SYNC_SECTIONS=posts`、`SYNC_ONLY_INSPIRATION=<slug>`），避免免費 Worker 10ms CPU 上限；agent 不執行 commit／push／deploy／正式站 seed。
