# Decision：服務條款與隱私權政策頁

## 背景

網站上線需要服務條款與隱私權政策。站上有 Cookie 同意橫幅與同意後才載入的
Google Tag Manager（見 `2026-12-22-gtm-consent-gated.md`），資料處理方式
需要一份對外說明。使用者要求兩頁只在頁尾出現，不進導覽列。

## 選項與決定

- 路由位置
  - 選項 A：`/legal/terms`、`/legal/privacy`（多一層目錄）
  - 選項 B：`/terms-of-service`、`/privacy-policy`（完整名稱）
  - **決定**：`/terms`、`/privacy`。與 `/about` `/contact` 同層，路徑短，
    對外分享與在文件引用都方便。
- 內文來源
  - 選項 A：Payload global（後台可改，但要新增 global 與 D1 migration，
    且法律文字改動本來就應經過部署審閱）
  - **決定**：next-intl 訊息檔（`legal.*`）。與 `/contact` 的靜態文案同一模式，
    不需要 migration；只有 email 與 WhatsApp 號碼從 `Settings` 帶入。
- 語系
  - **決定**：英文與中文都寫，節的順序由 `apps/web/lib/legal.ts` 的
    陣列常數決定，不依賴 JSON 物件鍵序。

## 影響

- `apps/web/app/(frontend)/[locale]/(site)/terms/page.tsx`（新）
- `apps/web/app/(frontend)/[locale]/(site)/privacy/page.tsx`（新）
- `apps/web/components/legal/LegalDocument.tsx`（新，兩頁共用版面）
- `apps/web/lib/legal.ts`（新，節順序與最後更新日）
- `apps/web/components/layout/Footer.tsx`：新增法務連結群組
- `apps/web/messages/en.json`、`apps/web/messages/zh-TW.json`：`legal` 命名空間
  與 `footer.legal/terms/privacy`
- `apps/web/app/sitemap.ts`：`STATIC_PATHS` 加兩條
- `decideLogs/03-site-layout.md`、`design-system/pages/terms.md`、
  `design-system/pages/privacy.md`、`design-system/pages/README.md`

後續新增任何 cookie 或分析標籤時，`privacy` 文案與 `lib/consent.ts` 必須同步更新。
