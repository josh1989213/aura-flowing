# AURA — 設計系統主檔 (MASTER)

> 全站唯一的設計真實來源。任何頁面開工前先讀本檔；
> 若 `design-system/pages/<頁面>.md` 存在，該頁的規則覆寫本檔。

- **版本**：2.0
- **建立日期**：2026-12-05
- **方向代號**：藍與朱 (Indigo & Vermilion)
- **色彩階層**：藍染為主色、朱為輔色（< 3%）、金為備用（< 1%）
- **對應決策**：[`decideLogs/04-visual-design.md`](../../decideLogs/04-visual-design.md)
- **介面層決策紀錄**：[`design-system/DECISIONS.md`](./DECISIONS.md)

---

## 一、概念

一個以互動展示專案為核心的接案作品集。視覺要讓客戶在還沒看任何作品前，
就已經感受到你的動效水準，同時因為你是台灣人，要帶出**東亞的印記**。

東亞印記不靠燈籠、印章圖樣、浮世繪這類符號堆砌，而靠**排版原則與空間觀念**：
留白是結構而不是裝飾、格線是紀律而不是裝飾、顏色是節制而不是豐富。
這套系統用五個字概括：**墨・藍・流・間・滲**。

這五字對應謝赫六法的「氣韻生動」：**氣**是墨暈擴散、**韻**是節奏留白、
**生動**是流動。專案名 AURA FLOWING 的兩半各有所指——Aura 是氣，
Flowing 是流。流是方向與慣性，不是裝飾：水順應地勢，不繞圈。
**滲**是墨滴進紙：無方向、由邊界向外擴、濃度先起，是流之後留下的痕跡。

色彩階層是 **藍主朱輔**：藍染承載所有互動狀態（按鈕、連結、focus、選取），
朱只留在印記與極少數符號上（面積 < 3%），金僅供獲獎標記（< 1%）。
理由與實測見 [`DECISIONS.md` UX-003 / UX-004](./DECISIONS.md#ux-003)。

---

## 二、六條設計原則

| # | 原則 | 為什麼是東亞的 | 實作方式 |
|---|---|---|---|
| 1 | **間 (ma) 是結構** | 日本設計的核心是讓空白承載意義，不是留白是「沒東西」 | section 垂直間距 ≥ 96px；內容不置中，而是刻意偏置於 12 欄格的特定欄位；hero 主文案佔 7 欄、右側留 5 欄空白 |
| 2 | **格線是紀律** | 障子紙門的分格結構 | 嚴格 12 欄格線 + 1px 髮絲分隔線（`--border-on-dark` / `--border-on-light`）；區塊之間用 1px 線而非陰影分隔 |
| 3 | **深度靠明度差，不靠陰影** | 平面印刷傳統無 box-shadow | `border-radius: 0`（全部元件）、`box-shadow: none`；層次用 `#0A0A0A → #141414 → #1E1E1E` 的階梯與顏色反轉 |
| 4 | **藍主朱輔：朱是例外，不是規則** | 藍染是傳統工藝主色，朱是印章的稀有色 | 藍負責按鈕／連結／focus／選取；朱只出現在白名單：AF 印記（3 處）、卡片 hover 掃光、部落格引用直線、demo 載入環、語系切換提示。全站朱色面積 < 3% |
| 5 | **動畫是呼吸，不是表演** | 緩與留白 | 進場動畫 400–700ms、`expo.out`；退出比進場快 30–40%；同一視窗最多 2 個動畫元素 |
| 6 | **流是方向，不是裝飾** | 東方的水觀是順應地勢，不是無盡旋轉 | 全站動效只允許兩種動詞：**滲**（無方向、向外擴散）與**流**（有方向、具慣性）；禁止無目的的 loop、禁止與輸入方向相反的位移 |

### 反面清單（Anti-patterns）

- ❌ 圓角卡片 + 陰影 + 玻璃模糊（Apple 風格）→ 與原則 3 衝突
- ❌ 多色漸層背景、霓虹紫 → 與「藍主朱輔」衝突
- ❌ 灯笼 / 富士山 / 毛筆字 PNG 裝飾 → 刻板印象，會拉低專業度
- ❌ 全站三欄等寬對稱網格 → 失去「間」的結構感
- ❌ 每個元素都動畫 → 違反原則 5，會造成注意力渙散
- ❌ 純黑 `#000000` 大面積背景（OLED smear）→ 用 `#0A0A0A`
- ❌ 朱色 CTA / 朱色 focus ring → 主色歸藍，朱只作稀有符號
- ❌ 藍底上疊朱色（對比僅 3.18）→ 朱色只放墨底或紙底
- ❌ 純裝飾性的無限循環動畫（水紋背景、持續旋轉的場景）→ 與原則 5、6 衝突
- ❌ 與使用者輸入方向相反的動畫（往上捲卻往下滑）→ 違反「流」的慣性語意

---

## 三、色彩

### 3.1 色票

**暗色畫布（主視覺、Hero、作品區）**

| Token | Hex | 用途 |
|---|---|---|
| `--sumi-900` | `#0A0A0A` | 主背景 |
| `--sumi-800` | `#141414` | 卡片、抬升面 |
| `--sumi-700` | `#1E1E1E` | 卡片 hover |
| `--sumi-600` | `#262626` | 髮絲邊框 |
| `--sumi-500` | `#2E2E2E` | 分割線強調 |

**淺色畫布（部落格閱讀、About、Contact）**

| Token | Hex | 用途 |
|---|---|---|
| `--paper` | `#FAFAFA` | 淺色區背景 |
| `--washi` | `#F5F2EC` | 和紙暖白區背景、文章內文 |
| `--border-on-light` | `#E5E1D8` | 淺色區髮絲邊框 |

**文字**

| Token | Hex | 用途 |
|---|---|---|
| `--ink-100` | `#FAFAFA` | 暗底主文字 |
| `--ink-300` | `#B4B4B4` | 暗底次要文字 |
| `--ink-500` | `#8A8A8A` | 暗底註記、標籤 |
| `--sumi-text` | `#0A0A0A` | 淺底主文字 |
| `--sumi-secondary` | `#5A5750` | 淺底次要文字 |

**強調色 — 藍染（主色）**

| Token | Hex | 用途 |
|---|---|---|
| `--indigo-900` | `#14294B` | 深藍。淺底主色塊、反轉背景 |
| `--indigo-800` | `#1B3A6B` | 藍染原色。淺底正文、連結、focus ring（淺底） |
| `--indigo-700` | `#24487E` | 藍染中間調。主按鈕 hover、深藍底上的次要文字 |
| `--indigo-500` | `#4A6FA5` | 中藍。淺底次要文字與標籤（對比 4.90） |
| `--indigo-300` | `#6E93C9` | 淺藍。**暗底的藍一律用這階或更淺**（對比 6.30） |
| `--indigo-200` | `#8FB0DC` | 淡藍。暗底高亮文字、focus ring（暗底）、AAA 級 |

**強調色 — 朱（輔色，嚴格節制）**

| Token | Hex | 用途 |
|---|---|---|
| `--vermilion` | `#FF3D00` | 朱。AF 印記底、hover 掃光、引用直線、載入環 |
| `--vermilion-deep` | `#D63300` | 朱（淺底版，僅用於 `#FAFAFA` 上的文字） |

**備用色 — 金（極少量）**

| Token | Hex | 用途 |
|---|---|---|
| `--gold` | `#C8A96A` | 金。僅獲獎標記。不得與朱色同元件出現，全站 < 1% |

### 3.2 對比實測（WCAG 2.1 相對亮度比，腳本計算驗證）

**暗底文字**

| 組合 | 比值 | 等級 | 判定 |
|---|---|---|---|
| `--ink-100` on `--sumi-900` | 18.97 | AAA | ✅ |
| `--ink-300` on `--sumi-900` | 9.55 | AAA | ✅ |
| `--ink-500` on `--sumi-900` | 5.73 | AA | ✅ |
| `--indigo-200` on `--sumi-900` | 8.87 | AAA | ✅ 暗底藍首選 |
| `--indigo-200` on `--sumi-800` | 8.26 | AAA | ✅ |
| `--indigo-300` on `--sumi-900` | 6.30 | AA | ✅ 暗底藍最低階 |
| `--indigo-300` on `--sumi-700` | 5.30 | AA | ✅ |
| `--vermilion` on `--sumi-900` | 5.58 | AA | ✅ |
| `--vermilion` on `--sumi-800` | 5.19 | AA | ✅ |
| `--gold` on `--sumi-900` | 8.80 | AAA | ✅ |
| `--ink-300` on `--indigo-800` | 5.43 | AA | ✅ 深藍底上的次要文字 |

**淺底文字**

| 組合 | 比值 | 等級 | 判定 |
|---|---|---|---|
| `--sumi-text` on `--washi` | 17.72 | AAA | ✅ |
| `--sumi-secondary` on `--washi` | 6.45 | AA | ✅ |
| `--sumi-secondary` on `--paper` | 6.90 | AA | ✅ |
| `--sumi-text` on `--paper` | 18.97 | AAA | ✅ |
| `--indigo-800` on `--paper` | 10.79 | AAA | ✅ 淺底藍首選 |
| `--indigo-800` on `--washi` | 10.08 | AAA | ✅ |
| `--indigo-700` on `--paper` | 8.74 | AAA | ✅ |
| `--indigo-500` on `--paper` | 4.90 | AA | ✅ 淺底次要藍 |
| `--indigo-500` on `--washi` | 4.57 | AA | ✅ |
| `--vermilion-deep` on `--paper` | 4.64 | AA | ✅ |

**禁止組合（實測不合格）**

| 組合 | 比值 | 判定 |
|---|---|---|
| `--indigo-800` on `--sumi-900` | 1.76 | ❌ 深藍不可放墨底 |
| `--indigo-700` on `--sumi-900` | 2.17 | ❌ |
| `--indigo-300` on `--washi` | 2.81 | ❌ 淺底不可用淺藍 |
| `--indigo-200` on `--paper` | 2.14 | ❌ |
| `--vermilion` on `--indigo-800` | 3.18 | ❌ 朱不可壓在藍底 |
| `--vermilion` on `--paper` | 3.40 | ⚠ 僅限 ≥24px 或圖形 |
| `--vermilion-deep` on `--washi` | 4.34 | ⚠ 淺底正文一律用墨色 |
| `--gold` on `--paper` | 2.15 | ❌ 金只在墨底 |
| `--ink-300` on `--indigo-300` | 1.52 | ❌ 淺藍底上的文字用 `--ink-100` 或 `--sumi-900` |

### 3.3 藍色使用規則（硬性）

1. **暗底** → 用 `--indigo-300` (#6E93C9) 或 `--indigo-200` (#8FB0DC)。
   深階藍在墨底只有 1.76，幾乎看不見，**絕不可用**。
2. **淺底** → 用 `--indigo-800` (#1B3A6B) 或 `--indigo-500` (#4A6FA5)。
   淺階藍在紙底只有 2.81，**絕不可用**。
3. 深藍底 `--indigo-800` 上的文字用 `--ink-100` 或 `--ink-300`。
4. 藍色面積可達 12%（含按鈕、連結底），是全站的主要彩色量。

### 3.4 朱色使用白名單（硬性）

朱色**只允許**出現在這七處，其餘任何位置都不得使用：

1. **AF 朱印** — 導覽列、文章文末、About 頁、首頁 CTA（共 4 處）
2. **卡片掃光** — 縮圖 hover 與手機翻卡各一道低透明度暖光，峰值 20%
3. **部落格引用左側直線** — 2px
4. **Demo 載入環** — 1px 圓環旋轉
5. **語系切換「非當前語系」提示** — 極細下劃線
6. **行動按鈕 hover 掃光** — 疊在藍底或底線之上的一道 20% 朱光，300ms（UX-026）
   實作為雙層：20% 核心 + 10% 外圈光暈，峰值仍為 20%
7. **靈感庫 demo 的編號朱印** — 卡片堆疊 demo 內的數字方印，置於卡片正中央，
   單枚 ≤ 64px，五枚合計遠低於 3% 面積上限（UX-029）。數字屬圖形標記，須有 `aria-label`

附加規則：

6. 朱色不可放在藍底上（對比 3.18，不合格）。
   **唯一例外**是第 6 項的掃光光層：它是 20% 峰值的裝飾漸層，
   不是文字色、不是底色，也不承載資訊。
7. 淺底上的朱色文字只能用 `--vermilion-deep` 且底色必須是 `--paper`；
   淺底正文一律 `--sumi-text`。
8. 全站朱色覆蓋面積 **< 3%**。
9. 金色不得與朱色出現在同一元件，且只在墨底使用。

### 3.5 材質

- 和紙紋理：淺色區疊一層 noise，`opacity: 0.03`，`mix-blend-mode: multiply`，
  `pointer-events: none`，固定在 viewport
- 墨暈（ink wash）：Hero 的 three.js 場景用**單色**噪聲擴散 shader（墨滲效果），
  不使用多色漸層 — 這同時就是你的第一個展示專案
- 禁止：`backdrop-filter` 玻璃模糊（與原則 3 衝突，且需原生驅動）

---

## 四、字體

### 4.1 三件式

| 角色 | 字體 | 字重 | 用途 |
|---|---|---|---|
| Display | **Noto Serif JP** | 500–700 | H1–H3、hero、數字 |
| Body / UI | **Noto Sans JP** | 300–500 | 內文、說明框、導覽 |
| Mono / Label | **JetBrains Mono** | 400 | 技術標籤、日期、分類、編號 |

**為什麼用 Noto Serif JP 當英文標題字體**：它的 Latin 子字集（Source Han Serif Latin）
本身就是優秀的編輯體明朝體，英文排版有氣質，同時它原生涵蓋日文與繁體中文，
**切換語系時不需要換字體堆疊**，避免兩套字體並存的排版斷裂感。

**自架字體（重要）**：用 `next/font` 在建置時下載並自架，走自己的網域 +
Cloudflare CDN。台灣連 Google Fonts 延遲不穩，且自架可完全控制字重子集與
快取標頭。每個語系只載入需要的子集（Latin / TC / JP）。

### 4.2 字級

```css
--type-display: clamp(3rem, 9vw, 7.5rem);   /* 48–120px, 600, tracking -0.03em, lh 0.95 */
--type-h1:      clamp(2.25rem, 5.5vw, 4rem); /* 36–64px,  600, lh 1.05 */
--type-h2:      clamp(1.5rem, 3vw, 2.25rem); /* 24–36px, 600, lh 1.15 */
--type-h3:      1.25rem;                     /* 20px, 600 */
--type-body:    1rem;                         /* 16px */
--type-lead:    1.125rem;                     /* 18px, 說明框 */
--type-label:   0.75rem;                      /* 12px mono, uppercase, tracking 0.16em */
```

### 4.3 語系差異（i18n 必讀）

| 項目 | en | zh-TW / ja |
|---|---|---|
| 行高 | 1.6 | 1.85 |
| 單行字數上限 | 65ch | 40 個漢字（`max-width: 40em`；`ch` 以拉丁字母「0」計，40ch 只有約 20 字） |
| 內文字級 | 16px | 16–17px（漢字視覺偏小） |
| 斷行 | `hyphens: auto` | `word-break: normal; line-break: strict; overflow-wrap: anywhere` |
| 標點 | — | 避頭尾：`text-spacing-trim` / 盡量避免行首標點 |
| 垂直排版 | 不用 | 可用 `writing-mode: vertical-rl` |
| 日期 | `2026-12-05` | `2026.12.05` 或 `民國115年12月5日` |

### 4.4 GSAP SplitText 與中文

SplitText 3.13 支援 `prepareText()` 插入零寬空格來切分中文（中文詞間無空格）：

```js
SplitText.create('.headline', {
  type: 'words, chars',
  autoSplit: true,            // 字體載入後自動重新切分
  mask: 'lines',              // 遮罩上升效果
  prepareText: (text) => text.replace(/([\u4E00-\u9FFF])(?=[\u4E00-\u9FFF])/g, '$1\u200B'),
  onSplit(self) { return gsap.from(self.chars, { yPercent: 100, opacity: 0, stagger: 0.02, ease: 'expo.out', duration: 0.6 }) },
})
```

必要設定：`aria: 'auto'`（預設，自動加 `aria-label` 與 `aria-hidden`）、
`font-kerning: none; text-rendering: optimizeSpeed`（避免切字後字距位移）、
**不要**對 SplitText 元素使用 `text-wrap: balance`。

---

## 五、版面

### 5.1 格線

```
12 欄 · gap 24px（桌機）/ 16px（平板）/ 12px（手機）
容器最大寬度 1440px，頁邊距 clamp(20px, 5vw, 80px)
```

### 5.2 間距階梯（8px 基準）

`4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128 · 192`

- 區塊之間：**96–192px**（這就是「間」，不要壓縮）
- 區塊內元素：16–32px
- 卡片內：24px
- 文字與說明框：12–16px

### 5.3 形狀與層次

```css
--radius: 0px;      /* 所有元件，含卡片、按鈕、輸入框、modal */
--shadow: none;     /* 一律不用 */
```

深度階梯：背景 `#0A0A0A` → 卡片 `#141414` → hover `#1E1E1E`；
或用顏色反轉（`background: var(--ink-100); color: var(--sumi-900)`）製造對比。

### 5.4 三個東亞版面裝置（實作重點）

**(a) 縦書き — 直排側標**

每個 section 左緣放一個直排標籤，是最有效且最不廉價的日式雜誌感：

```css
.vertical-label {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--ink-500);
}
```

用法：`01 / Selected Works`、`02 / Blog`、`03 / About`、`04 / Contact`。
桌機固定於 section 左緣（sticky），手機改為水平顯示在標題上方。

**編號用藍色**：`--indigo-300` (#6E93C9)，對比 6.30（AA）——
編號是導覽資訊，屬主色職責；其餘文字維持 `--ink-500`。

```css
.vertical-label {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--ink-500);
}
.vertical-label .index { color: var(--indigo-300); }
```

**(b) 朱印 — AF 印記**

你的品牌印記，同時是 logo。內容為 **AF**（Aura Flowing 首字母），
以 serif 字體排成一行，呼應封面圖上的朱印。

實作為 inline SVG（`apps/web/components/ui/Seal.tsx`）：朱色方塊、
和紙白的內縮刻邊與 serif AF，邊緣以 `feTurbulence` + `feDisplacementMap`
位移出毛邊，模擬手工蓋印而非印刷：

```tsx
<svg viewBox="0 0 100 100" style={{ transform: 'rotate(-3deg)' }}>
  <filter id="sealEdge">                       {/* 毛邊，每實例唯一 id */}
    <feTurbulence baseFrequency="0.08" numOctaves="3" seed="7" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" />
  </filter>
  <rect width="100" height="100" fill="var(--vermilion)" opacity="0.94" />
  <rect x="6" y="6" width="88" height="88" stroke="var(--washi)" stroke-width="2.5" />
  <text x="50" y="62" font-family="Georgia, 'Times New Roman', serif" font-size="40">AF</text>
</svg>
```

- 顏色：朱底 `--vermilion`，字與內框 `--washi`（和紙白），全站一致
- 對比：`#F5F2EC` on `#FF3D00` 約 **2.8**。44px 的 logo 屬於圖形標記，
  以 `role="img"` + `aria-label` 提供名稱；正文不使用此配色組合
- 尺寸：導覽列與 About 頁 44px；文章文末簽名與首頁 CTA 52px
- 毛邊濾鏡的 id 必須每實例唯一（`useId`），一頁可能同時有多個朱印

用在：導覽列 logo、文章文末簽名、About 頁、首頁 CTA（墨團聚合成章，可點擊開 WhatsApp）。**全站只這四處。**

**(c) 墨流し — Hero 的墨暈場景**

Hero 的 three.js canvas 渲染**單色**墨水擴散（噪聲驅動的滲透邊界），
不做多色漸層、不加 bloom 炫光。這既是視覺識別，也是你的第一個展示專案。

---

## 六、動態

### 6.0 兩個動詞：滲與流

全站動效只允許兩種動詞。每個動效都必須能被歸類為其中之一，
實作時以 `data-motion="permeate"` 或 `data-motion="current"` 宣告在元素或 section 上：

| | **滲 permeate** | **流 current** |
|---|---|---|
| 比喻 | 墨滴進紙：由邊界往外擴，濃度先起、位移後到 | 水流過石：有方向、有慣性、可被拖曳或隨捲動推進 |
| 進場 | `expo.out` 400–700ms | `expo.out` 400–700ms |
| 離場 | `power1.in` 200–300ms | `power1.in` 200–300ms |
| 位移 | 8–24px，方向由原點向外 | 8–24px，方向跟隨捲動或游標 |
| 允許的手法 | 透明度先行（opacity 比位移早 20%） | `scrub`、`lerp` 阻尼、stagger 0.02–0.06 |
| 用在 | 文字遮罩上升、區塊淡入、hover、卡片掃光、印記按下微動 | 捲動視差、合作流程線繪、磁吸游標、頁面轉場、工具列滑入 |

**功能性循環例外**：載入指示（demo 的朱色 1px 圓環）是回饋，不是裝飾，
允許循環。裝飾性的無限循環（水紋背景、持續自轉的場景）一律禁止。

### 6.1 參數

| 項目 | 值 |
|---|---|
| 進場 easing | `expo.out` = `cubic-bezier(0.16, 1, 0.3, 1)` |
| 離場 easing | `power1.in` = `cubic-bezier(0.55, 0.085, 0.68, 0.53)` |
| 進場長度 | 400–700ms |
| 離場長度 | 200–300ms（**永遠比進場快**） |
| 位移量 | 8–24px（超過就變成「滑」而不是「浮」） |
| stagger | 0.02–0.06s |
| 微互動 | 150–300ms |
| Hero 標題進場（例外） | 0.8s、stagger 0.09、delay 0.25、`power3.out`；手機 0.7s / 0.06 / 0.15。僅限 Hero 標題，理由見 `DECISIONS.md` UX-028 |

### 6.2 元件動效規格

| 元件 | 效果 | 實作 |
|---|---|---|
| Hero 標題 | 逐字遮罩上升，由中向外擴散 | 自製分段（`splitIntoUnits`，非 SplitText）：漢字逐字、標點黏前字、拉丁逐單字；`stagger { each, from: 'center' }`；`power3.out`；≥768px 0.8s / 0.09 / delay 0.25 / scale 0.94，<768px 0.7s / 0.06 / 0.15 / scale 0.97（UX-028）；只動 `transform` / `opacity`；reduced-motion 直接顯示 |
| Hero 場景 | 滑鼠視差 + 緩慢自轉 | three.js，`lerp` 阻尼 0.05 |
| 展示專案網格 | 交錯淡入位移 16px | ScrollTrigger `batch`，`start: 'top 88%'` |
| 卡片 hover | 縮圖放大 1.04 + 朱色掃光 | CSS transform 200ms，掃光用 `::after` 漸層（峰值 20%） |
| 卡片 hover CTA | 轉為藍底白字 | `transition: 200ms` |
| 能力標籤 | 磁吸游標 | `gsap.quickTo`，拉曳強度 0.25–0.3 |
| 合作流程 | SVG 線條繪製 | ScrollTrigger `scrub: true` |
| 服務理念卡牌 | 堆疊翻卡（≥1024px）/ 橫向滑動（<1024px） | ScrollTrigger `pin` + `scrub` + `snap`；以離開方向的邊為鉸鏈；3D 60–75 度、無 Z 位移、縮到 0.85；邊框常駐、只有頂層卡的文字可讀（翻卡時 0.2s 交叉淡入）；每張卡翻轉佔前 0.5、後 0.5 為停留期；最後一張「滲」不翻走、停留到 pin 結束；手機每次滑到一張新卡（含第一張）掃過一次 20% 朱光，完全出卡後淡出；reduced-motion 不建立 tween，退回清單 |
| 頁面轉場 | 覆蓋層上滑 | `yPercent`，離場 250ms、進場 400ms |
| 作品頁大視覺 | 捲動視差 | `scrub: 0.6`，位移 ≤ 120px |

### 6.3 強制規則

- **每個視窗最多 2 個動畫元素**（UX 指引，severity: High）
- **每個動效必須宣告為滲或流**（`data-motion`）；「流」只在元素進視窗後啟動，仍佔 1 個名額
- **禁止裝飾性循環**；功能性載入指示是唯一例外
- **禁止 scroll-jacking**：只允許被動視差，不可攔截滾輪。
  **唯一例外**：首頁 01「服務理念」卡牌堆疊在 ≥1024px 使用 `pin` + `scrub`
  （見 `DECISIONS.md` `UX-027`）。手機與 reduced-motion 不釘住。
- `prefers-reduced-motion: reduce` → 全部動畫停用，three.js 不載入，
  改顯示靜態墨暈 PNG 與無動畫排版。降級要降到底：
  **滲**改為直接顯示（無透明度過場）、**流**改為靜止（無視差、無磁吸），不可只降一半
- `gsap.matchMedia()` 區分桌機 / 行動；行動端刪除磁吸游標與視差
- SplitText 動畫必須在 `onSplit()` 內建立，並在 unmount 時 `revert()`
- 動畫一律用 `transform` / `opacity`，禁止動 `top` `left` `width` `height`

---

## 七、元件

### 7.1 按鈕

**暗底上的主要按鈕**（藍底 + 白字）：

```css
.btn-primary {
  background: var(--indigo-800);   /* #1B3A6B */
  color: var(--ink-100);           /* #FAFAFA — 對比 10.79，AAA */
  padding: 14px 28px; border-radius: 0;
  font-family: var(--font-mono); font-size: 0.8125rem;
  letter-spacing: 0.08em; text-transform: uppercase;
  transition: background 200ms, color 200ms, transform 200ms;
}
.btn-primary:hover { background: var(--indigo-700); color: var(--ink-100); }
```

> 注意：`#1B3A6B` 底 + `#0A0A0A` 字的按鈕不可用（對比 1.76，讀不清）。
> 藍底一律配白字。

**淺底上的主要按鈕**（藍底 + 白字，同一組 token 也成立）：
`--indigo-800` 底 + `--ink-100` 字，在 `--paper` 上對比 10.79。

次要按鈕：透明底 + 1px 邊框。邊框色依底色切換：
- 暗底 → `--indigo-300` (#6E93C9)，對比 6.30（**不可**用 `--sumi-600`，
  它對墨底只有 1.31，不足以界定元件邊界）
- 淺底 → `--indigo-800` (#1B3A6B)，對比 10.79

文字色：暗底 `--ink-300`，淺底 `--sumi-text`。hover 時整體反轉為藍底白字。

**不使用底線以外的裝飾**，不用 icon 箭頭以外的插畫。

**focus ring**：

```css
:focus-visible {
  outline: 2px solid var(--indigo-300);   /* 暗底 */
  outline-offset: 2px;
}
[data-surface="light"] :focus-visible { outline-color: var(--indigo-800); }
```

對比 6.30（暗底）／10.79（淺底），皆 ≥ 3:1。

### 7.2 展示專案卡片（縮圖 + 說明框）

```
┌─────────────────────┐
│  16:10 縮圖           │  ← hover: 縮放 1.04 + 朱色掃光 + 可選 iframe 預覽
├─────────────────────┤  ← 1px 邊框分隔（無陰影）
│ 標題（Noto Serif）    │  ← 20px, 600
│ 一句話說明（2 行截斷） │  ← 16px, --ink-300
│ GSAP · three.js       │  ← mono 11px, --ink-500, uppercase
│ [體驗 →]              │  ← hover 轉藍底白字
└─────────────────────┘
```

- 縮圖比例 **16:10**（不是 16:9，給說明框留呼吸）
- 卡片無圓角、無陰影、1px 邊框
- 網格用**錯位排列**：偶數列整數欄、奇數列右移半欄（1 欄）→ 產生非對稱的
  日式雜誌感，同時避開無聊的三欄等寬

### 7.3 導覽列

- 固定於頂、`background: rgba(10,10,10,0.85)` + `backdrop-filter: blur(8px)`
  （唯一允許使用 blur 的地方，因為它是浮層不是卡片）
- 底部 1px `--sumi-600` 線，捲動後才出現
- 左：**AF 朱印** + 文字 logo（完整站名 `AURA FLOWING`，兩半都要出現，
  不可只寫 `AURA`；手機上 `FLOWING` 用 `--ink-300` 並略縮字級，但不隱藏）；
  中：Work / Blog / About / Contact；右：WhatsApp CTA（藍底白字）
- 手機：右側漢堡 → 全螢幕選單（黑底、白色大字、直排項目序號）
  - 選單必須 `createPortal` 到 `document.body`：header 有 `backdrop-filter`，
    而帶 filter 的元素會成為 `position: fixed` 後代的 containing block，
    留在 header 內的全螢幕面板會被壓進 64px 的導覽列高度。
  - 進場動效歸類「滲」（`data-motion="permeate"`）：面板 `opacity` 淡入，
    連結在 `overflow-hidden` 遮罩內 `yPercent: 100 → 0` 上浮，stagger `0.06`，
    `expo.out`，整體約 0.7s；離場 `power1.in` 0.25s（永遠比進場短）。
  - 面板底色為半透明墨 `bg-sumi-900/85`，**不加背景模糊**：頁面透出可辨即可，
    `backdrop-filter` 例外仍只限導覽列與 demo 工具列。
  - `prefers-reduced-motion: reduce` 時直接顯示，不位移。
  - 行為：Esc 關閉、背景捲動鎖定、點連結即關閉、關閉後 focus 回到漢堡鈕。

### 7.4 圖示

- 一律用 **Phosphor**（`@phosphor-icons/react`）或 **Heroicons**
- 線性風格、stroke 1.5px、統一 24px 基準
- **禁止 emoji 當圖示**
- WhatsApp 用 Phosphor 的 `WhatsappLogo`

---

## 八、無障礙檢查表

- [ ] 暗底正文對比 ≥ 4.5:1（已驗證：18.97 / 9.55 / 5.73）
- [ ] 淺底正文對比 ≥ 4.5:1（已驗證：17.72 / 6.45 / 6.90）
- [ ] 暗底的藍色文字對比 ≥ 4.5:1（已驗證：6.30 / 8.87）
- [ ] 淺底的藍色文字對比 ≥ 4.5:1（已驗證：10.79 / 4.90）
- [ ] 朱色僅出現在白名單七處，且面積 < 3%
- [ ] 深階藍未用於墨底、淺階藍未用於紙底（實測 1.76 / 2.81 不合格）
- [ ] 朱色未疊在藍底上（實測 3.18 不合格）
- [ ] 所有可點擊元素有可見 focus ring（`focus-visible: 2px solid var(--indigo-300)`）
- [ ] 次要按鈕邊框對比 ≥ 3:1（暗底用 `--indigo-300` = 6.30，非 `--sumi-600`）
- [ ] `prefers-reduced-motion` 已實作，three.js 在此模式下不載入
- [ ] 動畫元素不影響 SEO 內容（SplitText 預設 `aria: 'auto'`）
- [ ] 所有圖片有 `alt`
- [ ] 觸控目標 ≥ 44×44px
- [ ] 已在 375px / 768px / 1024px / 1440px 驗證
- [ ] 中文語系無孤行、無標點擠壓

---

## 九、已定案的選項（2026-12-05 確認）

原先的三個待確認項目已於 2026-12-05 由業主確認，決策理由記於
[`DECISIONS.md`](./DECISIONS.md)：

1. **印記內容** → **AF**（Aura Flowing 首字母），縱向堆疊、52/44px 朱文方印。
   見 [UX-005](./DECISIONS.md#ux-005)。
2. **朱色 vs 藍染** → **藍主朱輔**。藍染擔任主色（按鈕、連結、focus、選取），
   朱色限於白名單五處、面積 < 3%。見 [UX-003](./DECISIONS.md#ux-003)、
   [UX-004](./DECISIONS.md#ux-004)。
3. **部落格底色** → **列表頁 `--paper` / 文章頁 `--washi`**。
   見 [UX-006](./DECISIONS.md#ux-006)。

### 仍待實作階段決定

- 印記內縮刻邊的具體實作方式（偽元素 vs `outline`），需在 44px 下目視驗證
- `--indigo-700` 在深藍底上的次要文字對比為 5.43（AA），若要更亮可改用 `--ink-300`
- 首頁第 06 區的 CTA 區塊背景：白底（維持原案）或 `--indigo-900` 深藍底

### 404 / error / loading 頁的用色

這三種狀態沿用既有 token，**不新增任何色票**：

| 元素 | Token | 對比 |
|---|---|---|
| 頁面背景 | `--sumi-900` | — |
| 主文字（標題） | `--ink-100` | 18.97（AAA） |
| 次要文字（說明） | `--ink-300` | 9.55（AAA） |
| 狀態碼數字 | `--ink-500` | 5.73（AA） |
| 連結與 focus ring | `--indigo-300` | 6.30（AA） |
| 分隔線 | `--sumi-600` | 髮絲線，裝飾性用途 |

- 狀態碼**不用朱色**（朱色白名單只有五處，不含錯誤頁）
- loading 骨架用 `--sumi-800`（對比 1.19），屬裝飾性元素，
  WCAG 1.4.11 不適用
- 錯誤頁**不顯示技術細節**，錯誤資訊只寫進伺服器 log

完整規格見 [`pages/not-found.md`](./pages/not-found.md)。
