# Decision：Google Tag Manager 以同意為前提載入

## 背景

使用者提供 GTM 容器碼（`GTM-NVB6SQF5`）要求安裝。專案已有 Cookie 同意橫幅
（`ConsentBanner` + `lib/consent.ts`，見 `2026-12-18-static-layout.md` 的 A+C 決策），
且該決策的前提是「同意前不儲存任何東西」。直接在 layout 寫死 `<script>` 會讓
GTM 在同意前就設定 cookie（`_ga`、`_gcl_au` 等），違反既有決策。

## 選項與決定

- 選項 A：照貼官方 snippet（`<Script>` in layout）→ 違反同意前提，否決。
- 選項 B：自寫 `useEffect` 注入 script，接受後才載入（實作於
  `components/analytics/GoogleTagManager.tsx`）。
- **決定**：選項 B。同意事件走 `window` 的 `aura-consent-change` 自訂事件
  （`lib/consent.ts` 新增 `CONSENT_EVENT`、`analyticsAllowed()`），元件監聽它，
  並把 Consent Mode 欄位推入 `dataLayer`（`analytics_storage` 預設 denied）。

容器 ID 由 `NEXT_PUBLIC_GTM_ID` 提供（`wrangler.jsonc` 的 `vars` 與 `.env`），
未設定時元件完全不渲染，本機與 preview 不會偷偷載入。

使用者貼的 snippet 混用了 `gtag()` 與 `gtm.js`；GTM 容器的標準寫法只有
`dataLayer` + `gtm.js`，因此實作採用後者，`gtag()` 由容器內 GA4 tag 負責。

## 影響

- `apps/web/components/analytics/GoogleTagManager.tsx`（新）
- `apps/web/lib/consent.ts`：新增事件與 `analyticsAllowed`
- `apps/web/app/(frontend)/[locale]/layout.tsx`：掛載元件
- 同意文案兩語系同步更新（原文「不會儲存任何東西」已不成立）
- `wrangler.jsonc` / `.env` / `worker-configuration.d.ts`
