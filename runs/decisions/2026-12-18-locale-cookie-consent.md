# Decision：語系 cookie 改為 URL-only + 同意橫條

## 背景

`/zh-TW` 一直是中文，但 `/` 每次載入都被導去 `/zh-TW`：next-intl 的
`localeDetection` 預設開啟，會依 `NEXT_LOCALE` cookie 或 `Accept-Language`
直接導向。使用者在 `/zh-TW` 按 EN 時產生 `/`，又被導回中文，看起來像按鈕失效。
`decideLogs/07` 的註記原本寫「不導向、只記 cookie」，與實際行為不符。

## 選項與決定

- 選項 A：`localeDetection: false`，URL 是唯一依據。
- 選項 B：保留偵測，只在切換時改寫 cookie。
- 選項 C：自訂 middleware，只有 `/` 讀 cookie，其餘路徑不導向。
- **決定**：A + C。`routing.ts` 關掉 `localeDetection` 與 `localeCookie`；
  `middleware.ts` 只對 `/` 檢查 `NEXT_LOCALE`，值為 `zh-TW` 時 307 到 `/zh-TW`。
- 同時加 cookie 同意橫條（AURA 風格底部橫條）：
  - 同意狀態（`accepted` / `necessary`）存在 `localStorage`（key `aura-consent`），
    所以做出選擇前不寫任何 cookie。
  - 只有按「接受」才寫 `NEXT_LOCALE`（一年、`SameSite=Lax`）。
  - `LocaleSwitch` 點擊時同步改寫 cookie，避免 `/` 又被導回舊語系。

## 影響

- 首次造訪一律英文，不受瀏覽器語言影響。
- 「只用必要 cookie」的訪客不會被記住語系，`/` 永遠英文。
- `decideLogs/07` 的語系偵測段與待確認項目 2 已更新為此定案。
- `ConsentBanner` 掛在 `[locale]` layout，所以 demo 頁也會出現。
- 若未來加入分析類 cookie，橫條需改成分類式同意；目前只涵蓋功能性的語系 cookie。
