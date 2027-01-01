# EL RIU 河岸咖啡 — UIUX 規格

> 本檔由 `ui-ux-pro-max` 方案 U1（Nature Distilled）產出，存放於
> `specs/002-demo-repertoire/coffee-roastery/uiux-spec.md`。
> **本檔是 coffee-roastery demo 的設計系統單一真實來源。**
> 本站的 `design-system/MASTER.md` 不適用於本 demo。

## 品牌識別

- **名稱**：EL RIU・河岸午報（虛構咖啡店，僅供效果展示）
- **定位**：巴塞隆納河岸步道上的一張木桌、一杯咖啡與一份被翻開的午後報紙
- **風格**：Nature Distilled（自然蒸餾）× Indie/Craft 手作字體 × Bakery/Cafe 暖色票
- **敘事**：15:30 落座到 17:00 見底，六頁報紙隨捲動從左下角一頁頁翻走；
  固定舞台上的 3D 咖啡杯不規律手搖、液體 slosh、拉花流動，見證時間過去
- **咖啡師**：Marta Soler（虛構），她的「放杯上桌」與「路過碰杯耳」是 3D 事件的敘事動機

## 色票

| Token | Hex | 用途 | WCAG 對比 |
|---|---|---|---|
| `--wood-900` | `#3B2618` | 深胡桃，主文字／木框 | 對 `#F5F0E1` = 12.49:1 |
| `--cream-100` | `#F5F0E1` | soft cream，主背景／陶瓷杯身 | 主底色 |
| `--news-back` | `#E8DEC6` | 報紙背面純色 | 與正面 `#F5F0E1` 有色差 |
| `--sand-300` | `#D4C4A8` | sand beige，木桌／菜單卡 | `#78350F` 壓其上 5.30:1 |
| `--terracotta` | `#C67B5C` | 陶土，1px 輕點綴（<5%） | 僅裝飾線／標記 |
| `--clay` | `#B5651D` | 暖黏土，同心圓按鈕與 hover 標記（<5%，opacity 0.55 對奶油底 ≥3:1） | 非小字 |
| `--coffee-700` | `#78350F` | 咖啡棕，正文次層／Crema 深焙 | 對 `#F5F0E1` ≥ 7:1 |
| `--coffee-800` | `#92400E` | 深焙棕，反白卡片底 | `#FFFFFF` 壓其上 7.09:1 |
| `--olive` | `#6B7B3C` | 法桐葉影裝飾（不用於小字） | 對奶油白 4.08:1 未達 AA |
| `--wood-line` | `rgba(59,38,24,0.35)` | 報紙 1px 分欄線／木紋細線 | 非文字 |

**取捨**：`ui-ux-pro-max` 的 style 欄位建議圓角與 soft shadow 及 App safe-area 清單，
本 demo 採**銳利 1px 木框、零圓角、無 box-shadow**（與本站與 `architecture-studio`
一致），只採其色票、字體、parallax／ease-out 與 a11y／reduced-motion 規範。
`--olive` 僅作背景葉影，不承載文字；所有承載文字的組合 ≥ 4.5:1。

## 字體

- **Display**：Amatic SC（報刊刊頭 `EL RIU`、段落大字）
- **Body**：Cabin（英文／加泰隆尼亞語正文）
- **Mono**：JetBrains Mono（15:30 → 17:00 時間刻度、配方編號）
- **中文**：Noto Sans TC / Noto Serif TC
- **日文**：Noto Sans JP

## 版面模式

- 桌機 ≥1024px：左 58% 報紙欄（`position: fixed` 視窗內固定）、右 42% 固定 3D 舞台
  （`position: fixed; top: 0; height: 100svh`），木紋由左貫穿到右，杯在右側桌面上
- 768–1023px：文字 60%／杯 40%，杯略縮
- <768px：上部 58svh 報紙頁、底部 42svh 固定 3D 杯舞台，翻頁不遮杯
- 報紙正面：刊頭 `EL RIU・河岸午報`、時間 `15:30…17:00`、1px 分欄線、該段標題與內容
  （S2 菜單卡、S4 配方卡排在版面上）；背面：純 `#E8DEC6`＋極淡透墨痕
- 左側時間刻度軸：1px 木色細線＋mono 時間字（概念近似 `DaylightSpine`，木色、不 loop）
- 固定浮層：右上角語系切換 `?lang=en|zh-TW|ja`、右下角返回本站按鈕

## z 層級與 S3 杯口特寫

- 明確 z 階梯：`.river-backdrop` 0 < `.cup-stage` 3 < 下一頁報紙 4 < 正在掀開的當前頁 5
  < `.time-spine`／`.lang-switch`／`.back-link` 7
- 每頁在自己的 `u ∈ [0,1]` 內，由左下角掀起的三角形弧面即時挖空；挖空區內，下一頁報紙
  （z=4）由內往外逐步攤開，未被下一頁覆蓋處直接看到正在動的咖啡杯、河岸、落葉與熱氣；
  `u=1` 時下一頁完全展開接手，往上捲依同一 `u` 嚴格可逆
- **S3 杯口微距特寫（唯一短暫例外）**：`closeup = smoothstep(0.30, 0.36, p) -
  smoothstep(0.50, 0.56, p)`；S3 由 `cameraPose` 推近杯口微距（不對 3D canvas 做
  CSS `scale`，以控制 GPU 填充率與避免崩潰），`.cup-stage` 僅短暫提至 z=6 並讓
  報紙淡出，時間軸／語系浮層維持 z=7；`.river-backdrop` 同步小幅 scale／失焦與
  欄杆淡出。退出 S3 立刻還原「報紙在上」的常態層級；手機由底部 42svh
  短暫擴展至全螢幕，退出後恢復上下分層

## 報紙翻頁與動效規範

- 六個 `100svh` `[data-story-anchor]` 留在 `600svh` 的 `.story-spacer` 提供垂直捲動；
  `.newspaper-stack` 改為 `position: fixed`，`u = clamp((p - i/6) * 6, 0, 1)` 與六個錨點
  等權重進度一致；捲動直接 scrub，往上捲可翻回，可逆
- 左下角連續弧面剝頁取代剛性 `rotateY`：由 `pageFlipTransform(u)` 輸出折線角度
  $\theta(u)$、掀角半徑、弧面彎曲高度、揭露遮罩與 opacity；每頁三層（正面、捲起弧面、
  背面 `#E8DEC6`），只動 `transform`／`opacity`／`clip-path`，不新增套件；
  $u \le 0.06$ 平整並保留 S2 菜單／S4 配方卡互動
- 進場 easing：`power2.out`；進場 400–700ms（文字 600ms／手機 500ms）；
  離場 200–300ms（250ms，必較短）
- 每視窗動畫元素 ≤ 2：翻頁與 3D／背景場景層視為同一場景層；**背景動畫不受翻頁狀態影響**，
  杯搖／slosh／拉花／蒸氣／河面波光／枝葉碎光／法桐葉影一律由 `p` 與 `t` 連續計算，
  不因掀頁暫停、淡出或改速，在前頁挖空區內即時可見；
  S2／S4 hover／tap 木面光澤 200ms `ease-out` 僅頁平整時啟用
- 只動 `transform`／`opacity`／`clip-path`；無 scroll-jacking；不使用「滲／流」`data-motion` 分類
- 禁止裝飾性無限 loop：手搖為收斂物理，邀請脈衝為有限 2 次（見下）

## 可點擊提示與手機互動

- 桌機／手機共用 `.cup-stage` 內固定在杯耳／杯身的 ≥44×44px 透明熱區（z=3，
  不隨 3D 杯晃動），1px `--clay` 同心細圓（`opacity: 0.55`）＋三語「點／拖曳看看」
- **有限次數邀請（方案 A）**：S3 頁首次攤平時播 **2 次 600ms** 向外擴散
  （`scale 0.85→1.35`、`opacity 0.6→0`、間隔 200ms、`ease-out`），播完停、
  點過一次永遠不再播；不做「不斷浮動」的無限 loop
- 手機：Pointer Events 判別水平拖曳（`dragTilt` clamp ±2.5°，放開阻尼回正）與
  輕點（$P_2$），`touch-action: pan-y` 保留垂直捲動翻頁；S2／S4 原料列 tap ≥44px
  連動蒸氣 200ms

## 3D 舞台與物理耦合

- 固定背景舞台主角：桌面右 40–45%／手機底部 38–42svh，六段全程在場
- 杯身：$f = 0.37, 0.61, 1.13$ Hz 非整數比不規律手搖＋$P_1$（S3 落桌）／
  $P_2$（碰杯耳）／$P_3$（S5 河風）阻尼脈衝，clamp ±2.5°
- 液體：$\ddot{s}+2\zeta\omega_0\dot{s}+\omega_0^2 s=-k\ddot{\theta}_{cup}$，
  $\omega_0\approx2\pi\cdot1.1$ Hz、$\zeta\approx0.18$，液面 0.92→0.30
- 拉花：SDF 鬱金香由 `latteWarp(uv, s, p, t)` 做非剛性 UV 剪切＋$\beta(p)$ 擴散，
  蒸氣 3 條 ribbon 收在同一 canvas；手機 pixelRatio ≤1.5、關 antialias、shadow 512

## i18n

- URL query: `?lang=en|zh-TW|ja`，非法值 fallback `en`
- 預設：en
- 文案：`src/i18n/locales/{en,zh-TW,ja}.json`（由 `src/i18n/index.ts` 載入）；
  S1–S6 全部文案、Huila/Guji 豆單、Marta Soler、`Esquerra del Riu` 配方三列、
  虛構咖啡店宣告、熱區提示「點／拖曳看看」與返回按鈕皆三語完整翻譯，
  `App.tsx` 無硬編碼 UI 字串
- 切換語言同步更新 `document.documentElement.lang` 與 `document.title`

## 返回本站

- 右下角固定浮動按鈕
- 文案：`← Back to AURA FLOWING` / `← 返回 AURA FLOWING` / `← AURA FLOWING に戻る`
- 行為：`window.open('https://aura-flowing.com', '_blank')`

## 不使用（與本站區隔）

- 朱印（AF）
- 直排標籤
- 墨暈（ink wash）
- 藍染（indigo）
- 滲/流 動詞分類
- 和紙紋理

## 反模式（Anti-patterns）

- 單一純 `sin(t)` 手搖（像電風扇，非手拿）
- 無限浮動的提示圓（裝飾性 loop、吃掉動效預算、與 3D 杯耳錯位）
- 全頁 `scrollY / maxScroll` 進度（手機長文稀釋 S3）
- 額外 ScrollTrigger pin 與報紙 sticky 堆疊搶控制權
- 以 `flatSection === null` 切換河光／葉影 opacity 或暫停背景動畫（背景須持續獨立於翻頁）
- 剛性整頁 `rotateY` 硬板翻轉；未即時挖空掀角、只等整頁翻走才露出下一層
- 真實地址／電話／Google 地圖／訂位 CTA／企業三分欄（打斷下午節奏）

## 本站汙染檢查

- [ ] 無本站 CSS token 引用
- [ ] 無本站元件引用
- [ ] 無本站字體堆疊
- [ ] 無本站 Tailwind theme 引用
- [ ] `node scripts/check-demo-isolation.mjs` 通過
