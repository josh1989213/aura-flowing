# Decision：咖啡杯 Demo 第二十一輪（本機建置刷新＋封面抽幀）

## 背景

使用者回報本機 `http://localhost:5174/zh-TW/demo/咖啡品牌` 仍顯示舊版米白報紙／右側大杯畫面，並要求 `/works` 作品卡封面圖改為新 hover 影片的第 1 秒。

查證結果：

- **本機舊畫面根源**：`apps/web/public/demos/coffee-roastery/` 是 gitignored 建置產物，時間戳 2026/12/29 13:08，`index.html` 指向舊 bundle `index-DaSvy5fx.js`；`apps/demos/coffee-roastery/dist/` 已於 2027/1/1 19:48 建出 `index-tz2zmkV2.js`。`next dev -p 5174` 直接服務 `public/`，而 `scripts/build-demos.mjs` 只在 CI `prebuild:worker` 時複製，本機 dev 不自動同步。正式站由 Workers Builds 每次跑 `prebuild:worker` 建最新 dist，不受影響。
- **封面圖**：`content/media/coffee-roastery-preview.webp`（1280×800 WebP、11.9 KB）對應舊影片；新 hover 影片為 `content/media/coffee-roastery-preview.mp4`（1400×720、3 秒、H.264，轉自 `0101.mp4`）。`sync-core.ts` 的 `media()` 以檔名查到既有記錄時會 PATCH 重新上傳 bytes，故同名覆寫 webp 後跑 seed 可更新 R2，不需先刪檔。

## 選項與決定

- **本機刷新（使用者選定）**：只執行 `node scripts/build-demos.mjs coffee-roastery` 更新 public 產物並硬重新整理瀏覽器；不改 dev 啟動流程，不重建全部 demo。
- **封面抽幀（使用者選定）**：從 `content/media/coffee-roastery-preview.mp4` 第 1 秒抽單幀覆寫 `content/media/coffee-roastery-preview.webp`。為避免 1400×720（35:18）拉伸成 1280×800（16:10），以等比例放大裁切 `scale=1280:800:force_original_aspect_ratio=increase,crop=1280:800` 填滿 16:10 卡片；若構圖被裁掉主體，則保留原比例 1400×720 讓卡片 `object-cover` 裁切，與 hover 影片顯示一致。輸出 WebP q80，與既有 poster 格式一致。
- **同步與授權（052 明確授權閘門）**：commit/push 與正式站 seed 皆待使用者明確下達後由 agent 執行，憑證只走環境變數不入檔案／log。
- **本機封面生效（額外必要動作）**：本機 D1/R2 的 `coffee-roastery-preview.webp` 是已存在舊檔；`pnpm --filter web seed` 的 `SYNC_SECTIONS=media` 只上傳 maker portrait，並不會重新上傳作品卡封面。需先停 dev servers 再以 Local API `client.media('coffee-roastery-preview.webp', ...)` PATCH，`SYNC_SECTIONS=projects` seed 才會把新的 media id 寫入 `projects.thumbnail` / `cardPoster` / `heroMedia`。
- **正式站 REST PATCH 陷阱（第二十一輪實測）**：正式站 `SYNC_SECTIONS=media` 的 REST `PATCH /api/media/:id` 不會覆寫 R2 bytes，反而另存 `coffee-roastery-preview-1.webp`（R2 原檔仍 12,234 bytes）。最終以 `POST /api/media` 上傳新 bytes（id 260，30,424 bytes），再 `PATCH /api/projects/3` 把 `thumbnail` / `cardPoster` / `heroMedia` 指向新 id，並刪除 PATCH 產生的 `-1` 殘檔；`/api/media/file/coffee-roastery-preview.webp` 已與本機檔案逐位元組一致。`.cursor/rules/048` 已補上此差異。

## 影響

- `apps/web/public/demos/coffee-roastery/`：gitignored 產物重建，不入 git；本機 iframe 立即顯示新版河岸咖啡 demo。
- `content/media/coffee-roastery-preview.webp`：新封面（1280×800 WebP q80、30.4 KB）；`cardPoster` / `thumbnail` / `heroMedia` 指向新 media id，poster 與影片第 1 秒一致。
- `specs/022-coffee-cup-reflection/tasks.md`：補 T-129–T-132。
