# Decision：巴塞隆納河岸咖啡店 Demo 敘事、報紙翻頁與 3D 咖啡杯

## 背景

`coffee-roastery` 是 `specs/002-demo-repertoire` 預留的五個產業 demo 之一，
`content/projects/coffee-brand.md` 目前 `demoSlug` 清空、走 Coming Soon
（`runs/decisions/2026-12-25-demo-coming-soon.md`）。建築事務所 demo 已落幕，
其本機 dev port 5175 可移交給咖啡店使用。

使用者指定美術為木質調、要能「跑出咖啡香味的感覺」，敘事是「巴塞隆納河岸的
優閒下午，在咖啡店店外座位喝咖啡的愜意感受」，並要求以 Three.js 做一杯
不規律手搖、液體與拉花流動的咖啡，且能以「翻報紙」的方式隨捲動換段。

## 選項與決定

### 敘事結構
- 選項 A：《河岸椅上的一杯》——第一人稱坐在河岸店外，以一杯咖啡從上桌到見底
  量出一個下午，線性 6 段（落座／香氣來源／杯落桌／巴塞隆納左岸特調／河風慢飲／見底留白）
- 選項 B：《從巷口到河岸》——漫步抵達的空間運鏡，多場景成本最高
- 選項 C：《午後時光切片》——三種取景並置的詩性蒙太奇，較抽象
- **決定：選項 A**，最貼「坐著愜意」、3D 投入集中，且左岸特調可獨立成段
  （`Esquerra del Riu`：Huila 濃縮＋橙皮糖漿＋迷迭香蜂蜜＋海鹽奶泡＋烘烤杏仁碎）。

### 咖啡杯角色與位置
- 選項 1：固定背景舞台的主角——桌機右側 40–45% sticky 舞台、手機底部 38–42svh，
  全程在場，隨段落液面下降、拉花擴散、蒸氣淡去
- 選項 2：Hero 特寫 → 退場為桌角配角
- 選項 3：跟隨視線的移動攜行物（會把「坐著」變成「走動」）
- **決定：選項 1**，杯子作為時間的實體錨點，與報紙翻頁分層完全隔離。

### UI/UX（/ui-ux-pro-max）
以 `py "C:\Users\user\.cursor\skills\ui-ux-pro-max\scripts\search.py"` 查得
（不加 `--persist`，避免覆寫本站 `design-system/MASTER.md`）：
- 方案 U1：Nature Distilled ＋ Indie/Craft ＋ Bakery/Cafe 色票
- 方案 U2：Editorial Classic／E-Ink Paper 全襯線刊物
- 方案 U3：Bakery/Cafe 高對比色塊（Conversion 導向）
- **決定：U1**，胡桃木／奶油白／沙米／陶土與 Amatic SC + Cabin 最貼木質手作感；
  取捨為收斂成 1px 木框、零圓角、無 box-shadow，不採 App UI 的圓角／soft shadow。
  色票均先算 WCAG：`#3B2618` 壓 `#F5F0E1` = 12.49:1、`#78350F` 壓 `#D4C4A8` = 5.30:1、
  `#FFFFFF` 壓 `#92400E` = 7.09:1；`--olive` 僅作葉影裝飾不用於小字。

### 翻報紙（捲動 ＝ 翻頁）
- 選項 N1：獨立前景轉場層，跨界時觸發一次
- 選項 N2：真實段落快照翻頁（需 html2canvas，耦合最高）
- 選項 N3：純 CSS clip-path 斜向擦除（少了紙背面）
- 選項 N4／**決定**：**每段就是報紙的一頁、捲動直接 scrub 翻頁**。
  六頁 `position: sticky` 疊在左側故事欄，`u = clamp((p - i/6) * 6, 0, 1)`，
  `transform-origin: 0 100%` 左下先掀小角（`rotateY 0→-22deg`）再整頁翻走
  （`-22→-115deg`＋末段淡出），雙面 backface-visibility 顯示背面 `#E8DEC6`；
  往上捲可翻回，可逆、無 trigger。移除原 S3 額外 pin，由 sticky 堆疊提供停留感。

### 3D 物理耦合鏈
杯身不規律手搖（0.37 / 0.61 / 1.13 Hz 非整數比＋$P_1$ 落桌／$P_2$ 碰杯耳／$P_3$ 河風
阻尼脈衝，clamp ±2.5°）→ 阻尼諧振子液體 slosh（$\omega_0\approx2\pi\cdot1.1$ Hz、
$\zeta\approx0.18$）→ 同一 slosh 場驅動拉花 UV 剪切＋低頻渦流，液體／拉花／蒸氣
共用同一個 `p` 與 canvas，不各自獨立取值。

### 點擊提示與手機互動
- 拒絕「透明同心圓不斷浮動」：裝飾性無限 loop 違反 `design-system/MASTER.md:44`
  與 UX guideline、常駐佔用「每視窗 ≤2 動畫元素」預算，且 DOM 圓會與 3D 杯耳
  ±2.5° 晃動錯位。
- **決定：方案 A（有限次數邀請）**——桌機／手機共用固定在 `.cup-stage` 的
  ≥44×44px 透明熱區與 1px `--clay` 靜止同心細圓，S3 頁首次攤平播 2×600ms
  向外擴散（間隔 200ms），播完停、點過一次永不復播。
- 手機以 Pointer Events 判別水平拖曳（`dragTilt` ±2.5°，放開阻尼回正）與
  輕點（$P_2$），`touch-action: pan-y` 保留垂直捲動翻頁，無 scroll-jacking。

### 埠號
- **決定：5175 由已落幕的 `architecture-studio/vite.config.ts` 移交給
  `coffee-roastery/vite.config.ts`**（`base: './'`、`strictPort: true`）。
  不改 `decideLogs/06-local-dev-environment.md` 的 `<!-- ports:source -->` yaml
  區塊：該區塊是主站前後端 5174／8789 的唯一機讀來源，`scripts/check-dev-ports.mjs`
  的 `CONSUMERS` 只記載這兩個埠號，改動會讓 `pnpm check:ports` 失敗。

### 品牌設定
**虛構咖啡店**（比照 `architecture-studio` 首段 fictional studio 宣告）：位置寫
「巴塞隆納河岸步道、店外座位、兩張木桌與法桐樹影」不設門牌；豆單哥倫比亞 Huila
與衣索比亞 Guji；咖啡師 `Marta Soler`。不寫真實地址／電話／訂位 CTA，不另開
「關於我們／團隊／聯絡」企業三分欄。

## 影響

- 新增 `apps/demos/coffee-roastery/`（獨立 Vite + React 18 + GSAP + three.js），
  由 `scripts/build-demos.mjs` 與 `apps/web/package.json` 的 `prebuild:worker` 自動打包。
- 新增 `specs/002-demo-repertoire/coffee-roastery/uiux-spec.md` 與
  `specs/021-coffee-riverside-demo/plan.md` + `tasks.md`，勾掉 T-024。
- `content/projects/coffee-brand.md` 回填 `demoSlug: coffee-roastery`，
  需停 dev servers → `pnpm --filter web seed` → 重啟，使 D1 `demo_slug` 生效。
- 錄製 3 秒 16:10 hover 影片至 `content/media/` 並補 `cardVideo`（`.cursor/rules/051`）。
- 不進行任何 deploy；由使用者確認後授權 commit／push → Workers Builds 自動部署
  （`.cursor/rules/052`）。
