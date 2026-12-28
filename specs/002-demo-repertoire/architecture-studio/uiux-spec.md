# 佐藤清十郎建築設計事務所 — UIUX 規格

## 品牌識別

- **名稱**：佐藤清十郎建築設計事務所（さとうせいじゅうろうけんちくせっけいじむしょ）
- **定位**：為效果展示而設的**虛擬建築事務所**，首段明確標註虛構與展示用途
- **風格**：Concrete Brutalism（混凝土粗野主義）× 背景塔樓、天空與日照光影
- **敘事**：以背景大樓、天空與真實投影展現結構美學、日夜時間敘事與冷暖色調的交會；捲動推進一套可操作的日照時間系統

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
  Works / Process / Credentials / Contact / 語系切換按鈕與品牌抬頭全數三語完整翻譯，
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
- **分段進度**：不再用 `scrollY / (scrollHeight - innerHeight)` 直接映射，改由五個主要
  `<section>` 的 `data-daylight-anchor` 錨點等權重分配（每段 0.2，
  `sectionProgress` 純函式）；`TowerScene` 與 `DaylightSpine` 共用 `createProgressSource()`。
  手機 Works 單欄拉長不再把後段擠進 `p ≈ 0.9–1.0` 的飽和尾巴
- **有限角度旋轉 × 影子位移**（同一 `p` 驅動，兩個不同物理量）：
  - 大樓本體 `θ_T(p) = 12°·p`（有限、單向）；鏡頭有限繞行 `-12° → +12°`，
    手機取消 `0.4×` 折減改 `0.8×`
  - 太陽向量 `S(p) = r(p)(cos e sin a, sin e, cos e cos a)`，
    `a(p) = -75° + 150°p`、`e(p) = 18° + 42° sin(πp)`、`r(p) = 30 + 10p`；
    `sway` 只微調光色／強度，**不改方位**
  - 地面影子 `G(p) = B - (H / S_y)(S_x, S_z)`、`a_shadow(p) = a(p) + 180°`
    （`H = 9.86`）；影子的方向與位移由太陽決定，形狀由旋轉後的塔體經 shadow map 投射
  - `a_shadow(p) - θ_T(p)` 從 `105° → 243°` 單調不反轉
  - 仰角下限 `18°`、`intensity ≥ 0.70`、`warmth ≤ 0.40`、`skyAt(1).dusk ≤ 0.55`，
    搭配低強度 hemi／fill 補光與中性暮灰端點，日落大樓暗面仍可辨識
- 陰影：真 shadow map，正交範圍覆蓋 `G(p)` 掃動（`±36`）；
  條件重烘（太陽角度或 `θ_T` 任一變化 > 0.5°）
- 天空漸層：dawn / noon / dusk 三停點混合（`--sky-dusk-zenith: #202228`、
  `--sky-dusk-horizon: #55504e`），尾段落在低飽和暮灰而非整片橘；
  決策見 `runs/decisions/2026-12-28-architecture-daylight-progress.md` 與
  `runs/decisions/2026-12-28-architecture-dusk-visibility.md`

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
    捲動時鏡頭 horizontal parallax 為桌機的 0.8 倍（不再停滯），維持底部置中與文字可讀性
- 響應式版面：section padding 桌機 `4rem` / 平板（<=1023px）`2rem` /
  手機（<=640px）`1.25rem 1rem`；手機卡片單欄、`AxonometricView` 偏移歸零
- 文字區塊加 scrim（`--scrim-strong` → `--scrim-soft` → `transparent` 水平漸層，
  `.section-scrim-horizontal`）確保對比 ≥ 4.5:1 且右側大樓不被全幅灰簾吞沒
- 卡片底色改半透明，讓大樓透出
- 天空權重 `--sky-dawn / --sky-noon / --sky-dusk` 由 `TowerScene` 回報至 `.tower-backdrop`，
  三層漸層疊合讓日出／正午／日落肉眼可見（`TowerBackdrop.tsx` + `tokens.css`）

## 設計師資質（互動曝光計）與全頁宏觀日照縱軸

取代原有「材料庫」段落，一位首席設計師（佐藤清十郎，正午）與兩位專家設計師
（場域與構造＝日出、光環境與細部＝日落），三人各有 WebP 肖像
（`src/assets/portraits/`，480×600、各 ≤80 KB，由桌面原圖以 sharp 品質階梯壓縮）。

- **聚光與時間軸解耦**：卡片照明完全由互動決定，不讀捲動進度，亦不 drive
  背景大樓的太陽。預設首席（正午）全彩、其餘灰階；姓名、職稱、時段與照片
  恆可見（`.credentials-meta` 固定 `opacity: 1`，對比 ≥ 4.5:1）。
- **曝光計（A）**：游標／手指在卡片上移動時，`exposureAt(pointerX, pointerY)`
  以 rAF 節流計算 0..1 曝光度，連續控制灰階、暖光與 azimuth；角落 mono 讀數
  即時顯示 `EXPOSURE xxx% / AZIMUTH ±xx°`，1px 標註線只以 `transform` 對齊。
- **釘選比較（C）**：點擊／`Enter`／`Space` 釘選或解除（`aria-pressed`、左側
  `--marker-orange` 標記條與 `PINNED` 標註）；釘選者維持全彩，指向另一張時並亮
  以便比較三人職能；`Escape` 解除釘選，方向鍵微調曝光。
- **縮放**：被指到的卡片 `scale(1.03) translateY(-4px)`，其餘 `scale(0.97)`；
  只動 `transform`／`opacity`，無圓角、無陰影。
- **手機（<768px）**：單欄晨→午→昏；無 hover，改以點選釘選與拖曳照片曝光，
  不自動捲動、不攔截捲動。
- **全頁宏觀日照縱軸（DaylightSpine）**：固定左緣 1px 垂直軌道，與 `TowerScene`
  共用全頁 `p = scrollY / (scrollHeight - innerHeight)`；`--marker-orange` 游標以
  `transform: translateY(...)` 標示 06:00 → 12:00 → 17:30，刻度按鈕只做段落跳轉，
  不控制卡片聚光。手機（<=640px）軌道貼左緣並隱藏文字刻度。
- `prefers-reduced-motion: reduce`：卡片三人全攤平（全彩、不縮放、無曝光讀數跳動）、
  縱軸游標無 transition、不載入 three.js（既有 `TowerStatic` 降級）。

## 精選作品（港灣式作品抽屜／焦點放大，方案 B）

6 件完工建築以像素風呈現，每張 512×384 WebP（單檔 1.8–3.8 KB），
  由可重現腳本 `scripts/generate-works-art.mjs` 以 128×96 邏輯像素矩陣輸出
crisp-edged SVG 再經 sharp 無損轉檔（每張 12–15 色、294–412 B），共用混凝土／
標記橙／天光色票；`image-rendering: pixelated` 避免縮放模糊。

| 代號 | 像素風格 | 地點（zh-TW） | 建案名稱（zh-TW） |
|---|---|---|---|
| `monolith` | 清水混凝土懸挑巨塊 | 美貓國 貓力市 | 雅筑典範 |
| `terraced` | 梯田式綠化中庭 | 盟犬國 狗勾洲 | 搖尾台階 |
| `brutal-tower` | 垂直格柵高塔 | 長耳聯邦 兔原市 | 月蝕塔樓 |
| `timber-pavilion` | 木構格柵亭 | 棕熊王國 蜜栗鎮 | 拾光木亭 |
| `cantilever` | 懸臂跨谷住宅 | 飛羽群島 鷹崖島 | 懸臂觀月居 |
| `courtyard` | 圍合式光庭美術館 | 果凍共和國 碰碰港 | 迴廊光庭 |

- 三語資料放 `src/i18n/locales/{en,zh-TW,ja}.json` 的 `worksContent.projects`，
  每筆含 `location` / `name` / `concept` / `imageAlt`；卡片底部兩行恆可見，
  對比 ≥ 4.5:1；`WorksSection` 以 `WORK_ASSETS` 對應三語文字與 ESM 圖片。
- **方案 B 互動**：3×2 網格（桌機）／2×3（平板）／1×6（手機）；點選或
  `Enter`/`Space` 聚焦任一卡（`aria-expanded` / `aria-pressed`），該卡
  `scale(1.04) translateY(-6px)`，其餘 5 張 `opacity: 0.35`，同視窗動畫元素 ≤ 2。
- **詳細面板**：聚焦時在主舞台下方顯示 `indexLabel`、`concept`、上一件／下一件／
  關閉按鈕與 1px `--marker-orange` 標記線；左右方向鍵切換 6 案，`Escape` 或再點一次
  關閉並把 focus 還給原卡片；不攔截捲動。
- **動效**：只動 `transform`／`opacity`，進場 500ms
  `cubic-bezier(0.16, 1, 0.3, 1)`、離場 200ms（離場比進場短）。
- **降級**：`prefers-reduced-motion: reduce` 時 6 圖全攤平、不縮放不淡出、
  無 transition，點選只靜態展開詳細文字；手機 ≤640px 單欄、軸測偏移與展開偏移歸零。
