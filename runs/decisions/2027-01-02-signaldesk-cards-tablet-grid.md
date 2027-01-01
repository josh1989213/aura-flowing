# Decision：SignalDesk 卡片容器、平板工具入口、高 DPI 格線與手機統計晶片

## 背景
Surface Pro 10（960×1440 觸控高 DPI）、iPad Mini（768×1024）與手機（342×777）回報四個畫面問題，外加一次 Vite `app.css:828 Unclosed block` 錯誤：
1. Inspector 出現水平捲軸與雙重框跑了版，Reports 卡片亦有容器擠壓風險。
2. 平板頂欄右側 `Tools` 按鈕被視窗裁掉一半，使用者找不到工具列入口。
3. Surface Pro 10 的工程圖格線消失。
4. 手機三張 Command 統計卡直壘約 250px，遮住 N-02／N-03 節點編輯。

## 選項與決定
- **卡片立體感**：選項 A 維持 `::before/::after` 偏移底板；選項 B 改多層硬邊偏移 `box-shadow`（零模糊、零圓角）。**決定**：選項 B。捲動容器上的 pseudo 底板會跟著捲動並造成水平溢出；demo 與本站設計系統隔離，不受本站 `box-shadow: none` 紅線約束。同時補 `overflow-x: hidden`、`min-width: 0`、`overflow-wrap: anywhere`。
- **平板工具入口**：選項 A 頂欄精簡保留 Tools；選項 B 左緣垂直把手（與手機一致）。**決定**：選項 B（使用者點名）。移除 `.tablet-tools-button` 與 TopBar `onToggleTools`，共用 `.mobile-tool-handle`（平板 34px、手機 30px），TopBar 另隱藏 `run-id`。
- **Surface Pro 10 格線**：選項 A 改純 CSS 格線並移除 shader；選項 B 保留 WebGL shader 但修 WebGL1／高 DPI／resize，並加亮 CSS fallback。**決定**：選項 B（使用者點名）。以解析式固定 1 CSS px 線寬取代 `fwidth()`，DPR 上限 1.5，resize 同步 `renderer.setSize()`／OrthographicCamera／`uResolution`，`spaceFailed` 時 `.canvas-layer.svg-fallback` 以 CSS 格線隨 camera 平移縮放備援。
- **手機三統計卡**：選項 A 頂欄單列緊湊條；選項 B 可收合統計晶片；選項 C 搬到 MobileTabs。**決定**：選項 B（使用者點名）。收起態約 36px 高橫排 `FLOW / GATE / HOLD` 三數字＋chevron，展開才顯示三列 label／hint；點跳轉／Esc／點畫布空白自動收起，桌面三欄不變。

## 影響
- `src/styles/app.css`、`src/styles/tokens.css`、`src/components/TopBar.tsx`、`src/components/CommandOverview.tsx`、`src/scene/SpaceLayer.tsx`、`src/App.tsx`。
- `specs/002-demo-repertoire/ai-outbound-workspace/uiux-spec.md` 同步更新版面、卡片懸浮、高 DPI 格線與手機統計晶片規範。
- 驗證：demo `npm test`（42/42）、`npm run typecheck`、`npm run build`（PostCSS 無 `Unclosed block`）；`pnpm check` 11 gates、`pnpm typecheck`、`pnpm lint`、`pnpm test`（339/339）全綠；依使用者指示不跑 Playwright／錄影，畫面由使用者截圖目視驗收。
