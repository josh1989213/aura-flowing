# Decision：SignalDesk 分類工具列、觸控縮放與 Reports 視圖

## 背景

SignalDesk 左側原本是 48px 的 `01…08` 編號軌（`SideRail.tsx`），只有 fly-to、沒有功能分類，
也沒有「工具」概念；手機 `≤767px` 直接 `display:none`，加上畫布 `touch-action: none`
只處理單指平移，移除手機縮放 pill 後訪客將完全沒有縮放能力。
另外，demo 定位是 SaaS 接案展示，訪客會追問「這些數字真的算出來的嗎」「改權重後變多少」，
需要更多能佐證前端工程力的畫面，而不是多做幾個假頁面。

## 選項與決定

- **工具列分類**：選項 A 維持 48px 單軌＋hover 提示；選項 B 依管線四分類（資料與定義／
  評分與邏輯／內容與審核／工具與交付）。**決定**：選項 B，232px 常駐面板，
  `src/domain/toolbar.ts` 維護 pure data。8 個既有節點為 `real`（點擊 `locateNode` 定位，
  不複製、不改接線），另 6 個示範工具（Mail、即時通訊、PDF→.MD、Web Search、Loop、
  Conditional Branch）為 `demo`。
- **示範工具互動**：選項 A 完全不可互動（disabled）；選項 B 可拖出幽靈影子後彈回。
  **決定**：選項 B（ghost snapback），Pointer Events >6px 生成幽靈、放開 GSAP 240ms 彈回
  原列並顯示「示範項目 — 不可拖出畫布」，不寫入任何畫布／Run／terminal 狀態。
- **Icon 與回饋**：選項 A 手刻 inline SVG；選項 B `lucide-react`；選項 C CDN icon font。
  **決定**：選項 B（免費開源、樹搖、stroke 繼承 currentColor），搭配藍圖細緻型互動
  — hover 邊框轉圖紙藍＋`translateX(2px)`、click／觸控 `scale(0.97)`＋藍底閃一下，
  140–180ms、只動 transform／opacity，符合零圓角、無 box-shadow 與 ≤2 動畫預算。
- **手機縮放**：選項 A 保留 pill；選項 B 移除 pill 並假設瀏覽器原生 pinch；
  選項 C 移除 pill＋自製雙指 pinch＋保留 44px Fit 按鈕。**決定**：選項 C，
  因 `touch-action: none` 會阻止原生 pinch，必須由 `App.tsx` pointers Map 計算距離比
  在中點錨點呼叫 `zoomAt`。平板 768–1023px 與桌機保留 pill。
- **工具列容器**：手機以左緣 Tools 把手開 260px 抽屜；平板以 TopBar Tools 按鈕開 220px
  覆蓋面板；桌機 232px 常駐。三寬度共用 `NodeToolbar`，選 real 節點後自動關面板。
- **其他頁面／報表**：選項 A 做真路由多頁（Reports、Settings、ICP 函式庫）；
  選項 B 在同一操作台加 Reports 視圖；選項 C 不新增任何畫面。**決定**：選項 B
  「加視圖，不加頁面」。Reports 只讀 `buildReport` 對既有 deterministic 引擎
  （`computed.scored/kept/blocked` 與 `DATASET` 312→116）的投影，提供管線漏斗、
  分數直方圖（含 threshold 標線）、抑制拆解與上次 Run 對比；手刻 SVG 不引入
  ECharts/Recharts（維持 gzip <500KB 與零圓角無陰影）；快照僅 memory 不寫 localStorage。
  不做 Settings／第二套編輯表單（FR-002 禁止），不做獨立 route
  （跨頁狀態、`?preview=1` 錄影與 DemoShell ready 契約成本高）。
  帳戶明細表（搜尋／排序／windowing）列為第二階段候補。

## 影響

- 新增 `src/domain/toolbar.ts`＋`toolbar.test.ts`、`src/domain/reports.ts`＋`reports.test.ts`、
  `src/components/NodeToolbar.tsx`、`src/components/ReportsView.tsx`；
  刪除 `src/components/SideRail.tsx`。
- `src/domain/camera.ts` 提供 `AvailableRect`／`centerOfAvailableRect`／`cameraForNode` 純置中函式
  （無 pan clamp），`camera.test.ts` 驗證扣遮擋置中與極遠座標仍精準；
  `App.tsx` 接 `toolbarCollapsed`、`inspectorDismissed`、`availableRect`，`clampCamera` 只 clamp zoom。
- `cameras` / `flyToNode` / `locateNode` 共用置中鏡頭；`Inspector.tsx` 加 `X` 關閉鈕，
  `reports.control` 滑桿直連 `setParams`，Reports 與 Inspector 共用單一 `params` 狀態。
- `App.tsx` 新增 `workspaceView`、`toolsDrawerOpen`、`prevSnapshot` 與多指 pointer 追蹤；
  固定接線、8 節點座標、狀態機、FR-001 固定 100dvh、FR-016 免責戳印皆不變。
- `TopBar.tsx` 新增 `Command / Reports` segmented 按鈕與平板 `Tools` 按鈕；
  `ZoomControls.tsx` 僅在 <768px 由 CSS 隱藏。
- 同步 `uiux-spec.md` 與 `specs/023`；本轮修改說明見 `runs/decisions/2027-01-02-signaldesk-toolbar.md`。
- 不包含 commit／push／正式站 seed／deploy（052 授權閘門）。
