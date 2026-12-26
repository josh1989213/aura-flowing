# 佐藤清十郎建築設計事務所 — UIUX 規格

## 品牌識別

- **名稱**：佐藤清十郎建築設計事務所（さとうせいじゅうろうけんちくせっけいじむしょ）
- **風格**：Concrete Brutalism（混凝土粗野主義）
- **敘事**：結構即美，展現施工圖、材料質感、空間重量

## 色票

| Token | Hex | 用途 |
|---|---|---|
| `--concrete-900` | `#2C2C2C` | 主背景（混凝土灰） |
| `--concrete-800` | `#3A3A3A` | 卡片、抬升面 |
| `--concrete-100` | `#FFFFFF` | 主文字（純白） |
| `--marker-orange` | `#FF6B35` | 施工標記橙（<5%） |
| `--grid-line` | `rgba(58,58,58,0.3)` | 格線 |

## 字體

- **Display/Body**：Helvetica Neue / Inter
- **Mono**：JetBrains Mono
- **中文**：Noto Sans TC
- **日文**：Noto Sans JP

## 三種結構美學呈現

### 1. Grid Exposure（格線外顯）
- 12 欄格線永遠可見
- 區塊之間用 2px 粗線分隔
- Hover 時格線亮起
- 滑鼠帶動的格線位移（`--grid-offset-x/y`）由 `.grid-exposure { overflow: clip; }`
  與 `html, body { overflow-x: clip; }` 裁切，效果保留但不撐大 `scrollWidth`；
  決策見 `runs/decisions/2026-12-26-grid-clip-and-full-i18n.md`

### 2. Material Stack（材料堆疊）
- 混凝土 noise texture 背景
- 1px 底邊線，hover 變粗

### 3. Axonometric View（軸測視圖）
- 區塊偏移排列
- 1px 斜線連接
- Hover 時斜線延伸

## i18n

- URL query: `?lang=en|zh-TW|ja`，非法值 fallback `en`
- 預設：en
- 文案：`src/i18n/locales/{en,zh-TW,ja}.json`（由 `src/i18n/index.ts` 載入）；
  Works / Process / Materials / Contact / 語系切換按鈕與品牌抬頭全數三語完整翻譯，
  `App.tsx` 無硬編碼 UI 字串
- 切換語言同步更新 `document.documentElement.lang` 與 `document.title`；
  語系切換提供 `aria-label` 與 `aria-current`
- 語系來源仅限 demo 本身；主站 `DemoShell` 不自動帶 `?lang=`，
  由 demo 右上角切換（決策見 `runs/decisions/2026-12-26-grid-clip-and-full-i18n.md`）

## 返回本站

- 右下角固定浮動按鈕
- 文案：`← Back to AURA FLOWING` / `← 返回 AURA FLOWING` / `← AURA FLOWING に戻る`
- 行為：`window.open('https://aura-flowing.com', '_blank')`

## 背景大樓場景（Architecture Tower Backdrop）

### 視覺方向

- 塔狀量體：層層挑出的樓板 + 垂直格柵 + 退縮核心
- 色調：深色鋼材 `#2A3340` + 酸性黑 `#0F1218`（混凝土底上不使用混凝土）
- 太陽隨滾動橫越畫面：日出（左低空）→ 正午（正上方）→ 日落（右低空）
- 陰影：真 shadow map，條件重烘（角度變化 > 0.5°）
- 天空漸層：dawn / noon / dusk 三停點混合

### 降級

- `prefers-reduced-motion: reduce` → `TowerStatic`（CSS 天空 + SVG 剪影），不載入 three.js
- 行動版（<768px，非 reduced-motion）亦渲染 `TowerScene`，
  `setPixelRatio(Math.min(devicePixelRatio, 1.5))`、關閉 antialias；
  決策見 `runs/decisions/2026-12-26-mobile-tower-3d.md`

### 構圖

- 桌機（>=768px）：右側天際線，佔畫面右側約 35–45%
- 行動版（<768px）：大樓從頁面底部升起的置中天際線，不再貼右緣被截斷
  - `TowerStatic`：`left: 50%; translateX(-50%)`，
    `width: min(78vw, 420px); height: 50vh`，`preserveAspectRatio="xMidYMax"`
  - `TowerScene`：`tower.position.x = 0`、`camera.fov = 56`、`camera.position = (-0.6, 4.31, 10.5)`，
    捲動時鏡頭 horizontal parallax 縮為桌機的 0.4 倍，維持底部置中與文字可讀性
- 響應式版面：section padding 桌機 `4rem` / 平板（<=1023px）`2rem` /
  手機（<=640px）`1.25rem 1rem`；手機卡片單欄、`AxonometricView` 偏移歸零
- 文字區塊加 scrim（`--scrim-strong` → `--scrim-soft`）確保對比 ≥ 4.5:1
- 卡片底色改半透明，讓大樓透出