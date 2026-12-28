# Decision：建築日照內容集群（三案集群化與共用舞台）

## 背景

使用者已收到三案構思（A 分段進度、B 旋轉×影子運動學、C 暮色可見性），
選擇「三案都發成集群，先寫出計畫」。三案都源自
`apps/demos/architecture-studio` 已實作的真實常數（`sun.ts`、`progress.ts`、
`TowerScene.tsx`），但各自有不同的開發歷程與可玩切入點，適合發成
「部落格（開發歷程）→ 靈感庫（成果展示＋部分代碼）」的雙向內容集群。

查證既有接線後發現兩個會直接影響 AEO 的缺口：
`apps/web/app/sitemap.ts` 只輸出 `posts` 與 `projects`，不含 `inspirations`；
`apps/web/app/llms.txt/route.ts` 只列頂層頁面與 blog。若不同時補上，
三則新靈感庫成果很難被搜尋引擎與 AI 助手發現。

## 選項與決定

- 選項 A：三個獨立 inline demo，各自實作垂直捲軸 bar。
  → 不採：三份滑軌的 `role="slider"`、鍵盤、阻尼、預算重複，容易漂移。
- 選項 B：共用 `DaylightBar` 垂直滑軌＋三組純函式，三個 demo key 各自三方一致。
  → **決定 B**（経使用者確認）：複用 `CardStack3D.tsx` 的互動契約與
  `progressFromVertical`／`previewProgress`，三個 thin demo 只換 `draw(p)`
  與 mono 讀數；three.js 只在 B 的舞台按需動態載入，展牆預覽一律 2D。
- 索引範圍：
  → **決定一併納入**（経使用者確認）：`sitemap.ts` 加 `inspirations`、
  `queries.ts` 泛化 `getLocalizedEntries`、`llms.txt` 加 Inspirations 清單、
  `decideLogs/09-seo.md` 依關鍵詞流水線新增 6 組英中主查詢。

其他定案：

- 朱色白名單已用滿 7 處（UX-029），新滑軌、刻度與讀數一律用靛藍與墨色，
  封面只保留既有 AF 朱印（白名單第 1 處），不新增 UX 決策。
- 展牆 hover 沿用 `previewProgress(elapsed, 3000) * 0.45` 均速時間軸，
  不讀游標位置，避免移入即跳中段（UX-030）。
- 三篇部落格與三則靈感庫採英中雙語（英文在前、`<!--:zh-TW-->` 之後中文），
  標題符合各自規則：部落格是明確開發問題，靈感庫是效果名稱。

## 影響

- 新增 `specs/018-architecture-daylight-cluster/`（plan + tasks）。
- 新增 3 個 `DEMO_KEYS`，必須同步 `registry.ts`、`Inspirations.ts` 與
  `design-system/pages/inspiration.md` 的清單。
- `apps/web/scripts/make-cover.mjs` 新增 `sunpath`、`shadow-plan`、
  `dusk-band` 三個母題分支，覆蓋三篇封面與三則靈感庫封面。
- `sitemap.xml` 的 URL 數會增加 6 篇靈感庫（英中）；`llms.txt` 增加
  Inspiration 清單；主查詢表新增 6 列，不與既有列重複。
- 全流程完工前跑 `pnpm typecheck`／`pnpm lint`／`pnpm test`／`pnpm check`，
  本機同步目視；commit／push／deploy／正式站 seed 由使用者下達
  （`.cursor/rules/052`）。
