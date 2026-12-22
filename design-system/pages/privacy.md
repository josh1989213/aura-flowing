# 覆寫：隱私權政策 `/privacy`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/privacy`（en）與 `/zh-TW/privacy`（zh-TW）。
> 只在頁尾連結，**不進導覽列**。

## 定位

說明本站實際處理哪些資料。文字必須與程式行為一致：
只要站上新增 cookie、分析標籤或表單，本頁與
`apps/web/lib/consent.ts` 要在同一個 commit 裡同步更新。

## 版面

與 [`terms.md`](./terms.md) 共用同一個版面元件
（`apps/web/components/legal/LegalDocument.tsx`），只有文案不同：

- 背景 `--paper`（`data-surface="light"`）
- 頂部 mono eyebrow：`Legal / Privacy Policy`
- `h1` Noto Serif，最後更新日，導言，各節 `h2` + 段落
- 1px 線分隔各節，行寬 `40em`，`line-height 1.85`

## 內容位置

內文在 `messages/en.json` 與 `messages/zh-TW.json` 的
`legal.privacy.sections.*`，節的順序由 `PRIVACY_SECTIONS` 陣列決定。

內容必須涵蓋（且只涵蓋）站上實際行為：

| 主題 | 對應實作 |
|---|---|
| Cookie 與同意 | `apps/web/lib/consent.ts`、`components/layout/ConsentBanner.tsx` |
| 流量分析 | `components/analytics/GoogleTagManager.tsx`（同意後才載入） |
| 託管 | Cloudflare Workers（`decideLogs/01-deployment.md`） |
| 無表單 / 無帳號 | `/contact` 只有 WhatsApp 與 email（`decideLogs/03`） |

## 動效注意

無進場動效、無 three.js。

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| 標題與各節內文 | 靜態 | 走 next-intl message 檔（`legal.privacy`），不讀 Payload |
| 聯絡方式 | `Settings.email` | 資料請求用的 email 連結 |
| 最後更新日 | 靜態 | `apps/web/lib/legal.ts` 的 `LEGAL_UPDATED_AT` |

- 本頁**不讀** `Projects` 或 `Posts`
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
