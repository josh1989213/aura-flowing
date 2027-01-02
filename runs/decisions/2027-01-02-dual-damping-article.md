# Decision：雙遲滯捲動進度寫作計畫與可玩舞台

## 背景

咖啡店河岸 demo（`coffee-brand`）最值得被寫、卻尚未被既有文章涵蓋的核心，是「一條可逆的捲動進度 `p`，以不同阻尼係數同時驅動三個圖層與天色」。既有兩篇（`coffee-cup-threejs`、`joystick-cup-slosh`）已完整記錄杯身剖面、液面諧振子、拉花 SDF、蒸氣避字與搖桿手感；若再寫杯子本身會與既有主查詢重疊。另一方面，`decideLogs/09-seo.md` 的一頁一查詢規則要求新文章各自認領不重複的英中主查詢。

## 選項與決定

- **選題**：選項 A 再寫杯子／蒸氣細節；選項 B 寫「雙遲滯捲動進度」並拆成開發歷程部落格＋成果展示靈感庫。**決定**：選項 B（技術可重用到其他專案，且與既有文章互補）。
- **產出型態**：選項 A 只寫單篇雙語部落格；選項 B 加一則含可玩 inline demo 的雙語靈感庫條目。**決定**：選項 B（使用者確認），舞台以 2D Canvas 濃縮快慢兩條阻尼曲線與兩層視差方塊。
- **封面**：選項 A 重用既有 `line` 母題；選項 B 新增 `dual-damping` 母題。**決定**：選項 B（使用者確認），在 `make-cover.mjs` 畫步階輸入與錯位的快慢響應曲線＋刻度，.token 只讀 `tokens.css`、朱印保留。
- **算式落點**：選項 A 直接把 demo 算寫進元件；選項 B 抽 `apps/web/lib/motion/dual-damping-progress.ts` 純函式並補 Vitest。**決定**：選項 B，讓 `0.07` / `0.035` / `0.004` / `0.0004` 四個常數各有可測邊界與負向探針。
- **關鍵詞**：在 `decideLogs/09-seo.md` 新增四列（兩篇 × 英中），不與 `/blog/coffee-cup-threejs`、`/inspiration/joystick-cup-slosh` 撞查詢。

## 影響

- 新增 `specs/024-dual-damping-article/{plan,tasks}.md`、兩篇雙語內容、六張封面 WebP、純函式與測試、inline demo 元件。
- 修改 `make-cover.mjs`、`lib/inspiration.ts`、`components/inspiration/registry.ts`、`collections/Inspirations.ts`、`design-system/pages/inspiration.md`、`decideLogs/09-seo.md`。
- `content/tags.md` 沿用既有標籤，不新增 chip。
- 不含 commit／push／正式站 seed／deploy（052 授權閘門）。
