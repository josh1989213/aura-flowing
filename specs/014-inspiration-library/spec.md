# Spec：靈感庫（Inspiration Library）

> 編號：014 · 級距：L3 Escape Hatch（新頁面、新 collection、動效、SEO/AEO）
> 狀態：已實作，待人工驗收節能行為

## 一、背景與問題

部落格適合散文式長文，作品頁適合完整品牌 demo，但兩種形式都沒有承接
「一個技術手法 + 一個可以當場玩的成果 + 可以抄走的程式碼」這類內容。
這類內容是開發者最容易分享、也最容易被 AI 答案引擎引用的單位。

需要的是一條新的內容軸：可執行的技術筆記。

## 二、使用者情境

1. 開發者從導覽列進入 `/inspiration`，看到一面展牆，用技術棧篩選。
2. 他把游標移到卡片上，卡片播放迷你預覽；移到另一張時前一張立刻停止。
3. 他點進文章，讀到說明後在半途遇到成果舞台，直接操作、重播、切換程式碼。
4. 他想抄走做法，複製程式碼區塊；前後文已用自然語言說明每段在做什麼。
5. 他在系統設定開著 reduced-motion 時再訪，頁面不載入 three.js，只顯示 poster。

## 三、需求（可測）

### 3.1 內容模型

- R1：`inspirations` collection 至少包含 `title` `slug` `excerpt` `cover`
  `stack`（關聯 `tags`）`publishedAt` `content` 與 SEO 欄位。
- R2：`content` 支援 `demoStage` 與 `codeSample` 兩種 block。
- R3：`demoStage` 能指定 `inlineKey`（內嵌 React 元件）或 `demoPath`
  （`public/inspiration-demos/` 下的獨立頁面）；未指定或不存在時顯示 fallback。

### 3.2 列表頁

- R4：`/inspiration` 與 `/zh-TW/inspiration` 皆可開啟，篩選狀態在 URL
  （`?stack=<slug>`）。
- R5：同一時間最多一個預覽在跑（單例仲裁）。
- R6：預覽只在卡片可見、頁面可見、且使用者 hover/tap 時啟動。
- R7：預覽超過 3 秒或完成一輪循環即停止。
- R8：`prefers-reduced-motion: reduce` 或 `saveData` 時不建立任何預覽。

### 3.3 文章頁

- R5–R8 同樣適用於成果舞台內的動畫。
- R9：`/inspiration/[slug]` 依 `publishedAt` 提供上下篇，並列出同技術棧的相關文章。
- R10：非當前語系的 slug 會 301 導向另一語系的對應路徑。

### 3.4 SEO / AEO

- R11：文章頁輸出 `TechArticle`；有成果舞台說明步驟時加 `HowTo`；
  有 FAQ 段落時加 `FAQPage`。
- R11b：列表頁輸出 `CollectionPage` + `ItemList`。
- R12：`sitemap.xml` 含雙語列表與文章 URL；iframe 展示路徑被 `robots.txt` 阻擋且頁面本身 `noindex, nofollow`。

## 四、非目標

- 不做留言、收藏、評分。
- 不做線上編輯程式碼並執行（沙盒只展示已寫好的 demo）。
- 不引入新的第三方動效套件。

## 五、成功標準

- 展牆上快速滑過 10 張卡時，`requestAnimationFrame` 最多只有一條排程。
- 手機點擊第二張卡時，第一張卡的排程已取消。
- reduced-motion 下網路面板沒有 three.js chunk 請求。
- `TechArticle` / `HowTo` / `FAQPage` 通過 Rich Results 測試。
- 所有 gate（contrast / tokens / rules / pages / mcp / ports）、typecheck、lint、test、build 皆通過。
