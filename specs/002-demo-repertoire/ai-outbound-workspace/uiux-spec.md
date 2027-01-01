# SignalDesk — AI Outbound Workspace UIUX 規格

> 本檔由 `ui-ux-pro-max` 方案 2（Blueprint 工程圖紙）產出，存放於
> `specs/002-demo-repertoire/ai-outbound-workspace/uiux-spec.md`。
> **本檔是 ai-outbound-workspace demo 的設計系統單一真實來源。**
> 本站的 `design-system/MASTER.md` 不適用於本 demo。

## 品牌識別

- **名稱**：SignalDesk — AI Outbound Workspace（虛構產品，僅供效果展示）
- **定位**：一張可以動手改的工程圖紙：AI 業務開發從訊號到核准的每一道工序
- **風格**：Blueprint 工程圖紙（Data-Dense + Real-Time Monitoring × AI-Native Minimalism）
- **敘事**：固定 100dvh Command 藍圖監控操作台；8 個固定接線節點可拖曳，
  Run 由 GSAP 編排並在人工核准暫停；核准／退回／略過後以 3D 藍圖翻卡
  立體登場顯示結果，鏡頭飛向 delivery；Three.js 在背景畫格線、連線、
  資料包與群聚
- **與另兩支 demo 的分界**：咖啡＝暖米紙＋陶土、建築＝暗混凝土＋標記橙、
  本 demo＝亮紙＋圖紙藍線；一眼可辨三種品牌宇宙

## 色票

> **Token 命名註記**：本站的 `--paper` 會觸發 `check-demo-isolation.mjs` 的
> `var(--paper\b` 正則，故本 demo 改用 `--sheet` 承載紙底 `#F8FAFC`。

| Token | Hex | 用途 | WCAG 對比（對 `--sheet`／`--navy`） |
|---|---|---|---|
| `--sheet` | `#F8FAFC` | 畫布與面板底 | — |
| `--ink` | `#0F172A` | 主文字、節點標題 | 對 `--sheet` 17.06:1 AAA |
| `--ink-soft` | `#334155` | 次文字 | 9.90:1 AAA |
| `--muted` | `#64748B` | 註解、時間戳（不小於 12px） | 4.55:1 AA |
| `--blueprint` | `#2563EB` | 連線、格線主線、焦點環、Run 按鈕底 | 對 `--sheet` 4.94:1 AA；白字 5.17:1 |
| `--blueprint-deep` | `#1E3A8A` | 節點編號、版本戳記、Command 深底標題 | 對 `--sheet` 9.90:1 AAA |
| `--cyan` | `#0891B2` | 次要連線、資料包（非文字） | 3.52:1，不寫小字 |
| `--amber` | `#D97706` | 待核准標記（形狀＋文字併行） | 3.04:1，只作非文字標記；狀態文字用 `--ink`＋圖示 |
| `--navy` | `#0B1F4A` | Command 藍圖底 | 紙白字 15.33:1、`#60A5FA` 6.31:1、`#94A3B8` 6.26:1 |

**取捨**：`ui-ux-pro-max` 的 style 欄位建議圓角與 soft shadow；本 demo 採
**零圓角、無 box-shadow、1px 線**（與本站及另兩支 demo 一致），focus ring 用 `outline`。
`--cyan`／`--amber` 不承載小字，所有文字組合 ≥ 4.5:1。

## 字體

- **Display**：Space Grotesk（節點標題、數字大標）
- **Body**：Inter（內文、表單、檢查器）
- **Mono**：Fira Code（終端、時間戳、版本字串 `icp_v14`／`scoring_v2.4`／Run ID）
- 三者皆 Google Fonts；與本站字體堆疊隔離（`check:demo-isolation` PASS）

## 版面模式

- 固定 `100dvh` 操作台，無頁面捲動；畫布以 pan/zoom 平移（FR-012 例外）
- 桌機 ≥1024px：左 232px 四分類 Lucide 圖示節點工具列（收合紐切 56px 圖示軌， `--toolbar-w` 統一寬度來源；收合時畫布／終端／Reports 左緣即時擴展）＋中央 Command 畫布＋右側可關閉情境 Inspector（隨選取／Run 節點切換）＋底部可收合終端抽屜
- 768–1023px：桌機工具列不渲染；**左緣常駐 34px 垂直 `Tools` 把手**開啟 220px 覆蓋式抽屜（不推擠畫布，畫布／終端／Reports 皆 `left:0`，遮罩／Esc／關閉鍵）；TopBar 不顯示 Tools 按鈕並隱藏 run-id 避免溢出；Inspector 寬 270px，縮放 pill 保留
- <768px：底部三頁籤 Canvas／Inspect／Logs（≥44px 觸控目標）；左緣常駐 30px `Tools` 把手開啟 260px 抽屜（抽屜內 `.node-toolbar` 以更高特異性強制 `display: flex`，不被手機隱藏規則覆蓋）；右下滑動縮放 pill 改 44px 小 `Fit` 按鈕，畫布由雙指 pinch 縮放；左上角三張狀態卡退化為**可收合統計晶片**（收起約 36px 高，橫排 `FLOW / GATE / HOLD` 三數字＋chevron，避開左緣把手；展開才顯示三列 label／數字／hint，點選跳轉／Esc／點畫布空白自動收起）；無橫向捲動
- 畫布＝描圖紙：細格（minor）＋粗格（major）雙層格線 shader，入場前以同畫法 CSS 格線佔位
- 節點編號 `N-01…N-08`、尺寸標註線、版本戳記是基本元素而非裝飾
- 左上角常駐三張 Command 狀態卡（QUALIFIED FLOW／PENDING APPROVAL／RISK / COMPLIANCE HOLD）
- 右下角低干擾「藍圖戳印」（`.blueprint-stamp`）：Run ID 兩行小字與
  `Fictional product demo · no real data`，`pointer-events: none`；375px 隱藏

## Command 藍圖監控的風格

- 畫布以 `--navy #0B1F4A` 深藍為底，格線與連線為圖紙藍，DOM 卡片深底白字
  —「同一張可編輯工程圖紙的 Command 正片」。無第二種配色或第二套編輯表單

## 動效規範

- 第二段入場（≤600ms）：粗格線 `scaleX` 由左描至右、8 個節點 stagger 40ms 落點（CSS）；
  只動 `transform`／`opacity`，不用 `stroke-dashoffset`
- 入場不鎖輸入：任意 click／keydown 立即跳終態；不顯示假百分比；
  `prefers-reduced-motion` 與 `?preview=1` 略過
- 情境 Inspector：標題為 `Inspector · <節點名> · N-0x`，內容由純函式
  `inspectorSectionsFor(nodeId, stage)` 派生；未到達的節點顯示 pending，
  不再把 Signal Scoring 證據或上一輪草稿無條件常駐；新 Run 清除舊草稿與舊決策
- 卡片關閉與立體懸浮：Inspector 右上 Lucide `X` 關閉鈕（≥32px，`aria-label="Close inspector"`）、
  點畫布空白處或按 `Esc` 只關閉顯示、不清 `activeNode`；點節點／工具列定位／Reports 跳轉／
  Run 推進與核准結果會重新顯示。零圓角與 `box-shadow: none` 下以「雙層 1px 偏移底板
  （5px／9px）＋`translateZ(0)`＋`isolation: isolate`」營造藍圖紙片懸浮感，
  `.inspector` 與 `.node-card.selected` 同步套用；`prefers-reduced-motion` 不位移
- 有效可視置中鏡頭：`cameraForNode` 純函式把節點中心對齊「工具列右緣→Inspector 左緣、
  TopBar 下緣→終端／頁籤上緣」的可用矩形中心；桌機扣 232px／56px 與 Inspector 300px、
  終端 168px，768–1023px 只扣 Inspector／終端，手機只扣 TopBar／48px 頁籤；
  `clampCamera` 只鉗 zoom 不鉗 pan，工具列／Reports／終端定位共用同一函式
- Human Approval Gate 三態：Run 未到 N-07 時顯示 `Awaiting Run` 一行提示；
  等待決策（`gateOpen`）時在 Inspector 內展開（`translateY`／`scaleY`／`opacity`
  280ms），自動聚焦 Approve；決策後收成 `Decision · <BADGE>` 結果列，
  三顆按鈕完全移除；`prefers-reduced-motion` 無位移
- Approval pending chip：僅在 `gateOpen` 出現；點擊 fly-to N-07、桌機還原畫布／
  手機切到 Inspect 頁籤、聚焦 Approve；決策後隨 `gateOpen` 消失
- 3D 決策翻卡：核准／退回／略過後從上方翻出（`rotateX -72deg → 0deg`、
  `translateZ -60px → 0`、`scale 0.88 → 1`，520ms `power3.out`），停駐約 2.5s
  後以 240ms 收回；`rotateX` / `translateZ` / `scale` / `opacity` 動畫，
  1px 邊框、零圓角、無 box-shadow；`prefers-reduced-motion` 直接靜態顯示
- 時長：進場 400–700ms、離場 200–300ms（必較短）、飛向節點 450ms
- 同視窗動畫元素 ≤2：資料包流動（唯一 Run 期間持續流動元素）＋一個 GSAP 鏡頭／翻卡動作
- Three.js 用 normal blending 深藍實體點線，不用 additive 發光，與 SVG 備援同畫法
- 禁止裝飾性無限 loop；資料包只在 Run 執行中流動；`document.hidden` 暫停 RAF／時間軸
- 離場：`cancelAnimationFrame`＋`renderer.dispose()`＋geometry/material dispose＋GSAP timeline kill

## 分類節點工具列（單一真實來源）

四分類管線導向（資料與定義／評分與邏輯／內容與審核／工具與交付），
8 個既有節點以 `real` 列入（`nodeId` 必填，點擊 `locateNode` 飛向既有節點並同步 Inspector 反白），
另 6 個示範工具（`DEMO` 徽章、灰階、`aria-disabled`、`tabIndex=-1`：Mail、Instant Messaging、
PDF→.MD、Web Search、Loop、Conditional Branch）只呈現拖曳幽靈影子與 240ms 彈回提示，
不寫入畫布、Run 或 terminal。

- **Icon**：`lucide-react` 免費開源套件（樹搖、svg stroke 繼承 `currentColor`）；
  每列左側固定 18px icon（`size={18}`、`strokeWidth={1.75}`、`aria-hidden`），
  `Crosshair`／`Copy`／`UserCheck`／`Gauge`／`ShieldAlert`／`FileEdit`／`Hand`／`Send`／
  `Mail`／`MessagesSquare`／`FileText`／`Globe`／`Repeat`／`GitBranch`；
  選取列白字在 `--blueprint-deep` 底上，示範列灰階。
- **藍圖細緻互動**：hover（僅 `pointer:fine`）邊框轉 `--blueprint`＋底色 `rgba(37,99,235,0.06)`＋
  `translateX(2px)`；click／觸控 `:active` `scale(0.97)`＋底色 `rgba(37,99,235,0.14)`，
  140–180ms，只動 `transform`／`opacity`，`touch-action: manipulation`；
  `focus-visible` 藍色 2px outline；`prefers-reduced-motion` 只換色不位移。
- **手機 pinch**：畫布維持 `touch-action: none` 與 `overscroll-behavior: none`，
  由 `App.tsx` 多指 Pointer Events 計算距離比＋中點錨點呼叫 `zoomAt`，單指繼續平移；
  <768px 隱藏縮放 pill、改 44px `Fit` 按鈕。
- **桌機收合**：`NodeToolbar` 頭部 `ChevronLeft`／`ChevronRight` 收合鈕切 232px 分類面板
  與 56px 圖示軌（只留 8 個 real 節點 icon，帶 category index 與 `aria-label`／`title`）；
  `App.tsx` `toolbarCollapsed` 狀態同时驅動 `.app-root.toolbar-collapsed` 的 `--toolbar-w`
  （232px↔56px），`.canvas-viewport`／`.terminal-drawer`／`.reports-shell` 全部讀此變數；
  平板／手機維持覆蓋式抽屜，不推擠畫布。
- **響應式偏移與抽屜顯示**：`@media (max-width:1023px)` 將 `.canvas-viewport`／
  `.terminal-drawer`／`.reports-shell` 一律 `left:0`（平板不渲染桌機工具列，不可殘留 232px 偏移）；
  `@media (max-width:767px)` 以 `.node-toolbar:not(.toolbar-drawer .node-toolbar)` 限速隱藏，
  並對 `.toolbar-drawer .node-toolbar` 明確 `display:flex`，確保手機 Tools 抽屜可展開。

## 可用矩形置中與卡片懸浮

- **置中鏡頭**：`src/domain/camera.ts` `cameraForNode(node, rect, zoom, viewport)` 為純函式，
  把節點中心對齊 `AvailableRect` 中心（世界座標 → 視窗座標，
  `pan = (target - viewportCenter)/zoom - nodeCenter`），不做 pan clamp 以確保任何節點都能置中。
  `App.tsx` `availableRect` 以工具列（232／56／0）、Inspector（300px，關閉時 0）、
  TopBar（52px）、終端（168／32px，Reports 時 0）與手機頁籤（48px）推算可見矩形；
  `locateNode`（工具列／Reports 區塊／終端列／CommandOverview／核准跳轉）共用同一函式並 GSAP 補間，
  `prefers-reduced-motion` 直接套終態。
- **Inspector 可關閉**：Lucide `X` 32px 關閉鈕（32px 觸控區，桌面 hover／active 回饋）、
  點畫布空白處（`pointerdown` 未命中 `.node-card, button, a, input, select`）、`Esc` 皆可關閉，
  只隱藏面板不清 `activeNode`；`locateNode`、`runPipeline`、Run 步驟推進與新選節點自動重新顯示。
- **立體懸浮紙片**：Inspector、`.node-card.selected` 與 `.report-controls` 以 `transform: translateZ(0)`＋
  `isolation: isolate` 搭配多層硬邊偏移 `box-shadow`（4–10px，零圓角、零模糊）營造藍圖紙片層次；
  捲動容器不再使用會跟著捲動／觸發水平捲軸的 `::before`／`::after` 偏移底板。
  Inspector 另設 `overflow-x: hidden; min-width: 0; overflow-wrap: anywhere`，
  `.reports-shell` 設 `overflow-x: hidden`，`.report-card` 設 `min-width: 0; overflow-wrap: anywhere`。
  `prefers-reduced-motion` 只換色不位移。
- **高 DPI 格線**：`SpaceLayer` 的 WebGL shader 以解析式固定 1 CSS px 線寬
  （`uPixelRatio`＋`uResolution`）取代 `fwidth()`，避開 WebGL1 derivatives 不支援；
  `setPixelRatio(min(dpr, 1.5))` 且監聽 `viewW/viewH` 同步 `renderer.setSize()`、
  OrthographicCamera 投影與 `uResolution`。WebGL 失敗／reduced-motion／`?svg=1` 時
  `.canvas-layer.svg-fallback` 以 CSS 雙層格線並隨 `camera` 平移縮放做可靠備援。

## Reports 動態報表視圖

TopBar `Command / Reports` segmented 切換（Lucide `LayoutGrid`／`BarChart3`、`aria-pressed`），
Reports 覆蓋畫布區，不做路由、不新增假資料，只讀 `buildReport` 對既有 deterministic
`computed.scored/kept/blocked` 與 `DATASET` 的投影：

0. **即時參數劇場（方案 A）**：Reports 內建 threshold（30–95）與 fit／intent／timing／access
   四權重（0–100%）滑桿，直接呼叫 App 共用 `setParams`（與 Inspector 單一狀態來源，
   不另建第二套 state）。拖動即時重算 funnel／histogram／抑制拆解／上次 Run Δ kept／Δ blocked；
   條形以 GSAP `scaleX` 補間、數字 rolling tween、threshold 標線與直方圖 bar `attr` 補間、
   抑制條依數值重新排序並補間，舊值以淡出 ghost 線短暫對照。不重播進場 stagger；
   `prefers-reduced-motion` 直接呈現終態。

1. **管線漏斗**：312 raw → 116 unique → qualified → compliance pass → draft／decision／sent，
   每段標流失數，SVG 條形，點擊回 Command 並定位對應節點。
2. **分數分佈**：116 筆 `total` 的 10 格 SVG 直方圖＋`threshold` 垂直標線，點擊定位 N-04。
3. **抑制拆解**：依既有 `suppressedBy` 五組（`unsubscribe`／`do_not_contact`／
   `compliance_flag`／`risk_gate`／`below_threshold`）計數，點擊定位 N-05。
4. **上次 Run 對比**：只存 memory 輕量快照（門檻／kept／blocked／漏斗純數字，不寫
   localStorage），顯示 Δ kept／Δ blocked／各段差值；尚無上次 Run 顯示 placeholder。

圖表手刻 SVG（不引入 ECharts/Recharts，維持 gzip <500KB 與零圓角無陰影）；
GSAP stagger 40ms／總 ≤400ms 只動 `scaleX`／`opacity`，參數即時變化不重播；
`prefers-reduced-motion` 直接呈現終態。桌機兩欄、平板與手機單欄（容器內捲動，不做頁面級捲動）；
手機三頁籤不變，Reports 由 TopBar 按鈕進入並佔 Canvas 位置。

## 實際接線清單（GSAP／Three.js／CSS）

| 技術 | 真的接在哪裡 | 做什麼 |
|---|---|---|
| GSAP | `App.tsx` `runPipeline` | 單一 timeline 3.3s 推 `state.index` 1→7，依序點亮節點並在 N-07 暫停 |
| GSAP | `App.tsx` `flyToNode` | `cameraProxy` 補間 driving `setCamera`，450–600ms `power2.out` |
| GSAP | `DecisionFlipCard.tsx` | 進場 `rotateX/z/scale/opacity` 520ms、離場 240ms；停駐用 `setTimeout` |
| GSAP | `NodeToolbar.tsx` `snapBack` | 示範工具幽靈影子 240ms 彈回原列並淡出 |
| GSAP | `ReportsView.tsx` | 條形進場 stagger 40ms、≤400ms `scaleX`／`opacity`；即時參數劇場的 bar／直方圖／threshold 標線／數字滾動 320–340ms 補間 |
| Three.js | `SpaceLayer.tsx` | lazy `import('three')`；雙格線 shader、帳戶群聚 `Points`、≤120 資料包 `InstancedMesh`；RAF 只在 Run 期間；`dispose()` 全數釋放 |
| CSS/DOM | `EntranceOverlay.tsx`／`WireLayer.tsx`／`ApprovalPanel.tsx`／`NodeToolbar.tsx` | 入場 stagger、接線流動、核准閘門展開、工具列 hover／click／觸控回饋；**不是 GSAP** |
| 降級 | `REDUCED_MOTION`／`?svg=1` | 不載 Three.js chunk、改 `SpaceStatic` SVG；GSAP 飛行與 3D 翻卡改靜態；閘門無位移 |

## 不使用（與本站區隔）

- 朱印（AF）、直排標籤、墨暈（ink wash）、藍染（indigo）、和紙紋理、滲／流 `data-motion` 分類
- 本站 CSS token（`var(--paper)`／`--indigo`／`--vermilion`／`--sumi`）、本站元件與字體堆疊

## 反模式（Anti-patterns）

- 等 Three.js chunk 載完才送 `ready` 或才顯示骨架（浪費首幀預算）
- 假進度條／百分比數字（與實際載入無關）
- 入場鎖輸入超過一瞬，或在慢速網路下串行等待 chunk
- 亮底使用 additive 發光，造成 SVG 降級時視覺斷層
- 手機頁籤狀態（`mobileTab`）在桌機隱藏畫布、Inspector 或 Terminal
- 核准按鈕在等待決策之外仍渲染（disabled 藍底會誤導為可按）；應收成結果列
- Inspector 標題寫死為單一節點、或跨節點保留上一輪草稿／證據
- 在畫面渲染 116 列帳戶或無上限終端 log（DOM 膨脹）

## 本站汙染檢查

- [ ] 無本站 CSS token 引用（以 `--sheet` 取代 `--paper`）
- [ ] 無本站元件引用
- [ ] 無本站字體堆疊
- [ ] 無本站 Tailwind theme 引用
- [ ] `node scripts/check-demo-isolation.mjs` 通過
