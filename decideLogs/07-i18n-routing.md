# 決策 07：國際化路由

**狀態**：已定案
**決策日期**：2026-12-07

---

## 決策內容

### 語系定義

| 語系 | 顯示名稱 | 路由前綴 | 預設 | Payload locale 代碼 |
|---|---|---|---|---|
| `en` | English | （無） | ✅ 是 | `en` |
| `zh-TW` | 繁體中文 | `/zh-TW` | 否 | `zh-TW` |

**只有兩個語系**，且短期不會增加。增加語系時路由結構不需要重做，
只需擴充 locale 清單與對應的 `hreflang`。

### 路由結構

```
/                              → 首頁（en）
/works                         → 作品列表（en）
/works/architecture-studio     → 作品說明（en）
/zh-TW                         → 首頁（zh-TW）
/zh-TW/works                   → 作品列表（zh-TW）
/zh-TW/works/建築事務所         → 作品說明（zh-TW）
```

**預設語系 `en` 不帶前綴。** 這是本決策最關鍵的一條：

- 英文是接案的主要語系（WhatsApp 對話、報價、技術討論都是英文）
- 作品集網址會被貼到社群、提案信、報價單裡，裸路徑最短、
  分享時不會被截斷、也不會讓人覺得「這是外國站」
- 沒有前綴的 `/works` 與 `/zh-TW/works` 相比，URL 少了 6 個字元，
  在報價單與信件裡是實際的差異
- SEO 上，預設語系不帶前綴是主流做法（Next.js i18n 官方範例、
  MDN 的多語路由建議都是如此）

### `/en/*` 轉址

`/en/*` **一律 308 永久轉址**回無前綴版本。

```
/en/works  →  308  →  /works
```

理由：兩組 URL 指向同一份內容會分散 SEO 權重。
用 308（而非 307）表示這是永久的路由正規化，
搜尋引擎會把權重集中到無前綴版本。

實作上這由 `middleware.ts` 在請求階段攔截，
不產生實際的 `/en` 頁面。

### 語系偵測

**P3 定案（2026-12-18）**：URL 是唯一依據。

1. **URL 前綴** — 有 `/zh-TW` 就是 zh-TW，無前綴就是 en
2. **只有 `/`（首頁）**才看 `NEXT_LOCALE` cookie：值為 `zh-TW` 時 307 導向 `/zh-TW`
3. `Accept-Language` **不再**用於導向
4. 都沒有 → `en`

> 帶前綴的 URL 永遠以 URL 為準，不被 cookie 或標頭覆蓋。
> 這是為了避免「分享 `/zh-TW/works` 連結，收件人卻看到英文版」
> 這種難以除錯的問題。

Cookie 只有在訪客於同意橫條按下「接受」後才會被寫入（`NEXT_LOCALE`，
一年有效期，`SameSite=Lax`）。同意狀態本身存在 `localStorage`，
所以做出選擇前沒有任何 cookie。「只用必要 cookie」不寫語系 cookie，
`/` 一律顯示英文。

### hreflang 與 canonical

每個頁面的 `<head>` 固定輸出：

```html
<link rel="canonical" href="https://<host>/works" />
<link rel="alternate" hreflang="en" href="https://<host>/works" />
<link rel="alternate" hreflang="zh-TW" href="https://<host>/zh-TW/works" />
<link rel="alternate" hreflang="x-default" href="https://<host>/works" />
```

- `canonical` 指向**當前語系**的版本（不是全部指向 en）
- `x-default` 指向預設語系版本
- 每個語系版本指向自己 → 兩種語系都會被索引，不互相搶排名
- 語系代碼用 `zh-TW`（不是 `zh-TW` 的 `zh-Hant`），
  與 Payload 的 locale 代碼、BCP 47 一致

### 語系切換

沿用 UX-019：**切換時保留當前路徑**。

```
/blog/my-post        →  /zh-TW/blog/my-post
/zh-TW/blog/my-post  →  /blog/my-post
```

實作規則：

- 切換器在導覽列右側與頁尾列各一個
- 切換的是**同一個資源**的另一語系版本，不是跳回首頁
- 若目標語系沒有對應版本（例如某篇文章只寫了 en），
  **仍切換語系但停在對應路徑**，並在頁面顯示「此內容僅有英文版本」
  的提示（朱色白名單第 5 項可延伸使用，但這裡用藍色提示更保守）
- 切換器本身**不動態捲動位置**，切換後回到該頁頂端

### slug 的雙語處理

Payload 對 `slug` 欄位啟用 `localized: true`，因此：

- en 的 slug 與 zh-TW 的 slug **可以是不同的字串**
- 例如 `/works/architecture-studio`（en）與 `/zh-TW/works/建築事務所`（zh-TW）
- **預設 slug 產生器只用 ASCII**，中文 slug 必須手動輸入
  或在 slug 欄位旁加「由標題產生」的輔助按鈕（實作階段決定）

這是本決策的已知代價：中文 URL 的可讀性較好，但分享時被截斷的機率較高，
且部分社群平台對非 ASCII URL 的處理不一致。接受這個代價，
因為繁中讀者看到中文網址的信任感與轉換率更高。

**跨語系 slug miss 的行為（2026-12-20 補）**：語系切換只替換路徑前綴，
因此 `/zh-TW/blog/<en slug>` 這種「前綴對、slug 不對」的 URL 會出現。
`[slug]` 頁面先查當前語系，miss 時查另一語系；命中後用同一份文件的 id
在**目標語系**重讀取得該語系 slug，導到目標語系的網址（不是導回找到資料的語系）。
若目標語系的 slug 回退成網址上的同一個值（未翻譯的文章），直接顯示而不導向，
避免同一 URL 無限導向；兩邊都沒有才 404。實作為 `apps/web/lib/queries.ts` 的
`resolveLocalizedSlug()`，決策紀錄見
`runs/decisions/2026-12-20-localized-slug-fallback.md`。

### 渲染策略

雙語 × 頁面類型 = 六種組合，策略如下：

| 頁面 | en | zh-TW | 理由 |
|---|---|---|---|
| 首頁 | SSG | SSG | 內容變動少 |
| `/works` 列表 | SSG | SSG | 內容變動少 |
| `/works/[slug]` | SSG | SSG | 同上 |
| `/blog` 列表 | 動態 + CDN 快取 | 動態 + CDN 快取 | 後台一按發佈立即生效 |
| `/blog/[slug]` | 動態 + CDN 快取 | 動態 + CDN 快取 | 同上 |
| `/demo/[slug]` | 動態 + `noindex` | 動態 + `noindex` | 互動工具，不進索引 |
| `/about` | SSG | SSG | 內容變動少 |
| `/contact` | SSG | SSG | 靜態 |
| 404 / error | 動態 | 動態 | 依當次請求的語系 |

- SSG 頁面在建置時為**兩個語系各產出一份**靜態路徑
- `Cache-Control: s-maxage=300, stale-while-revalidate`（沿用既有策略）
- **SSG 頁面的內容更新要重新部署**：首頁、`/works`、`/works/[slug]`、`/about`、
  `/contact` 在 build 時以 Payload Local API 讀取 D1，內容同步進 CMS 後必須
  重新建置並部署才會反映。`/blog`、`/blog/[slug]` 每次請求即時讀取，後台發佈
  立即生效。repo-first 內容流程見 `runs/decisions/2026-12-18-content-workflow.md`。
- `/sitemap.xml` 同時列出兩個語系的 URL，每個 URL 帶對應的
  `xhtml:link rel="alternate"` 指向另一語系

### 靜態展示專案的語系

`/demos/<slug>/` 是獨立 Vite app，**不做 i18n**。理由：

- demo 是互動體驗，不是內容頁
- demo 內的文字是固定詞彙（品牌名、產品名），
  翻譯反而會干擾示範
- demo 產物用 Vite `base: './'` 打包，路徑相對化後本來就不吃
  Next.js 的 locale 前綴

`/demo/{slug}` 這個 Next.js 包裝頁本身是 locale 化的
（`/demo/architecture-studio` 與 `/zh-TW/demo/architecture-studio`），
但兩者載入的是**同一份** demo 產物。

---

## 理由

### 為什麼預設語系不帶前綴

前綴制的成本是「所有英文內容的網址都多一段不相關的字元」。
對一個以英文報價、貼連結給客戶的作品集來說，這個成本直接落在
最需要短的網址上。帶前綴的好處是語系結構一眼可辨，但對這個站台
（只有兩種語系、英文為主）來說，收益不足以抵銷成本。

### 為什麼語系切換保留路徑

已在 UX-019 定案。這裡補充實作層的兩個決定：

- 目標語系沒有對應內容時**不跳回首頁**，而是留在對應路徑並提示
  ——因為跳回首頁會讓使用者以為整站沒有中文版
- 切換器在導覽列與頁尾各一個，但兩者行為完全一致，
  不做「導覽列切換回首頁、頁尾切換保留路徑」的區別

### 為什麼不用 next-intl 管全部文案

next-intl 管的是 **UI 字串**（按鈕文字、導覽列標籤、錯誤訊息），
這些不進資料庫。**內容型文字**（文章、專案說明、站名、About 自我介紹）
本來就在 Payload 裡，用 Payload 的 `localized` 欄位管理，
不引入第二套翻譯來源。

兩者的分界：

| 文字種類 | 來源 | 例子 |
|---|---|---|
| UI 字串 | next-intl 的 message 檔 | `查看展示專案`、`返回作品列表` |
| 內容文字 | Payload 欄位（`localized: true`） | 文章內文、專案說明、站名標語 |
| 靜態頁面文案 | next-intl 的 message 檔 | 404 頁的「找不到這個頁面」 |

> 這條分界與 `AGENTS.md` 4.4「所有 UI 字串走 locale 欄位或 next-intl」一致。
> 「locale 欄位」指的是 Payload 的欄位，「next-intl」指的是 message 檔，
> 兩者是互補而非競爭。

---

## 已確認的技術事實

### Payload 的多語欄位

Payload 3.x 對欄位提供 `localized: true`，在 `localization` 設定為多語
（預設即為 `true`）時，該欄位會為每個 locale 各存一份值。
REST 回應的 `where` 查詢需帶 `locale` 條件時，
Local API 與 REST 皆支援 `locale` 參數。

**待實測**：unique 欄位在 `localized: true` 下的行為
（同一個 slug 值在不同語系是否允許重複）、
以及 relationship 欄位在多語下的關聯查詢是否需帶 locale 條件。
這兩點在 P1 初始化時對照 Payload 3.x 官方文件實測後定案，
見 `specs/001-site-inventory/spec.md` 的待確認事項。

### Next.js 與 locale 前綴

Next.js App Router 的 `middleware.ts` 可在請求階段做前綴正規化
（`/en/*` → 308 → 無前綴）與語系解析，不需要為 `/en` 實際建頁面。
`app/[locale]/` 的動態 segment 在 `generateStaticParams` 回傳兩個 locale
即可產出兩份靜態路徑。P3 定案後不再依 `Accept-Language` 導向。

---

## 取捨

- **放棄 `/en/*` 與 `/` 同時存在的雙組 canonical**：會分散 SEO 權重，
  代價是使用者手打 `/en/works` 會多一次轉址
- **放棄所有 URL 都帶語系前綴**：結構較對稱，但英文網址變長，
  在以英文接案的情境下不划算
- **放棄 demo 產物做 i18n**：demo 的翻譯會干擾示範效果，
  且 demo 是 `noindex` 的互動工具，翻譯沒有回報
- **放棄單一語系**：繁中讀者（尤其是台灣客戶）看到中文內容時
  的轉換率明顯高於英文介面，但雙語的維護成本是每篇內容都要寫兩份

---

## 待確認的小項目

1. **中文 slug 是否強制**：目前決定預設 slug 產生器只用 ASCII，
   中文 slug 手動輸入。若實作階段發現手動輸入太笨重，
   可改為「自動產生 ASCII slug + 顯示用中文標題」的組合。
2. **`Accept-Language` 偵測的權限**：
   首次造訪的瀏覽器若偏好 zh-TW，是否要自動導向 `/zh-TW`。
   目前決策是**不導向**，只記 cookie（避免用戶在英文站被強迫跳轉）。
   需在 P3 實作時用真人測試確認體感。
   **P3 定案（2026-12-18）**：不導向，且不寫 cookie。`localeDetection`
   與 `localeCookie` 皆關閉；只有 `/` 會讀已同意寫入的 `NEXT_LOCALE`。
   決策紀錄見 `runs/decisions/2026-12-18-locale-cookie-consent.md`。
3. **語系切換在 SSG 頁面的行為**：兩種語系的 SSG 頁面之間切換時，
   是做 client-side 導航（保留預載）還是整頁重導。
   需在 P3 驗證 SSG 路徑的預載行為後決定。
   **P3 定案（2026-12-18）**：整頁導航。切換語系會換掉整份 document
   （messages、`lang` 屬性），且兩種語系是各自獨立的靜態產物，預載幫不上忙。
   實作見 `apps/web/components/layout/LocaleSwitch.tsx`，
   決策紀錄見 `runs/decisions/2026-12-18-static-layout.md`。
