# Decision：部落格封面、圖片優化模組與 OG 圖

## 背景

`Posts.cover` 是必填 upload，但 `content/posts/*.md` 都沒有 `cover`，
seed 時上傳的是純色 SVG 佔位圖，`alt` 也是硬編碼的 `<title> cover`。
文章頁 metadata 只有 title / description，分享到社群時沒有預覽圖。
Media 沒有 imageSizes，前台 `<img>` 也不經 Next 圖片優化，上傳什麼就送什麼。
任務級距 L3 Heavy（內容模型變更 + migration + 跨層改動），
計畫見 `blog_cover,_media_optimizer_and_og_image_ca40c863`（`.cursor/plans/`）。

## 選項與決定

### 1. 封面圖的來源

- 選項 A：從正式站截圖 Hero 墨暈場景。需要瀏覽器自動化（工作區沒有），
  而且 shader 的幀會隨機器、時間不同，每次產出都不一樣。
- **決定**：選項 B，用程式繪製。`scripts/make-cover.mjs` 以
  mulberry32 PRNG（seed = hash(slug)）畫出墨暈、同心圓環與朱印，輸出 SVG。
  同一篇 + 同一 seed 永遠長得一樣，可重現、可 diff、不需 GPU。

顏色從 `apps/web/app/tokens.css` 在執行時解析，單一真實來源仍是 token 檔
（`check-visual-tokens` 也掃 `scripts/`，所以不能內嵌 hex）。

### 2. 一張圖還是三張

- 選項 A：每個表面各用一張不同的圖。
- **決定**：選項 B，同一構圖裁三種比例：21:9（文章頁 2520×1080）、
  16:10（列表卡 1600×1000）、1200×630（OG）。主體（印章與最濃的墨心）
  放在中央 16:10 安全區內，21:9 裁切時左右留白被裁掉也不影響內容。

### 3. 圖片優化的位置

- 選項 A：Cloudflare Images / Image Resizing 在邊緣轉檔。需要另外開啟與計費。
- 選項 B：Payload `imageSizes` + sharp 在上傳時轉檔。會長出多份檔案，
  且 sharp 要跑在 Worker 內（Worker 大小與 CPU 都吃緊，見 `decideLogs/02`）。
- **決定**：選項 C，上傳前用腳本壓縮（`scripts/optimize-media.mjs`，
  sharp 已在根 node_modules）。CMS 只存一份已經最佳化的檔案，
  瀏覽器下載的就是它，Worker 不增加任何負擔。

每個 preset 都有位元組上限（cover 300 KB、card 200 KB、og 150 KB），
超過就逐級降 quality，降到 50 仍超標則直接報錯，不靜默送出肥檔案。

### 4. OG 圖欄位

- 選項 A：只重用 cover。簡單，但 21:9 的圖在社群卡片會被裁得不好看。
- **決定**：選項 B，`Posts` 新增可選的 `ogImage`（upload → media），
  未填時 metadata 退回使用 `cover`。metadata 以 `siteUrl()` 把相對 URL
  轉成絕對 URL，因為 crawler 不接受相對路徑。

### 5. 替代文字

`Media.alt` 不在地化，所以 frontmatter 用單一 `coverAlt`，
寫一句中英都能讀的描述。`sync-core` 的 `media()` 新增 `alt` 參數，
文章同步傳 `coverAlt ?? title`，OG 圖傳 `<title> (social card)`。
列表頁縮圖維持 `alt=""`（裝飾性），文章頁使用 `cover.alt`。

## 影響

- `posts` 與 `_posts_v` 各多一個 `og_image_id` 欄位：
  migration `20261219_190035_add_post_og_image.ts`。
  本機 D1 的 `payload_migrations` 只有一筆 `dev`，migration 以 `dev` push
  套用，這支以 wrangler 手動 ALTER 套到本機；正式站用匯出的 SQL 套用。
- 新增 `content/media/*.webp`（每篇文章 3 張，共 12 張）。
- 新增 `media:cover` / `media:optimize` 指令（apps/web 與根 package.json）。
- 文章頁輸出 `og:image`，文章與列表卡終於有封面。
