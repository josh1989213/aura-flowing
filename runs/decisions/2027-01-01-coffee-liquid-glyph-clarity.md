# Decision：咖啡杯 Demo 第十九輪（壓到咖啡液面的字清晰化）

## 背景

使用者回報：咖啡液體表面與文字重疊的部分因顏色相近、字體不夠粗等因素看起來不清晰（16:20 置中段截圖）。查證三個成因：

- **液面三底色，單一字色無法兼顧**：latte shader（`CoffeeCupScene.tsx`）液面同時存在 espresso 深褐 `vec3(0.42,0.21,0.09)` 系、中棕 crema `vec3(0.72,0.44,0.19)` 系與近米白奶泡／拉花橋影 `vec3(0.96,0.94,0.88)`。第十八輪壓杯字色 `--on-cup: #160B03` 在白瓷上對比最高，但在深褐／中棕液面上明度差不足，呈褐字壓褐面。
- **群組透明度乘算**：特寫時 `--story-opacity = 1 − closeup×0.35`（約 0.65）作用在 `.story-overlay__inner`，所有字（含已換深墨的壓杯字）都被乘算混合，對比再打折。第十六輪曾以 over-cup 規則回 opacity 1，逐字化後未恢復逐字版；且子層無法突破父層群組透明度，必須下放。
- **細字字重不足**：`.story-guide`（1.05rem）與 `.story-axis`／`.disclaimer`（mono 0.88/0.82rem）壓液面時筆畫被亮底吃掉。

## 選項與決定

- **光暈＋加粗＋透明度回滿（使用者選定），只作用於壓杯字**：
  - `.story-char--on-cup` 加米白柔光暈（新增 `--on-cup-halo` token）多層 `text-shadow`，在深墨字周圍形成淺色緩衝帶，與深褐／中棕液面分離；在米白奶泡上深墨本身對比足，光暈不減損。
  - `.story-char--on-cup` 設 `font-weight: 700`（Cabin／Noto Sans TC／Amatic SC 皆已載入 700）；未壓杯字維持原字重，捲動跨界時僅命中字增重。
  - opacity 下放逐字：`.story-overlay__inner` 移除群組 `opacity: var(--story-opacity)`，改由 `.story-char { opacity: var(--story-opacity, 1) }` 逐字套用，命中字 `.story-char--on-cup { opacity: 1 }` 回滿；`story-time` 的分隔線（`::after`）同步以 `--story-opacity` 淡出，時間字本身已是 `.story-char` 不重複乘算。line/guide 的 entering/leaving opacity 在 `<p>` 層，乘算後仍為 0→1，效果不變。
  - transition 補 `text-shadow 250ms`、`opacity 250ms`，與 `color 250ms` 同步淡變。
- **捨棄液面分區雙色**：壓到米白奶泡／拉花時米白字仍看不見，且需再建液面橢圓分區判定，複雜度與誤判面皆高於光暈方案。
- **捨棄 shader 壓暗液面**：在文字矩形壓暗液面／拉花會影響橋影拉花觀感，屬改動最大方案。

## 影響

- `apps/demos/coffee-roastery/src/styles/tokens.css`：新增 `--on-cup-halo`；`.story-overlay__inner` 移除群組 opacity；`.story-char` 加逐字 opacity 與三屬性 transition；`.story-char--on-cup` 加光暈、`font-weight: 700`、`opacity: 1`；`.story-time::after` 補 `--story-opacity`。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十九輪 T-119–T-122。
- 不動：液面 shader 與幾何、`cameraPose.ts` 判定、`StoryOverlay.tsx` 拆分與量測邏輯、文案內容、`--on-cup` 色值本身、未壓杯字的顏色／字重／透明度行為。
