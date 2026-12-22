# 2026-12-22 DEV LOG

## 服務理念隨讀動效（Principle Focus Motion）

### 完成項目

- 建立 L3 Heavy 規格：`specs/011-principle-focus-motion/plan.md` + `tasks.md`
- 工作期決策：`runs/decisions/2026-12-22-principle-focus-motion.md`
- 新增 client wrapper `apps/web/components/home/PrincipleFocus.tsx`
  - `useGSAP` + `gsap.matchMedia()` 兩分支
  - ≥1024px：`opacity 0.55→1` + `y 8px→0` 提亮一次（隨讀）
  - <1024px：`opacity 0→1` + `y 8px→0` 單次浮現
  - reduced-motion：不建立 tween，直接 final state
  - cleanup：`mm.revert()`
- `DesignPrinciple.tsx` 保持 server component，只把左側 mono 編號＋漢字包進 wrapper
- 文件同步：`design-system/pages/home.md`、`design-system/MASTER.md` 6.2

### 驗證

- `pnpm typecheck` exit 0
- `pnpm lint` exit 0（既有 ConsentBanner.test.tsx 警告 1 條）
- `pnpm test` 22 files / 128 tests passed
- `pnpm check` 六個 gate 全過
- 靜態檢查：PrincipleFocus 2141 bytes、2 個 matchMedia 分支、只動 opacity/y

### 中斷與復原

施工期間工作區曾被外部 `git reset --hard` 回到 `b64e1ec`，
遺失本日動效檔案。已依 plan 重建全部檔案並重跑驗證（見上）。
此紀錄保留原因，避免後續誤以為改動未執行。

### 待辦

- 本機開發伺服器 5174/8789 目前未啟動；視覺回歸與部署待使用者確認後執行

---

## GSC sitemap 讀取失敗 — 根因與修復

### 症狀

Google Search Console 回報 `https://aura-flowing.com/sitemap.xml`
「無法讀取 Sitemap / 一般的 HTTP 錯誤」，即使先前曾驗證為 200。

### 根因

正式站 worker 執行的 build 沒有把 `NEXT_PUBLIC_SITE_URL` 帶進去
（`siteUrl()` 回 `null`）。因此：

- `robots.ts` 走預覽保護分支，回 `Disallow: /` 且沒有 `Sitemap:` 宣告
- `sitemap.ts` 回空 `<urlset>`（0 筆 URL）
- `/feed.xml` 在新 worker 中 404
- 文章頁沒有 canonical / hreflang

GSC 看到的是被封鎖＋空 sitemap 的組合，不是 Cloudflare 擋 Googlebot，
也不是 sitemap XML 格式錯誤（三種 UA 都拿到 200 但內容為空）。

### 修復

- 停掉佔用 `.next` 的本機 dev server（5174 / 8789）
- `NEXT_PUBLIC_SITE_URL=https://aura-flowing.com` + `NEXT_PRIVATE_BUILD_WORKER=1`
  重新 `pnpm --filter web build`（Windows 上避免 build trace race）
- `pnpm --filter web build:worker` → `.open-next` bundle 內
  `cloudflare/next-env.mjs` 含正式 URL
- `npx wrangler deploy`，新版本 `3750d7e2`

### 驗證（Googlebot UA，正式站）

- `/robots.txt`：200，`Allow: /`、只擋 `/admin` `/api` `/demos`，並有
  `Sitemap: https://aura-flowing.com/sitemap.xml`
- `/sitemap.xml`：200，54 個 `<loc>`，含 hreflang alternate
- `/feed.xml`：200，`application/rss+xml`
- `/blog/scroll-driven-motion`：200，canonical 指向自身

### 待使用者操作

回 Google Search Console 的 Sitemaps 頁按「重新提交」，
Bing Webmaster Tools 也重新抓取一次。

---

## 追加：正式站被覆蓋與永久修復（06:53–07:00）

使用者回報 sitemap 仍為空。重現確認：`?probe=` cache-bust + Googlebot UA
都拿到 110 bytes / 0 URL；robots 回到 `Disallow: /`、feed 404。
Cloudflare deployments 顯示 22:52 UTC（台灣 06:52）又有一筆 wrangler
部署（version `23691511`）覆蓋了 22:46 的修復版（`3750d7e2`）。

永久修復：

- 決策見 `runs/decisions/2026-12-22-runtime-site-url.md`。
- `apps/web/wrangler.jsonc` 新增
  `vars.NEXT_PUBLIC_SITE_URL=https://aura-flowing.com`。
- `npx wrangler deploy`（新 version `2be613c2` 後又有 runtime var 版）。
- Cloudflare Worker settings 確認 binding 為
  `{ name: NEXT_PUBLIC_SITE_URL, type: plain_text, text: https://aura-flowing.com }`。

### 驗證（runtime binding 生效後）

- `/sitemap.xml?final=<ticks>`：200，54 個 `<loc>`、26491 bytes
- `/robots.txt`：200，`Allow: /` 且有 `Sitemap:` 宣告
- `/feed.xml`：200
- 即使之後有沒有 build-time env 的部署，runtime binding 仍會注入正式 URL
  （OpenNext init 的 `process.env[key] ??= nextEnvVars[mode][key]`）

---

## 追加：服務理念動效上線（07:14–07:35）

### 部署

- 在 SEO agent 的 `3a6cca3` 之上提交 `10960ee`（只疊加動效，不覆蓋 SEO 改動）
- `NEXT_PUBLIC_SITE_URL=https://aura-flowing.com` + `NEXT_PRIVATE_BUILD_WORKER=1` 重建
- `build:worker` 第一次被中斷在 collecting traces，重跑後 exit 0
- `wrangler deploy` 第一次因 Cloudflare startup CPU validation 短暫失敗，重試成功
- 確認 `.open-next/cloudflare/next-env.mjs` 含正式站 URL，避免 SEO URL 回退

### 正式站驗證

- `/zh-TW?probe=...`：200；您 true、你 false、新文案 true
- `/robots.txt`：200，`Allow: /` 且 `Sitemap: https://aura-flowing.com/sitemap.xml`
- `/sitemap.xml`：200，54 個 `<loc>`（與部署前一致）
- 375 / 768 / 1024 / 1440 四寬度 headless Chrome 截圖皆成功
- reduced-motion：`prefers-reduced-motion` DOM 中沒有 `opacity:0` 殘留；
  `PrincipleFocus` 在 reduce 下不建立 tween（靜態掃描 + DOM 檢查）

## 追加：服務理念改為堆疊卡牌（17:23–）

需求：使用者認為 0.55→1 的提亮幾乎無感，要求改為堆疊卡牌、隨捲動翻開、
翻完才看下一段，並以「最佳 UX 體感」為最高優先。

### 實作

- 新增 `apps/web/components/home/PrincipleCardStack.tsx`（client）
- `DesignPrinciple.tsx` 改為 server component 輸出標題／lead，並把五張卡交給卡堆
- `page.tsx` 01 段落移除 `data-motion="permeate"` 與 `<h2>`：
  `useMotion` 的 WAAPI `fill: 'both'` 會留下 transform，使段落成為 fixed 子元素的
  containing block，釘住會失效
- 刪除 `PrincipleFocus.tsx`

### 驗證（headless Chrome + CDP 實測，非推測）

- `pnpm --filter web typecheck`：exit 0
- `pnpm --filter web lint`：exit 0（僅既有 `ConsentBanner.test.tsx` 的 `vi` 警告）
- `pnpm --filter web test`：22 files / 128 tests 全綠
- `pnpm check`：contrast / tokens / rules / pages / mcp / ports 六個 gate 全過
- 1440×900：`.pin-spacer` 高度 2169px；逐段捲動時五張卡依序翻開
  （第一張 opacity 1 → 0.51 → 落到 0.52 底層，第二張接著翻），可倒捲
- reduced-motion（`Emulation.setEmulatedMedia`）：沒有 `.pin-spacer`、
  五張卡 `transform: none`、`opacity: 1`，全部可見
- 375 寬度：沒有 `.pin-spacer`，滑動容器 `display: flex`、`overflow-x: auto`、
  `scroll-snap-type: x mandatory`，五張卡存在

## 追加：卡牌可讀性與排版修正（18:03–）

回饋：五張透明卡的文字疊在一起；桌機版面空洞且分散。
使用者選擇 1A（框與字分層）+ 2A（緊湊編輯式）加 B 的縱線。

### 實作

- `stackStyle` 不再降低整張卡的 opacity；外框常駐 `opacity: 1`，
  文字容器 `[data-card-content]` 依 depth 切換（只有頂層為 1）
- 翻卡時間軸對文字做 0.2s 交叉淡入，與 3D 翻轉同步
- 卡高改由內容決定、垂直置中；漢字 56px；`quality` 為 mono 小標、
  `detail` 為正文（46ch）；`md` 以上加 1px 縱線
- 手機滑動卡共用同一個 `CardBody`

### 驗證（CDP 實測）

- `typecheck` 0、`lint` 0（僅既有警告）、`test` 128/128、`pnpm check` 全過
- 1440×900 逐段捲動：五張卡的外框 `opacity` 全部為 1，
  同時可讀的文字層最多 1 張（`WORST_READABLE_AT_ONCE 1`）
- 第一次量測發現交叉淡入時間重疊，出現「全卡皆無文字」的空檔；
  調整時間點後重新量測已消除大部分空檔

## 追加：snap + hold + 最後一張停留（同日稍晚）

回饋：快速捲動時卡片被翻得太快、來不及讀；最後一張翻完後留下空白。
使用者選擇 A（snap）+ B（hold）+ 最後一張停留。

- **Snap**：ScrollTrigger 加 `snap`，格點是每張卡「停留期中段」對應的
  progress（最後一張為 0.5，其餘為 0.35），快速甩動一定落在正面可讀的卡上。
- **Hold**：每個時段的前 0.65 是靜止、可讀的停留；翻轉只在尾端 0.35。
  文字在 0.6 淡出、下一張在 0.9 淡入，因此可讀的那張永遠是正面。
- **最後一張停留**：只翻前四張（`slice(0, -1)`），最後一張「滲」被拉回
  depth 0、全尺寸，並在尾段做極緩的 `scale 1 → 1.02`。

### 驗證（CDP 實測）

- `typecheck` 0、`lint` 0（僅既有警告）、`test` 128/128、`pnpm check` 全過
- 快速跳躍 1900px 後 snap 停在整數卡位，該卡 `transform` 為純 2D
  `matrix(0.97, …)`（無 3D 旋轉），同時只有一張文字可讀
- pin 尾端：最後一張「滲」文字可讀、`scale` 約 1.01、`translateY` 0
- 倒捲回起點仍只有一張可讀

## GTM 以同意為前提載入

使用者貼了 GTM 容器碼（`GTM-NVB6SQF5`）。

- `lib/consent.ts`：新增 `CONSENT_EVENT`（`aura-consent-change`）、
  `analyticsAllowed()`；`setConsent()` 每次決定都 dispatch 事件。
- `components/analytics/GoogleTagManager.tsx`（新）：同意前不碰網路，
  接受後才注入 `gtm.js`，並推送 Consent Mode 欄位（`analytics_storage`）。
- `[locale]/layout.tsx` 掛載，ID 來自 `NEXT_PUBLIC_GTM_ID`
  （`wrangler.jsonc` vars + `.env`），未設定則不渲染。
- 同意文案兩語系更新，因為原文「不會儲存任何東西」在開啟分析後已不成立。
- 決策：`runs/decisions/2026-12-22-gtm-consent-gated.md`。

### 驗證

- `typecheck` exit 0、`lint` exit 0（僅 `ConsentBanner.test.tsx` 既有警告）
- `test` 134/134（23 檔）
- `node scripts/check-all.mjs`：contrast / tokens / rules / pages / mcp / ports 全 PASS

## Hero 文案與五字標題動效重做

使用者要三件事：`heroLead` 更服務導向、地點改成服務全球、五字標題不要太呆板。
提案後採用「版本 B 客戶所得導向」與「方案 B 由中擴散」。

### 文案（`messages/zh-TW.json`、`en.json`）

- `heroLead` → `您會拿到一個能操作、會說故事的網站，由 GSAP 與 three.js 的
  前端動效工程完成。合作怎麼進行？五個字就說得完：墨、藍、流、間、滲。`
  （en 同步）
- `heroLocation` → `立足台北 · 服務全球`（en：`Based in Taipei · working worldwide`）

### 動效（`MaskHeading.tsx`）

- 舊版以空白斷詞，中文整串是一個 word，只上升一次，所以呆板。
- `lib/motion/mask-lines.ts` 新增 `splitIntoUnits`：漢字逐字、標點黏前字
  （`間、`）、拉丁逐單字、空白不遮罩。
- 每字一個 `overflow-hidden` 遮罩，`origin-bottom`，`yPercent 110 → 0`
  ＋ `scale` ＋ `opacity`，`stagger { from: 'center' }`。
- `gsap.matchMedia` 兩支：≥768px `0.6s / 0.06 / 0.94`，
  <768px `0.5s / 0.03 / 0.97`（手機沒有墨場景，標題是唯一動畫）。
- 遮罩 `pb/-mb 0.15em`，避免 `line-height 0.95` 切掉逗號尾與襯線下緣。
- `h1 aria-label` 給完整標題，字元 span `aria-hidden`；reduced-motion 直接輸出純文字。
- 參數集中在 `MOTION.hero`，並由 `config.test.ts` 驗證範圍。

### 驗證

- `typecheck` exit 0、`lint` exit 0（僅 `ConsentBanner.test.tsx` 既有警告）
- `test` 146/146（25 檔，含 `MaskHeading.test.tsx` 3 例與 mask-lines 10 例）
- `node scripts/check-all.mjs`：contrast / tokens / rules / pages / mcp / ports 全 PASS
- Headless Chrome（CDP）實測 375 / 768 / 1024 / 1440：五個遮罩單位、
  0 個被遮罩裁切、動畫結束後 0 個仍在 transform / opacity 中途、
  `aria-label` 為完整標題；reduced-motion（375）為純文字、無遮罩、無 canvas

## Hero 五字標題放緩

使用者覺得五字跑太快。放寬 `MASTER` 6.1 上限並改 easing（UX-028）。
決策：`runs/decisions/2026-12-22-hero-title-slowdown.md`。

- 桌機：`0.8s / stagger 0.09 / delay 0.25 / power3.out / scale 0.94`（總長約 1.41s）
- 手機：`0.7s / 0.06 / 0.15 / scale 0.97`（總長約 1.09s）
- `power3.out` 只限 Hero 標題；全站其餘進場仍 `expo.out`
- `MOTION.hero` 現在含 `duration / delay / ease`，`MaskHeading` 與
  `config.test.ts` 同步






