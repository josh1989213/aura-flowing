# 覆寫：服務條款 `/terms`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/terms`（en）與 `/zh-TW/terms`（zh-TW）。
> 只在頁尾連結，**不進導覽列**。

## 定位

法律參考頁，不是行銷頁。訪客多半是從頁尾點進來確認權利與限制，
所以版面要能久讀：淺底、窄行寬、無裝飾。

## 版面

- 背景 `--paper`（`data-surface="light"`），正文 `--sumi-text`
- 頂部 mono eyebrow：`Legal / Terms of Service`，`--indigo-800`
- `h1`：Noto Serif，`clamp(2rem, 3vw, 3rem)`
- 標題下方一行「最後更新 2026-12-22」，mono 12px uppercase，`--sumi-secondary`
- 導言一句，`--sumi-text`
- 各條款：`h2` Noto Serif 1.25rem + 段落，段落 `--sumi-secondary`
- 條款之間 1px `--border-on-light` 分隔，不用卡片
- 行寬上限 `40em`（中文約 40 字），`line-height 1.85`
- 左對齊單欄，不做側邊目錄（條款數量少於 12，目錄反而增加噪音）

## 內容位置

內文在 `messages/en.json` 與 `messages/zh-TW.json` 的
`legal.terms.sections.*`，**不進 Payload**。

- 條款是法律文字，改動需要人工審閱，部署前的 diff 就是審閱點
- 只有 email 與 WhatsApp 號碼從 `Settings` 帶入，避免同一資訊兩處維護
- 節的順序由 `apps/web/lib/legal.ts` 的 `TERMS_SECTIONS` 陣列決定，
  不依賴 JSON 物件鍵序

## 動效注意

無進場動效、無 three.js。本頁是閱讀頁，動效預算保留給站內其他頁面。

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| 標題與各節內文 | 靜態 | 走 next-intl message 檔（`legal.terms`），不讀 Payload |
| 聯絡方式 | `Settings.email` `Settings.whatsappNumber` | email 連結與 `wa.me` 連結 |
| 最後更新日 | 靜態 | `apps/web/lib/legal.ts` 的 `LEGAL_UPDATED_AT` |

- 本頁**不讀** `Projects` 或 `Posts`
- 更新條款時同步改 `LEGAL_UPDATED_AT`
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
