# Spec 023：SignalDesk — AI 業務開發 Workflow 操作台 Demo

**狀態**：草稿
**任務級距**：L3 Heavy
**建立日期**：2027-01-01
**對應計畫**：[plan.md](./plan.md)

---

## 背景

本站 `/works` 展示五個品牌的敘事 demo，其中 SaaS 生態位需要一個能讓潛在客戶
「直接上手操作、感受 AI 業務開發流程有多專業」的展示，
而不只是帶品牌色的落地頁或錄影。同時本專案希望證明 GSAP 與 Three.js
可以在真實互動介面裡協同，而不是純裝飾。

本規格定義一個固定 100dvh 的可玩操作台 `ai-outbound-workspace`（代號 SignalDesk）：
以「Command 拓撲監控」為單一模式的固定 100dvh 可玩操作台 `ai-outbound-workspace`
（代號 SignalDesk）：深藍工程圖紙上直接操作從訊號到核准的每一道工序，
共用同一份前端 deterministic 假資料狀態機，採 Blueprint 工程圖紙視覺，
在既有 demo 效能預算內完成，並誠實標示為虛構產品展示。

## 使用者情境

- **SaaS 創辦人／業務主管**：在 `/works` 點進卡片，600ms 內看到一張深藍工程圖紙般
  的業務流程：從 ICP 定義、搜尋去重、資料補齊、訊號評分、合規閘門、
  研究草稿、人工核准到寄送與 CRM。拖曳一個節點、把訊號權重從 Intent 調到 Fit，
  按 Run 看候選名單與分數拆解真的改變，最後在人工核准閘門按「核准」或
  「退回重寫」，看到 3D 藍圖翻卡立體彈出，體會「AI 建議、人做決定」的專業流程。
- **設計／工程評估者**：在 Command 藍圖上看到資料包沿固定連線流動、帳戶群聚與
  風險著色；點統計卡或 log 行，鏡頭飛近並定位對應節點與證據。
- **手機訪客**：以底部三頁籤（Canvas／Inspect／Logs）操作同一流程，
  無橫向捲動，三張狀態卡退化為單欄。
- **偏好減少動態／無 WebGL 的訪客**：不載入 Three.js，以 SVG 靜態連線
  與點按逐格推進完成同一套腳本；入場動畫直接略過。

## 功能需求

- **FR-001**：Demo 為固定 100dvh 操作台，無頁面捲動；畫布以 pan/zoom 平移，
  不新增页面級長捲動（見 `specs/002-demo-repertoire/spec.md` FR-012 例外）。
- **FR-002**：提供單一 Command 深藍圖紙模式；左上角常駐三張統計卡
  （合格流量／待核准／風險攔截），可點擊飛向對應節點並同步更新 Inspector 情境；
  畫布、節點位置、參數、執行進度與帳戶結果共用同一份前端狀態機，不提供第二套編輯表單。
  左側 232px 四分類 Lucide 圖示工具列（`src/domain/toolbar.ts`）只是既有 8 節點的定位入口，
  不複製節點、不改接線；桌機 232px 可收合為 56px 圖示軌（`--toolbar-w` 統一寬度來源，
  收合時畫布／終端／Reports 即時擴展）、平板以 TopBar `Tools` 按鈕展開 220px 覆蓋面板
  （768–1023px 畫布／終端／Reports `left: 0`）、手機以左緣把手開啟 260px 抽屜
  （抽屜內 `.node-toolbar` 強制 `display: flex`），三寬度共用同一元件。
- **FR-002d**：工具列／終端／Reports／統計卡定位共用 `cameraForNode` 純函式，
  節點中心對齊「工具列右緣→Inspector 左緣、TopBar 下緣→終端／頁籤上緣」的可用矩形中心
  （桌機扣 232／56px 與 Inspector 300px、終端 168px；768–1023px 只扣 Inspector／終端；
  手機只扣 TopBar／48px 頁籤）；`clampCamera` 只鉗縮放不鉗 pan，避免節點被推到右下或被終端遮蓋。
- **FR-002b**：工具列除 8 個 `real` 節點外另有 6 個 `demo` 示範工具（Mail、即時通訊、
  PDF→.MD、Web Search、Loop、Conditional Branch），標 `DEMO` 徽章、灰階、`aria-disabled`
  與 `tabIndex=-1`；拖曳只生成幽靈影子並以 GSAP 240ms 彈回、顯示「示範項目」提示，
  絕不寫入畫布／Run／terminal。每個工具列項目配一枚免費 Lucide icon（18px、`aria-hidden`），
  並具備藍圖細緻 hover／click／觸控回饋（hover `translateX(2px)`＋邊框底色、
  `:active` `scale(0.97)`＋底色、focus-visible 藍 outline；`prefers-reduced-motion` 只換色）。
- **FR-002c**：<768px 隱藏縮放 pill，改 44px `Fit` 按鈕並以 `App.tsx` 多指
  Pointer Events 實作雙指 pinch 定錨縮放（單指平移不變、`touch-action: none`、
  `overscroll-behavior: none`）；768–1023px 與桌機保留 pill。
- **FR-002a**：右側 Inspector 為情境面板，標題與內容依 `activeNode` 與執行階段切換
  （`Inspector · <節點名> · N-0x`）；未到達的節點顯示 pending，不殘留上一輪草稿或證據；
  新 Run 開始時清除舊草稿、舊決策與舊決策卡。Inspector 右上 `[x]` 鈕、點畫布空白處或
  按 `Esc` 只關閉顯示、不清 `activeNode`；選新節點／Run 推進／核准結果／Reports 跳轉自動重顯；
  `.inspector` 與 `.node-card.selected` 以雙層 1px 偏移底板＋`translateZ(0)` 呈藍圖懸浮感
  （零圓角、`box-shadow: none`），`prefers-reduced-motion` 不位移。
- **FR-003**：八個主節點（ICP 定義 → 搜尋去重 → 資料補齊驗證 → 訊號評分 →
  合規閘門 → 研究與草稿 → 人工核准 → 寄送回覆與 CRM）與一回饋線
  （寄送回覆指回訊號評分，僅建議不自動改權重）；連線固定，節點可拖曳，
  連線端點由 world 座標即時推導。
- **FR-004**：檢查器提供三個可調參數（訊號權重、合格門檻、草稿語氣）＋
  證據（來源／時間／信心／失效規則）＋分數拆解字串
  （如 `86 = 32+31+18+5−0`）與模型／ICP 版本、Run ID。
- **FR-005**：資料引擎為前端 deterministic 假資料：固定 seed RNG 產生
  312 筆候選 → 去重 116 筆 → Fit/Intent/Timing/Accessibility − Risk 評分 →
  合規與退訂抑制 → 三種語氣草稿 → log 投影。同一組參數永遠得到同一結果。
- **FR-006**：改權重或門檻會真實改變合格名單與計數；退訂／合規封鎖帳戶
  必被排除（負向探針驗證門檻真的會擋）。
- **FR-007**：Run 由單一 GSAP 主時間軸編排依序點亮節點，在第 7 節點
  「人工核准」暫停；核准／退回重寫（草稿 v1→v2）／略過三種動作皆真實改變
  狀態與後續終端 log，並以 3D 藍圖翻卡立體登場（`rotateX` + `translateZ` + `scale`，
  進場 520ms／離場 240ms），同時還原可見畫布並飛向 delivery 節點。
- **FR-007a**：Human Approval Gate 採三態：Run 未抵達 N-07 時只顯示一行
  `Awaiting Run` 提示；`gateOpen` 時在 Inspector 內展開（280ms `transform`／`opacity`）
  並自動聚焦 Approve；決策後收成 `Decision · <BADGE>` 結果列，三顆核准按鈕完全移除。
  TopBar 的 `Approval pending · N-07` chip 僅在 `gateOpen` 出現，點擊飛至 N-07、
  聚焦 Approve（手機切至 Inspect 頁籤），決策後隨 `gateOpen` 消失。
- **FR-007b**：手機頁籤狀態（`mobileTab`）不得在桌機隱藏畫布、Inspector 或 Terminal；
  從 Approval pending chip、Terminal log 或決策卡返回時，桌機三大面板必須完整可見。
- **FR-008**：終端抽屜可收合，點任一 log 行可定位對應節點並飛動鏡頭；
  只渲染最近 N 行，其餘收合為「＋k 筆」計數。
- **FR-009**：DOM 骨架首幀即送 `window.parent.postMessage({ type: 'ready' }, '*')`，
  不等 Three.js、不等入場動畫播完（沿用既有 `DemoShell` 父層契約）。
- **FR-010**：入場過場為兩段式：第一段沿用父層朱色 1px 載入環（不改）；
  第二段為 demo 內部 ≤600ms 的 Blueprint 描繪入場，只動 `transform`/`opacity`，
  任意 click/keydown 立即跳終態，不顯示假百分比。
- **FR-011**：Three.js 以動態 `import('three')` 懶載入，格線 shader、
  單一 BufferGeometry 連線、單一 InstancedMesh 資料包（≤120）；
  亮底使用 normal blending 的深色實體點線（不用 additive 發光）；
  與 SVG 備援同畫法。
- **FR-012**：`prefers-reduced-motion: reduce` 時完全不 import three chunk、
  跳過第二段入場、Run 改點按逐格推進、終端一次顯示完成行；
  WebGL 不可用或 import 失敗時無縫落 SVG 備援（`cancelled` 旗標防競態）。
- **FR-013**：TAF：同視窗動畫元素 ≤2；進場 400–700ms、離場 200–300ms、
  模式切換鏡頭進 600ms／回 300ms；出場釋放 `cancelAnimationFrame`、
  `renderer.dispose()`、geometry/material dispose 與 GSAP timeline kill；
  `document.hidden` 暫停 RAF 與時間軸。
- **FR-014**：375px 手機提供底部三頁籤 Canvas／Inspect／Logs（≥44px 觸控目標），
  三張統計卡退化為單欄，無橫向捲動；鍵盤 Tab／方向鍵／Enter 可走訪節點與核准，
  focus ring 可見。
- **FR-015**：`?preview=1` 跳過第二段入場直接進入 Run 自動循環，供 3 秒卡片影片錄製；
  影片依 `.cursor/rules/051` 轉 H.264/yuv420p/faststart/-an/-t 3/-crf 30
  並在作品 frontmatter 掛 `cardVideo`。
- **FR-015a**：TopBar `Command / Reports` 切換 Reports 動態報表視圖（同操作台覆蓋畫布區，
  不新增路由／Vite entry／假資料），以純函式 `buildReport`／`diffReports` 只讀既有
  `computed.scored/kept/blocked` 與 `DATASET`（312→116）投影出管線漏斗、
  10 格分數直方圖（含 threshold 標線）、依 `suppressedBy` 五組抑制拆解、
  與上次 Run 對比（快照僅 memory，不寫 localStorage）。Reports 內建 threshold 與四權重
  即時參數劇場：滑桿直接呼叫 App 既有 `setParams`（單一狀態來源），拖動即重算並以
  GSAP 340ms 補間漏斗條／數字、直方圖 bars 與 threshold 標線、依數值重排的抑制條
  及 Δ kept／Δ blocked；圖表手刻 SVG（不引入圖表庫），區塊點擊切回 Command 並 `locateNode`；
  `prefers-reduced-motion` 只呈現終態。
  不做設定頁／ICP 函式庫／第二套編輯表單，手機三頁籤不變。
- **FR-015b**：桌機分類工具列可收合（232px 面板 ↔ 56px 圖示軌，頭部收合鈕），
  以 `--toolbar-w` 同步驅動畫布／終端／Reports 左緣；平板 768–1023px 與手機 <768px
  維持覆蓋式抽屜，畫布／終端／Reports `left:0`，手機 `.toolbar-drawer .node-toolbar`
  一律 `display:flex` 確保 Tools 按鈕可展開。
- **FR-015c**：`locateNode` 統一以 `cameraForNode(node, availableRect, zoom, viewport)`
  把節點中心對齊扣除工具列、Inspector、TopBar、終端／手機頁籤後的可用矩形中心
  （任何節點坐标皆不被 pan clamp 擋住），`prefers-reduced-motion` 直接定位終態。
- **FR-015d**：Inspector 可由 Lucide `X` 關閉鈕、點畫布空白處或 `Esc` 關閉
  （只隱藏面板不清選中節點）；`locateNode`／Run 推進／新選節點自動重新顯示。
  Inspector 與選中節點卡以 `translateZ(0)`＋雙層 1px 偏移底板營造立體懸浮
  （零圓角、`box-shadow: none`）；`prefers-reduced-motion` 只換色不位移。
- **FR-016**：畫面固定顯示 `Fictional product demo · no real data`
  （置於右下藍圖戳印）；不接真實 API、不發信、不連 CRM、不呼叫 LLM、
  不做帳號登入、不寫 localStorage；demo 內不嵌 GA4、不做 i18n（介面英文）。

## 成功標準

- LCP < 3s、JS bundle gzip < 500KB、首幀 → ready < 1.5s、INP < 200ms；
  驗收時回報各 chunk gzip 大小。
- 入場 ≤600ms，入場期間任意 click／keydown 皆即達終態且無殘留動畫；
  `prefers-reduced-motion` 靜態驗證未載 three chunk；`?preview=1` 無入場幀數浪費。
- 30 秒完整腳本可走完：改權重 → 重跑 → 核准／退回 → 寄送狀態 → CRM 同步。
- 同參數兩次執行結果完全相同；改權重使名單改變、改門檻使筆數改變、
  退訂者的草稿不可核准（負向探針）。
- 375／768／1024／1440 四寬度無橫向捲動；kill WebGL 自動落 SVG；
  閒置不連續渲染。
- `pnpm check:demo-isolation`、`pnpm check:demo-tsconfig`、`pnpm check:ports`
  與 `pnpm check`（11 gates）全綠；demo 目錄 `npm test`、`npm run typecheck`、
  `npm run build` 全綠。

## 假設與邊界

- 這是展示品而非真 SaaS；所有百分比、帳戶、分數、免疫規則皆為固定 seed 假資料。
- `apps/web` 的 Payload collection、REST endpoint、D1 migration、`DemoShell` 皆不變；
  只改 `content/projects/saas-dashboard.md` 展示文案與卡片影片。
- `scripts/build-demos.mjs` 不需改，自動掃描 `apps/demos/*/package.json`。
- dev port 5175 由已竣工 `coffee-roastery` 移交，不與其同時啟動 dev server。
- 本規格不含 commit／push／正式站 seed／遠端 deploy（052 授權閘門）。

## 驗收方式

- `node scripts/check-rules-index.mjs`、`node scripts/check-page-specs.mjs`、
  `node scripts/check-dev-ports.mjs`（文件階段與完工各一次）
- demo 目錄：`npm test`、`npm run typecheck`、`npm run build`
- 全站：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check`（11 gates）
- 人工：四寬度目視、30 秒腳本、reduced-motion（DevTools）、kill WebGL、
  入場跳過、首幀 → ready 量測、`?preview=1` 錄影
