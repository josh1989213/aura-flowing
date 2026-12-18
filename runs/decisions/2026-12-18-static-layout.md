# Decision：P3 靜態版面

## 背景

P2 完成設計系統與元件庫後，站上只有一頁 smoke。P3 要把 8 份頁面規格落成真正的頁面，
並補上它們共同依賴的 i18n 路由層、Payload 內容讀取與 seed 示範內容。動效全部留給 P4。
任務級距 L3 Heavy，計畫見 `static-layout-p3`（`.cursor/plans/`）。

## 選項與決定

### 1. i18n 路由層的位置

- 選項 A：在 `app/` 根目錄自己寫 `[locale]` 判斷與改寫。
- 選項 B：用 next-intl 的 middleware + `i18n/routing.ts`，前端路由搬進 `app/(frontend)/[locale]/`。
- **決定**：選項 B。`decideLogs/07` 已指定 message 檔管 UI 字串，next-intl 同時提供
  `localePrefix: 'as-needed'`（英文無前綴、中文 `/zh-TW`）與 `Link`／`redirect`。
  `/en/*` 的 308 在 middleware 最前面自己處理，讓 next-intl 只負責前綴正規化與 cookie。
- 代價：`(payload)` 與 `/api` 必須靠 matcher 排除，否則 admin 會被 locale 改寫吃掉。
  matcher 已排除 `api|admin|_next|_vercel|demos|.*\\..*`。

### 2. 語系切換的導航方式

- 選項 A：`next/link` 的 client-side 導航。
- 選項 B：普通 `<a>` 整頁導航。
- **決定**：選項 B。切換語系會換掉整份 document（messages、`lang` 屬性、`NextIntlClientProvider`），
  client-side 導航省不到什麼，反而容易出現新舊語系混用的中間狀態。
  SSG 頁面切換會重新請求一次，但英文與中文頁面本來就是兩份不同的靜態產物，
  預載（prefetch）幫不上。這回答了 `decideLogs/07` 的待確認項目 3。

### 3. 內容讀取走 Local API 而非 REST

- **決定**：server component 用 `getPayload({ config })` 直接查詢。
  Workers 上 Payload 與 Next 同進程，走 REST 只多一次網路往返。

### 4. Seed 走 dev server REST API

- 選項 A：Node 腳本直接寫本機 D1 的 sqlite 檔。
- 選項 B：對跑起來的 `next dev` 打 REST + multipart。
- **決定**：選項 B。Node 腳本看不到 wrangler 的本機 D1/R2 模擬（P1 的 migration 也是繞道直寫），
  但 dev server 看得見，所以 seed 只透過 HTTP 寫入，先登入取 JWT，再以 slug upsert。
  憑證從環境變數（`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`）讀，不寫進 repo。

### 5. 多語陣列列必須帶固定 id

- **決定**：`settings.skills` 與 `settings.processSteps` 的每個元素都給英文語意 id
  （如 `skill-motion`、`step-brief`）。D1 的 sqlite adapter 把多語陣列存在共用資料表，
  寫 zh-TW 時若不帶 id，Payload 會為每列生成新 id 而與英文列的 primary key 衝突
  （實測錯誤：`UNIQUE constraint failed: settings_skills.id`）。

### 6. Build 與 dev server 不可同時跑

- **決定**：`pnpm build` 前必須停掉 `next dev`。兩者共用 `apps/web/.next`，
  同時跑會讓 `next build` 在收集頁面資料時噴 `PageNotFoundError: ... /_document`。
  這是 Next.js 的已知行為，不是專案設定錯誤。

## 影響

- `app/(frontend)/` 的目錄結構改為 `[locale]/(site)` 與 `[locale]/(immersive)` 兩組。
- 所有頁面連結改用 next-intl 的 `Link`；`LocaleSwitch` 是唯一的例外（整頁導航）。
- `lib/queries.ts` 成為頁面唯一的資料入口；每頁都要處理空資料的 empty state。
- `scripts/seed.ts` 依賴 dev server 已啟動；腳本先健康檢查，未開則明確報錯。
- `decideLogs/07` 的待確認項目 3（SSG 切換行為）已定案：整頁導航。
