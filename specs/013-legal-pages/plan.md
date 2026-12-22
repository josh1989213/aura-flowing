# 計畫：服務條款與隱私權政策頁（Legal Pages）

**狀態**：施工中
**任務級距**：L3 Heavy（新頁面）
**建立日期**：2026-12-22
**工作期決策**：[`runs/decisions/2026-12-22-legal-pages.md`](../../runs/decisions/2026-12-22-legal-pages.md)
**頁面規格**：[`design-system/pages/terms.md`](../../design-system/pages/terms.md)、
[`design-system/pages/privacy.md`](../../design-system/pages/privacy.md)

> 這份文件回答怎麼做：新增兩個雙語靜態法律頁，只在頁尾連結，
> 內文走 next-intl 訊息檔。

## 決定摘要

- 路由 `/terms`、`/privacy`，zh-TW 為 `/zh-TW/terms`、`/zh-TW/privacy`
- 內文在 `messages/*.json` 的 `legal` 命名空間，不進 Payload、不新增 migration
- 兩頁共用 `LegalDocument` 版面元件（淺底閱讀區，1px 線分隔各節）
- 節的順序由 `apps/web/lib/legal.ts` 的 `TERMS_SECTIONS` / `PRIVACY_SECTIONS`
  陣列決定，不用 JSON 物件的鍵序
- 只有 email 與 WhatsApp 號碼來自 `Settings`
- 導覽列的 `NAV_ITEMS` 不動

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 內容來源 | next-intl 訊息檔 | 法律文字改動需部署審閱；避免新增 global 與 D1 migration |
| 版面 | server component `LegalDocument` | 純靜態，無需 client JS |
| 連結 | `@/i18n/navigation` 的 `Link` | 頁尾連結保留語系前綴 |
| 日期 | `Intl.DateTimeFormat`（`lib/legal.ts`） | en 與 zh-TW 各自在地化 |
| 測試 | `Footer.test.tsx` 驗證連結 | 頁面本身為靜態文案，視覺驗收為主 |

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/app/(frontend)/[locale]/(site)/terms/page.tsx` | 服務條款頁 |
| `apps/web/app/(frontend)/[locale]/(site)/privacy/page.tsx` | 隱私權政策頁 |
| `apps/web/components/legal/LegalDocument.tsx` | 兩頁共用的版面 |
| `apps/web/lib/legal.ts` | 最後更新日、節順序、日期格式 |
| `apps/web/components/layout/Footer.test.tsx` | 頁尾法務連結測試 |
| `design-system/pages/terms.md`、`design-system/pages/privacy.md` | 頁面規格 |
| `runs/decisions/2026-12-22-legal-pages.md` | 工作期決策 |

### 修改

| 檔案 | 內容 |
|---|---|
| `apps/web/messages/en.json`、`apps/web/messages/zh-TW.json` | `legal` 命名空間、`footer` 法務連結文案 |
| `apps/web/components/layout/Footer.tsx` | 法務連結群組 |
| `apps/web/app/sitemap.ts` | `STATIC_PATHS` 加 `/terms`、`/privacy` |
| `decideLogs/03-site-layout.md` | 路由表與規格對照表各加兩列 |
| `design-system/pages/README.md` | 兩張表各加兩列 |

## 驗證

1. `node scripts/check-page-specs.mjs`
2. `node scripts/check-visual-tokens.mjs`
3. `node scripts/check-contrast.mjs`
4. `pnpm typecheck`、`pnpm lint`、`pnpm test`
5. `node scripts/check-all.mjs`
6. 本機三寬度（375 / 768 / 1440）目視 `/terms`、`/zh-TW/privacy`、頁尾連結
