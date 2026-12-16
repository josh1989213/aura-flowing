# 覆寫：聯絡 `/contact`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/contact`（en）與 `/zh-TW/contact`（zh-TW）。見
> [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md)。
>
> `/about` 的規格已獨立成
> [`about.md`](./about.md)。

## `/contact`

- 背景 `--sumi-900`（暗色收尾）
- 直排標籤 `04 / Contact`（英文）；中文語系為 `04 / 聯絡`
- 主體：巨大 Noto Serif 標語（`--type-display`）+ 藍色下劃線 CTA
- **沒有表單**（使用者指定：客戶只透過通訊軟體與 email 聯繫）
- WhatsApp 是唯一主 CTA：藍底白字（`--indigo-800` + `--ink-100`），大按鈕，48px 高
- email 以純文字呈現，`--ink-300`，hover 轉 `--ink-100` + 出現藍色下劃線
- 付款相關資訊**完全不出現在前台**（Wise 連結由使用者手打進聊天視窗）
  → 也**不放進 Payload 的 `settings`**（`settings` 是公開讀取的 global）
- 底部列：語系切換（EN / 中文）、社交連結、版權

### WhatsApp 連結

```
https://wa.me/886XXXXXXXXX?text=<URL-encoded>
```

- 國碼 886，不含 `+`、`-`、空白
- 預填訊息依頁面而不同（見 MASTER 與 decideLogs/03-site-layout.md 的對照表）
- 連結需 `rel="noopener noreferrer"` `target="_blank"`

### 語系切換器

- mono label 12px uppercase，兩個選項並排，中間以 1px 垂直線分隔
- 當前語系：`--indigo-200` 文字；另一語系：`--ink-500` + 極細朱色下劃線
  （朱色白名單第 5 項）
- 切換保留當前路徑（`/blog/xxx` → `/zh-TW/blog/xxx`），不回首頁
- 本頁是 `/contact` → `/zh-TW/contact`，切換保留路徑規則在此成立
- 語系切換器在**導覽列與頁尾各一個**，兩者行為完全一致
  （不做「導覽列回首頁、頁尾保留路徑」的區別）
- 目標語系沒有對應內容時，仍切換語系並停在對應路徑，
  並顯示「此內容僅有英文版本」的提示

## 動效注意

- 大標語可以有一次 400ms 的逐字進場（GSAP SplitText + `autoSplit: true`）→ **滲**
- WhatsApp 按鈕**不做**懸停放大，只做下劃線與亮度變化 → **滲**（無位移）
- 每個視窗只有一個動畫元素
- `prefers-reduced-motion: reduce` 時不做逐字進場，直接顯示

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| 大標語 | 靜態 | 走 next-intl message 檔，不讀 Payload |
| WhatsApp CTA | `Settings.whatsappNumber` | 號碼。連結在渲染時組合為 `wa.me` URL |
| email | `Settings.email` | 純文字連結 |
| 底部列社交連結 | `Settings.socialLinks` | 陣列，每項的 `label` / `url` |
| 底部列站名 | `Settings.siteName` | 版權列的品牌名 |

- `whatsappNumber` **只存號碼**，不存完整連結
  → `wa.me` 連結與預填訊息在渲染時依頁面組成，
  不把 URL 編碼規則塞進資料庫
- 本頁**不讀** `Projects` 或 `Posts`
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
