# Decision：SignalDesk 工具列收合、有效可視置中、卡片關閉與 Reports 即時參數劇場

## 背景

使用者針對 SignalDesk 回報七項畫面／互動問題：
1. 桌機 232px 工具列常駐壓縮畫布；
2. Reports 只有進場 stagger，改參數要在 Inspector 改、切回 Reports 才看到結果，太死板（使用者從五個方案中選「方案 A：即時參數劇場」）；
3. Inspector 小卡一直黏在畫面上、無關閉入口且阻礙視覺；
4. 希望小卡有立體懸浮感，但專案紅線是零圓角、`box-shadow: none`；
5. 由工具列／Reports 定位節點時，節點落得太靠右下，終端機展開後直接被擋住；
6. 平板 768–1023px 左側出現 232px 空白，且無法正常使用行動版；
7. 手機 `<768px` 按 `Tools` 把手只開了抽屜容器，內層工具列仍看不到。

## 選項與決定

- **平板／手機根因**：`App.tsx` 在 768–1023px 不渲染桌機工具列，但 `app.css` 只把 Inspector 縮為 270px，`.canvas-viewport`／`.terminal-drawer`／`.reports-shell` 仍維持 `left: 232px`；手機則是 `@media (max-width:767px) .node-toolbar { display: none }` 命中抽屜內層。**決定**：引入 `:root { --toolbar-w: 232px }` 與 `.app-root.toolbar-collapsed { --toolbar-w: 56px }` 統一寬度來源；`@media (max-width:1023px)` 將三者 `left: 0`；抽屜內以 `.toolbar-drawer .node-toolbar { display: flex }`（更高特異性）覆蓋手機隱藏規則。
- **工具列收合**：選項 A 完全隱藏＋畫布左緣把手、選項 B 切 56px 圖示軌。**決定**：選項 B（保留定位入口），`NodeToolbar` 頭部加收合紐，收合態只顯示 4 組 8 個 real 節點的 Lucide 圖示（`aria-label`／`title`），`--toolbar-w` 連動畫布／終端／Reports 的 `left` 與 220ms `ease-out` 過渡；平板／手機維持覆蓋式不推擠畫布。
- **有效可視置中**：原本 `cameraForNode` 把節點放在畫布中心 `+180px`、高度 40%，再被 `clampCamera` 的 pan 限制干擾。**決定**：抽出純函式 `cameraForNode(node, availableRect, zoom, viewport)`（於 `src/domain/camera.ts`），令 `(nodeCenter + pan) * zoom + viewportCenter === centerOfAvailableRect(rect)`；`availableRect` 隨工具列 232／56px、Inspector 300px、終端 168px、手機頁籤 48px 與收合狀態即時計算；`clampCamera` 只鉗 zoom（0.55–2）不鉗 pan，工具列／Reports／終端／統計卡共用同一 `flyToNode`；補 `camera.test.ts` 斷言一般與遠距節點皆落在可用矩形中心。
- **Inspector 可關閉＋立體懸浮**：關閉方式選項 A `[x]`、B 點畫布空白、C `Esc`。**決定**：三者全做，且只設 `inspectorDismissed = true`、不清 `activeNode`；點節點／工具列定位／Reports 跳轉／Run 推進／核准結果自動重顯。立體感在零圓角與 `box-shadow: none` 下，採用「雙層 1px 偏移底板（5px／9px）＋`translateZ(0)`＋`isolation: isolate`」藍圖紙片語言，`.inspector` 與 `.node-card.selected` 同步套用；`prefers-reduced-motion` 不位移。
- **Reports 劇場**：從五方案中選「方案 A：即時參數劇場」。 ReportsView 內新增 threshold（30–95）與 fit／intent／timing／access 四權重（0–100%）滑桿，直接呼叫 App 既有 `setParams`（單一狀態來源）；漏斗條以 GSAP `scaleX`、數字 rolling tween、直方圖 bar／threshold 標線以 `attr` 補間、抑制條依數值重新排序並補間，舊值 ghost 淡出對照；Δ kept／Δ blocked 同步更新；區塊點擊仍回 Command 並置中；`prefers-reduced-motion` 只更新終態、不重播進場 stagger。

## 影響

- `src/styles/app.css`：--toolbar-w、56px 圖示軌、1023px 偏移歸零、抽屜 `display:flex`、分層底板、Reports 控制列與 ghost 樣式
- `src/App.tsx`：`toolbarCollapsed`／`inspectorDismissed`、`availableRect`、共用 `cameraForNode`、空白處與 Esc 關閉
- `src/components/NodeToolbar.tsx`、`Inspector.tsx`、`ReportsView.tsx`：收合軌、`X` 關閉鈕、即時參數滑桿
- `src/domain/camera.ts`＋`camera.test.ts`：移除 pan 限制、新增可用矩形置中純函式與 3 項測試
- `specs/002-demo-repertoire/ai-outbound-workspace/uiux-spec.md`、`specs/023-ai-outbound-workspace/spec.md`：同步 FR 與版面規範
- 依使用者指示**不跑 Playwright／錄影**，目視由使用者截圖回報；不含 commit／push／正式站 seed／deploy（052 待授權）
