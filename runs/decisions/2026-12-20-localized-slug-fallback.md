# Decision：跨語系 slug fallback

## 背景

`Posts.slug` 與 `Projects.slug` 是 `localized: true`（decideLogs/07「slug 的雙語處理」），
同一份文件在 en 與 zh-TW 各有自己的 slug：`ink-ring-to-seal` / `同心圓到朱印`。

`LocaleSwitch` 只做路徑前綴替換（`localeHref`），所以在 `/blog/ink-ring-to-seal`
按「中文」會導到 `/zh-TW/blog/ink-ring-to-seal`，而該語系的 slug 是中文，
查詢 miss 後 `notFound()` → 404。`/works/[slug]`、`/demo/[slug]` 相同。

## 選項與決定

- 選項 A：只修 LocaleSwitch，切換前先透過 API 查目標語系 slug。
  → 切換器要多一次往返，且外部舊連結、搜尋結果的錯語系 URL 仍 404。
- 選項 B：兩語系統一用同一個 slug（放棄中文網址）。
  → 最省事，但推翻 decideLogs/07 刻意保留中文 slug 的決定。
- **決定：選項 C**（在 `[slug]` 頁面加 fallback 解析）。
  `lib/queries.ts` 的 `resolveLocalizedSlug()`：先查當前語系，miss 時查另一語系；
  命中後用同一份文件的 id 在**目標語系**重讀（`findByID`）取得該語系的 slug，
  導到目標語系的網址。修一次同時涵蓋語系切換與所有舊連結，
  代價只在 miss 時多一次 D1 查詢。

範圍：`posts`、`projects`（`/blog/[slug]`、`/works/[slug]`、`/demo/[slug]`）。

**修正（同日）**：初版在 fallback 命中時導向「命中的語系」，
導致從中文切英文時被彈回 `/zh-TW/...`。導向目標必須是**使用者要求的語系**，
不是找到資料的語系。同時加防迴圈判斷：若目標語系的 slug 回退成網址上的同一個值
（未翻譯的文章），直接 render 而不導向，否則會在同一个 URL 上無限導向。

## 影響

- `apps/web/lib/queries.ts`：新增 `resolveLocalizedSlug`，`getProjectBySlug` /
  `getPostBySlug` 保留給 `generateMetadata` 與其他語系內查詢使用
- `lib/queries.test.ts`：五個案例（當前語系命中、跨語系導向目標語系、zh-TW 前綴與非 ASCII 編碼、
  未翻譯文章 render 不導向、雙 miss）
- `decideLogs/07-i18n-routing.md`：slug 段落補上此行為
- 不影響 `LocaleSwitch` 本身；它的前綴替換仍是正確的第一步
