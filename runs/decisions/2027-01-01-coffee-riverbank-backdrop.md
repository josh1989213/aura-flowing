# Decision：咖啡杯 Demo 第七輪（河岸露台中遠景、Tier 1+2+3 互動）

## 背景

第六輪後畫面只有近景咖啡杯與深咖啡底色，中遠景空白單調。使用者裁定「方案一＋三混合」：方案一為河岸露台（河＋對岸城市），方案三為紙雕剪影（欄杆＋橋拱）；遠景輪廓對齊拉花 shader 的城市倒影，形成「杯中倒影＝眼前河岸」。另裁定優先思考效能／效果平衡與移動裝置表現，並追加 GSAP＋three.js 互動層級盤點，選定 Tier 1+2+3（DOM/GSAP 面），Tier 4 three.js 面延後。

## 選項與決定

- **圖層載體：DOM SVG 而非 three.js／獨立 canvas**。三候選中，three.js mesh 會新增 draw call 且透明 canvas 與 DOM 底色交界需第二校準點；獨立 2D canvas 多一個 render context；DOM SVG 為靜態剪影＋transform/opacity 交 compositor，成本最低且 `VisitMap` 已有同模式先例（`StoryOverlay.tsx`）。
- **視差管道：借既有量化 rAF**。`App.tsx` 唯一 p 驅動寫入點順帶直寫 `--parallax-far`（慢速阻尼 0.035、雙遲滯）、`--parallax-mid`（現行 0.07）、`--city-glow`（同源 `cityReflectionAmount(p)`）、`--backdrop-dim`；不新增手寫 rAF、不引入 ScrollTrigger，量化門檻 0.004 不變。
- **互動 Tier 1（p 驅動）**：雙遲滯視差（遠慢中快、靜止定格）；窗燈首次跨入點亮區間以 GSAP `stagger from center` 波浪亮起、逆行淡出不重播、事後偶發短促 flicker。
- **互動 Tier 2（事件驅動）**：指標以 `gsap.quickTo` 驅動雙層反向遲滯視差（遠 8px／中 18px），手機改既有 DeviceOrientation 向量（無權限停用、量級減半）；tap 喚香同時觸發棲鳥驚起畫弧落棲（約 2.4s、`overwrite:auto` 不堆疊、來回交替落點）。鳥群置於遠景層橋面棲木，使行動版單層降級時仍可見。
- **互動 Tier 3（環境）**：渡輪緩慢橫越河面（約 28s 往返、尾燈緩呼吸）、霧帶極慢橫移（約 40s、寬度超出畫面不露邊、與渡輪錯相位）。霧帶為本輪唯一常駐循環元素，動作元素計數：蒸氣以 shader 計、杯群組為操作驅動、鳥群為暫態事件，故霧帶定位環境氛圍並明列於此。
- **Tier 4 three.js 面不做**：場景遠景平面＋fog、微塵粒子、場景風擺、拉花窗光連動 uniform 本輪不採用（交界校準與資料模型擴張超出收益）；日後升級路徑為遠景 SVG 輪廓轉 CanvasTexture 貼入場景。
- **行動版（≤767px）單層降級**：隱藏中景欄杆，遠景錨下（地平線下移）、整層 opacity 約 0.55；渡輪與霧帶停用（常駐元素只留蒸氣）；orientation 視差減半；tap 驚鳥、窗燈波浪、雙遲滯保留（事件／p 驅動）。平板（768–1023px）雙層保留、中景 opacity 0.8。
- **reduced-motion**：圖層直接隱藏（`display:none`）——靜態模式下 `.cup-stage` 改相對定位流量，fixed 圖層會浮蓋文字流；互動全停（不建 quickTo、不驚鳥、渡輪霧帶不啟動、窗燈不波浪），門控與既有 `prefersReducedMotion` 一致。

## 影響

- 新增 `apps/demos/coffee-roastery/src/components/RiverbankBackdrop.tsx`（遠景河岸天際線＋窗燈批次＋渡輪＋霧帶＋棲鳥、中景欄杆橋拱 SVG，`aria-hidden`）。
- `App.tsx`：渲染 z2 圖層、量化區塊補四支 CSS 變數與慢速雙遲滯值、GSAP quickTo 指標/orientation 視差、tap 驚鳥、窗燈波浪、渡輪霧帶 timeline（unmount／reducedMotion 切換時 kill）。
- `scene/progress.ts`：新增 `backdropDimAt`、`parallaxOffsets` 純函式＋測試。
- `styles/tokens.css`：`.riverbank-backdrop` z2 堆疊、圖層 transform/opacity、768/767 響應式與 reduced-motion 隱藏。
- `specs/022-coffee-cup-reflection/tasks.md`：補第七輪 T-064–T-070。
- 不動：`CoffeeCupScene.tsx` three.js 場景、拉花 shader、相機姿態、熱氣 shader。
