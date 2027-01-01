# Decision：SignalDesk 情境 Inspector 與核准閘門三態

## 背景

使用者在 Command-only＋3D 決策翻卡上線後回報截圖：決策完成、畫面已出現 `SENT` 翻卡，但右側仍同時顯示 `Inspector · Signal Scoring` 與 `Human Approval Gate · APPROVE`。追查原始碼後確認兩處設計缺陷：

- `Inspector.tsx` 標題字串寫死，`activeNode` 未傳入；Evidence 與 Draft 只會累加顯示，不隨節點或 Run 階段收起。
- `ApprovalPanel` 常駐渲染，只靠 `disabled` 擋按鈕，決策後仍顯示三顆按鈕，且 `.primary` 藍底 disabled 樣式看起來仍可按。
- TopBar 的 `Approval pending · N-07` chip 只呼叫 `locateNode('approval')`，沒有把使用者帶到核准動作本身，造成「按了不知道控制什麼」。

## 選項與決定

- **Inspector**：選「隨選取節點切換」（而非中性固定面板或混合分區）。新增純函式 `inspectorSectionsFor(nodeId, stage)` 派生 8 個節點各自的區塊；未到達顯示 pending；新 Run 清除舊草稿／舊決策。
- **Approval Gate**：三選一取「Inspector 內展開／收起」（而非獨立 popover 或維持常駐）。等待決策時展開並聚焦 Approve，決策後收成一行結果列，未抵達時只顯示 `Awaiting Run` 提示，三顆按鈕不存在於等待決策之外的任何狀態。
- **Chip**：升級為「前往決策」入口——fly-to N-07、桌機還原畫布／手機切至 Inspect、聚焦 Approve。
- **GSAP／Three.js**：不新增或改寫動效架構，只在 `uiux-spec.md` 補「實際接線清單」，對齊程式碼（GSAP＝Run 時間軸／flyToNode／決策翻卡；Three.js＝SpaceLayer 格線／群聚／資料包；CSS＝入場 stagger／接線流動／閘門展開）。

## 影響

- 新增 `domain/inspector.ts` + `inspector.test.ts`（5 tests），改寫 `Inspector.tsx` 與 `ApprovalPanel.tsx`，`App.tsx` 傳入 `activeNode`／stage、`decisionBadge` 並為 chip 與 gate 開啟加入總時長 260–320ms 的聚焦。
- `styles/app.css` 新增 `.approval-panel.expanded`／`.result-row`／`.awaiting-run` 與情境區塊樣式，`prefers-reduced-motion` 禁用展開位移。
- `TopBar.tsx` chip 補 `aria-label`。
- 同步 `uiux-spec.md`、`specs/023/spec.md` FR-002a／FR-007a／FR-007b；更新 `scripts/verify-signaldesk.mjs` 與 3 秒卡片影片／poster。
