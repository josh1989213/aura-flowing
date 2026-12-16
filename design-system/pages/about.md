# 覆寫：關於 `/about`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。

## 區段順序與背景

| # | 區段 | 背景 | 直排標籤 |
|---|---|---|---|
| 01 | 自我介紹 | `--paper`（淺色區） | `03 / About` |
| 02 | 技能定義列表 | `--paper` | （接續 01） |
| 03 | 合作方式 | `--washi` | （接續 02） |

整頁是淺色區。`--paper` 與 `--washi` 的差本身就是分節，不加額外色塊。

## 自我介紹

- 左 7 欄 = 自我介紹正文，右 5 欄留白（不是置中，是「間」的結構）
- 正文 Noto Sans 17px、`line-height 1.85`、`max-width 40ch`
- 中文語系 `line-break: strict`
- 開頭一句大標語（Noto Serif，`--type-display`），
  下面是 `aboutIntro` 的 richText 內容
- 右 5 欄留白處放 AF 朱印（44 × 44，白名單第 1 項）與直排標籤

> 本頁是全站三個 AF 印記位置之一（導覽列、文章文末、本頁）。

## 技能定義列表

**不用標籤雲，用定義列表（`dl`）。**

每個技能一行三欄：

| 欄位 | 內容 | 樣式 |
|---|---|---|
| 技能名 | `name` | Noto Serif 18px，`--sumi-text` |
| 說明 | `note` | `--sumi-secondary` 15px，`lh 1.7` |
| 熟练度指示 | `level`（0–100） | 1px 細線 |

- 技能指示線：底線用 `--sumi-900`，未填滿部分用 `--border-on-light`
  → 不需要任何強調色
- 行與行之間用 1px `--border-on-light` 分隔，不用卡片框
- 技能之間的間距走 8px 階梯（`--space-4` 起）

> 「熟练度」用進度線而不是星等或數字標籤：
> 數字會讓人拿來比較（客戶會想「他只有 70 分？」），
> 細線只表示熟悉度，不做排名。

## 合作方式

- 背景 `--washi`（和紙色），與上方 `--paper` 形成和紙色差
- 內容量：4 種合作方式（例如「完整網站委託」「動效模組開發」
  「既有專案諮詢」「技術顧問」），
  每項一段文字 + 一個 1px 分隔線
- 段落文字 Noto Serif 20px，說明 Noto Sans 15px `--sumi-secondary`
- 這一段的結尾放一個 WhatsApp 連結（純文字 + 藍色下劃線），
  預填訊息與聯絡頁一致

> 合作方式的內容**不放在 Settings**。
> `Settings.skills` 是技能定義列表，
> 合作方式是靜態文案，走 next-intl 的 message 檔。
> 見 [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)。

## 動效注意

- 本頁**不做 three.js**，不用墨場景
- 技能指示線的填充用一次性的 ScrollTrigger 進場（`transform: scaleX`）→ **流**
  （有方向、由左至右編碼進度），每個視窗只有一個動畫元素
- `prefers-reduced-motion: reduce` 時，指示線直接顯示為滿格，不做動畫

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| 自我介紹 | `Settings.aboutIntro` | richText 正文，左 7 欄 |
| 自我介紹 | `Settings.siteName` | 頁面標題與 H1 的品牌名 |
| 技能定義列表 | `Settings.skills` | 陣列，每項的 `name` / `note` / `level` |
| 合作方式 | 靜態 | 走 next-intl message 檔，不讀 Payload |

- `Settings` 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
- 本頁**不讀** `Projects` 或 `Posts`（那是首頁與部落格的事）
