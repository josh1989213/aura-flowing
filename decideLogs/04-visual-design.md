# 決策 04：視覺設計

**狀態**：已定案
**決策日期**：2026-12-05
**對應設計系統**：[`design-system/MASTER.md`](../design-system/MASTER.md)
**介面層決策紀錄**：[`design-system/DECISIONS.md`](../design-system/DECISIONS.md)
**方法**：ui-ux-pro-max skill（style / color / typography / landing / gsap / ux 領域查詢 +
WCAG 對比實測）

> **本文件在 2026-12-05 更新**：色彩方向由「朱主藍輔」改為「**藍主朱輔**」，
> 印記內容定為 **AF**，部落格雙底色定案。理由見
> [`design-system/DECISIONS.md`](../design-system/DECISIONS.md) 的 UX-003 / UX-004 /
> UX-005 / UX-006。

---

## 決策內容

**方向代號：藍與朱 (Indigo & Vermilion)**

| 項目 | 決策 |
|---|---|
| 風格 | 東亞排版原則（留白為結構、格線為紀律、層次靠明度不靠陰影） |
| 主畫布 | 暗色 `#0A0A0A`（展示區）／淺色 `#FAFAFA` + `#F5F2EC`（部落格閱讀） |
| **主色** | **藍染 indigo `#1B3A6B`～`#8FB0DC`**：按鈕、連結、focus ring、選取狀態、直排編號 |
| **輔色** | **朱 `#FF3D00`**，白名單五處、面積 < 3% |
| 備用色 | 金 `#C8A96A`（僅獲獎標記，< 1%） |
| 字體 | Noto Serif JP（Display）+ Noto Sans JP（Body）+ JetBrains Mono（標籤） |
| 形狀 | `border-radius: 0`、`box-shadow: none`，層次靠 1px 線與明度階梯 |
| 印記 | **AF** 朱文方印，縱向堆疊，44/52px |
| 語系 | 英文為主 + zh-TW 次要，i18n |
| 動態 | expo.out 進場 400–700ms、離場 200–300ms（永遠比進場快）、每視窗最多 2 個動畫元素 |
| 語言切換 | 頁面右上角 mono 切換器，保留當前路徑 |

---

## 理由

### 為什麼是「排版原則」而不是「符號」

東亞印記如果靠燈籠、毛筆、印章圖樣這類符號堆砌，會立刻掉進刻板印象，
而且會拉低專業度 — 你的客戶是來評估你能不能做出商業級動效的。

真正的東亞視覺語言在**排版與空間觀念**裡：
- 間（ま）留白作為結構 — 日本設計裡空白是承載意義的載體
- 障子式格線作為紀律
- 無陰影、靠明度差製造層次（平面印刷傳統）
- 直排文字（縦書き）作為側標
- 印章（朱印）作為唯一的彩色符號，且只出現在三處

這套做法既在地、又是專業設計的共通語言（瑞士網格 + 編輯排版），
所以不會看起來像「裝飾過的模板」。

### 為什麼主畫布是暗色

1. three.js 作品在暗底上對比最好，你的展示專案本身就是賣點。
2. 部落格切到淺色（`--paper` / `--washi`）形成明暗節奏，閱讀體驗好。
3. ui-ux-pro-max 的 Portfolio Grid 模式建議「中性背景讓作品說話」，
   暗色 + 單一強調色最符合這個原則。

### 為什麼是「藍主朱輔」而不是「朱主藍輔」

- **真實的印記邏輯就是主色大量、印記稀有**：藍染布是東亞傳統工藝的主色，
  朱是印章的稀有色。改成藍主朱輔後，朱色因為被壓縮到 < 3%，
  辨識度反而**提高**（原本朱色要當 CTA 時必須大面積使用，反而稀釋了它的辨識力）
- **冷色鋪底 + 暖色點綴**是東西方都讀得懂的層級關係，比單一暖色主調
  更適合偏冷、偏技術的定位
- 實測支撐：`#1B3A6B` on `#FAFAFA` = **10.79**（AAA），可作淺底連結與正文色
- 代價：原本「朱底墨字」的強烈反轉 CTA 消失，需要靠藍底白字與版面反轉重建視覺重量

### 藍主朱輔的關鍵限制（實測發現，非估算）

- 深藍 `#1B3A6B` 壓在墨底 `#0A0A0A` 只有 **1.76** → 幾乎看不見。
  所以**暗底的藍一律用淺階**（`#6E93C9` = 6.30 AA / `#8FB0DC` = 8.87 AAA）
- 淺階藍 `#6E93C9` on `#F5F2EC` 只有 **2.81** → **淺底不可用淺藍**，
  一律用 `#1B3A6B`
- 朱色壓在藍底只有 **3.18** → 朱色**不可**放在藍底上，只能放墨底或紙底
- 次要按鈕邊框若用 `--sumi-600` (#262626) 對墨底只有 **1.31**，
  不足以界定元件邊界 → 改用 `--indigo-300`（6.30）

### 朱色白名單（只允許這五處）

1. AF 朱印（導覽列、文章文末、About 頁）
2. 卡片 hover 掃光（峰值 20%）
3. 部落格引用左側 2px 直線
4. Demo 載入環
5. 語系切換「非當前語系」提示

朱色 CTA、focus ring、大面積背景全部禁用。

### 為什麼用 Noto Serif JP 當英文標題字體

- 資料庫的 typography 領域給出 "Japanese Elegant" 配對：Noto Serif JP + Noto Sans JP，
  定位為「japanese, elegant, traditional, modern, multilingual」
- 它的 Latin 子集（Source Han Serif Latin）是優秀的編輯體明朝體，
  **英文排版本身就有氣質，不會像用 Noto Sans 那樣平淡**
- 關鍵優勢：同一套字體涵蓋 Latin / TC / JP，
  **切換語系不需要換字體堆疊**，不會出現兩套字體並存的排版斷裂
- 搭 JetBrains Mono 做技術標籤 → 「設計師的工程師」定位，
  與 GSAP + three.js 的技術調性一致

### 為什麼自架字體（next/font）

台灣連 Google Fonts 延遲不穩。`next/font` 在建置時下載並自架，
走自己的網域 + Cloudflare CDN（與你的 Workers 架構一致），
同時可完全控制字重子集與快取標頭，每個語系只載需要的子集。

---

## 已確認的技術事實

### WCAG 對比實測（已計算驗證）

| 組合 | 比值 | 等級 |
|---|---|---|
| `#FAFAFA` on `#0A0A0A` | 18.97 | AAA |
| `#B4B4B4` on `#0A0A0A` | 9.55 | AAA |
| `#8A8A8A` on `#0A0A0A` | 5.73 | AA |
| `#8FB0DC` on `#0A0A0A` | 8.87 | AAA | 暗底藍首選 |
| `#6E93C9` on `#0A0A0A` | 6.30 | AA | 暗底藍最低階 |
| `#6E93C9` on `#141414` | 5.86 | AA |
| `#6E93C9` on `#1E1E1E` | 5.30 | AA |
| `#FF3D00` on `#0A0A0A` | 5.58 | AA | 印記 |
| `#0A0A0A` on `#FF3D00` | 5.58 | AA | 印記刻字 |
| `#FF3D00` on `#141414` | 5.19 | AA |
| `#C8A96A` on `#0A0A0A` | 8.80 | AAA | 獲獎標記 |
| `#0A0A0A` on `#F5F2EC` | 17.72 | AAA |
| `#5A5750` on `#F5F2EC` | 6.45 | AA |
| `#5A5750` on `#FAFAFA` | 6.90 | AA |
| `#0A0A0A` on `#FAFAFA` | 18.97 | AAA |
| `#D63300` on `#FAFAFA` | 4.64 | AA | 淺底朱色文字（僅 paper） |
| `#1B3A6B` on `#FAFAFA` | 10.79 | AAA | 淺底藍首選 |
| `#1B3A6B` on `#F5F2EC` | 10.08 | AAA |
| `#24487E` on `#FAFAFA` | 8.74 | AAA |
| `#4A6FA5` on `#FAFAFA` | 4.90 | AA | 淺底次要藍 |
| `#4A6FA5` on `#F5F2EC` | 4.57 | AA |
| `#FAFAFA` on `#1B3A6B` | 10.79 | AAA | 藍底白字按鈕 |
| `#FAFAFA` on `#24487E` | 8.74 | AAA | 按鈕 hover |
| `#B4B4B4` on `#1B3A6B` | 5.43 | AA | 深藍底次要文字 |
| `#1B3A6B` on `#0A0A0A` | 1.76 | ❌ 深藍不可放墨底 |
| `#24487E` on `#0A0A0A` | 2.17 | ❌ |
| `#6E93C9` on `#F5F2EC` | 2.81 | ❌ 淺底不可用淺藍 |
| `#8FB0DC` on `#FAFAFA` | 2.14 | ❌ |
| `#FF3D00` on `#1B3A6B` | 3.18 | ❌ 朱不可壓藍底 |
| `#FF3D00` on `#FAFAFA` | 3.40 | ⚠ 僅限 ≥24px 或圖形 |
| `#D63300` on `#F5F2EC` | 4.34 | ⚠ 淺底正文改用墨色 |
| `#C8A96A` on `#FAFAFA` | 2.15 | ❌ 金只在墨底 |
| `#B4B4B4` on `#6E93C9` | 1.52 | ❌ 淺藍底上的文字用白或墨 |

### GSAP 授權（已查證官方文件）

- **GSAP 於 2025-04-30 起完全免費**（Webflow 收購 GreenSock），
  所有 Club 付費外掛含 **SplitText、ScrollTrigger、MorphSVG、ScrollSmoother** 全數免費
- 目前版本線為 3.x，最新 3.13

### SplitText 3.13 關鍵能力（影響 i18n 與動畫實作）

- `autoSplit: true` → 字體載入或寬度變化時自動重新切分（**必開**，否則字體載入後版面錯位）
- `mask: 'lines'` → 遮罩上升效果，`overflow: clip` 由外層處理
- `aria: 'auto'`（預設）→ 自動加 `aria-label` 與 `aria-hidden`，螢幕閱讀器可正常朗讀
- `prepareText()` → 可插入零寫空格切分中文（中文詞間無空格，**i18n 必用**）
- 必須設定 `font-kerning: none; text-rendering: optimizeSpeed` → 避免切字後字距位移
- **不要**對 SplitText 元素使用 `text-wrap: balance`
- 動畫必須建立在 `onSplit()` 回調內，unmount 時 `revert()`

### ui-ux-pro-max 資料庫給出的動效規範

| 類型 | 等級 | 長度 | easing |
|---|---|---|---|
| Stagger List | Complex | 400–700ms | `expo.out` |
| Page Transition | Complex | 500–800ms | `expo.inOut` |
| Hover Micro-interaction | Complex | 300–500ms | `elastic.out(1,0.4)` |
| Scroll Reveal | Subtle | 300–400ms | `power1.out` |

**離場必須比進場快**，否則 back/forward 會感覺遲鈍。

### UX 指引（severity 標示為 High 的項目）

1. `prefers-reduced-motion` 必須實作 — 對這個動效密集的站尤其重要
2. 每個視窗最多 1–2 個動畫元素 — 否則注意力渙散
3. 禁止 scroll-jacking（會造成噁心）
4. 鍵盤 focus ring 必須可見
5. 非同步操作要有載入狀態

### Portfolio Grid 版面模式（資料庫）

- 區段順序：Hero → Project Grid → About → Contact
- CTA 位置：作品卡 hover + 頁尾聯絡
- 色彩策略：中性背景讓作品說話，黑白文字，強調色最小化

→ 與本專案 `03-site-layout.md` 的版面一致。

---

## 三個東亞版面裝置的實作要點

### 1. 縦書き直排側標

```css
.vertical-label {
  writing-mode: vertical-rl;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
}
```

每個 section 一個：`01 / Selected Works`、`02 / Journal` …
桌機 sticky 於左緣，手機改水平置於標題上方。

### 2. AF 朱印

```css
.seal {
  width: 44px; height: 44px;
  background: var(--vermilion);
  color: var(--sumi-900);
  flex-direction: column;   /* 縱排：A 上、F 下 */
  transform: rotate(-3deg);
}
```

內容為 **AF**（Aura Flowing 首字母），縱向堆疊，符合真實二字方印排法，
並呼應全站縦書き的字向系統。

只用三處：導覽列 logo（44px）、文章文末簽名（52px）、About 頁（44px）。
真實印章不會是正的，所以固定 -3deg 旋轉。

### 3. 墨流し Hero 場景

three.js 渲染**單色**墨水擴散（噪聲驅動的滲透邊界），
不用多色漸層、不加 bloom 炫光。這既是視覺識別，也直接就是第一個展示專案。

---

## i18n 的排版處理

| 項目 | en | zh-TW |
|---|---|---|
| 行高 | 1.6 | 1.85 |
| 行寬 | max 65ch | max 40ch |
| 斷行 | `hyphens: auto` | `line-break: strict` + `overflow-wrap: anywhere` |
| SplitText | 預設 | 需 `prepareText` 插入零寬空格 |
| 日期 | `2026-12-05` | `2026 年 12 月 1 日` |
| 閱讀時間 | `8 min read` | `8 分鐘閱讀` |
| 避頭尾 | — | `text-spacing-trim` + 避免標點在行首 |

所有 UI 字串走 Payload 的 locale 欄位或 next-intl，不可硬編碼。

---

## 已確認（2026-12-05）

1. **印記內容** → **AF**（Aura Flowing 首字母），縱向堆疊朱文方印。
   見 [UX-005](../design-system/DECISIONS.md#ux-005)。
2. **色彩階層** → **藍主朱輔**。藍染擔任主色，朱色限於白名單五處、面積 < 3%。
   見 [UX-003](../design-system/DECISIONS.md#ux-003)、
   [UX-004](../design-system/DECISIONS.md#ux-004)。
3. **部落格底色** → 列表頁 `--paper`、文章頁 `--washi`。
   見 [UX-006](../design-system/DECISIONS.md#ux-006)。

### 仍待實作階段決定

- 印記內縮刻邊的具體實作方式（偽元素 vs `outline`），需在 44px 下目視驗證
- 首頁第 06 區 CTA 區塊背景：白底（維持原案）或 `--indigo-900` 深藍底

---

## 取捨

- **放棄玻璃模糊 / 玻璃態卡片** → 與「深度靠明度差」原則衝突，但少了現代 SaaS 的
  流行感，換來平面印刷的質感與效能
- **放棄多色漸層 hero** → 藍與朱的主從關係比單一暖色更強烈，但視覺層次較單純
- **放棄英文優先的通用字體（如 Inter / Space Grotesk）** → 換來與東亞印記一致的
  排版語彙與單一 i18n 字體堆疊；代價是英文標題字重選擇較少
- **放棄首頁全暗色** → 換來明暗節奏與部落格的閱讀舒適度
- **放棄 scroll-jacking 與大量動畫** → 換來無障礙合規與專業可信度
- **放棄「朱底墨字」的強烈反轉 CTA** → 改為藍底白字後，視覺重量需要靠版面反轉
  （白底區塊）與尺寸重建；朱色因此得以保留辨識度
