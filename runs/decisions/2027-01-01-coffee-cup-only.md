# Decision：咖啡杯獨白 — 清空 2D 舞台，改以單一 3D 咖啡杯承載河畔敘事

## 背景

2026-12-29 落地的 `coffee-roastery`（`runs/decisions/2026-12-29-coffee-riverside-demo.md`）
以「報紙翻頁 + CSS 河岸分層背景 + 9×9 平面木桌 + 3D 咖啡杯」組成。
實際截圖驗收後，木桌被指出本質是貼了程序木紋的零厚度平面（`PlaneGeometry(9,9)`，
`bumpScale: 0.025`、`opacity: 0.92`），河景是 CSS 漸層與偽元素，整頁視覺
「像貼圖而非沉浸式河岸咖啡店」；3D 咖啡杯也因假環境對比而顯得塑膠感。
曾評估改拍實拍影片（河岸＋真實咖啡杯）當背景，但會犧牲杯身即時互動，
且 3 秒 loop 接縫、四寬度裁切、影片頻寬與虛構店家授權成本都高。

## 選項與決定

### 視覺主體
- 選項 A：實拍 3 秒（後改 8–12 秒）河岸＋咖啡影片當全屏背景，3D 杯退場
- 選項 B：實拍空景影片＋保留 3D 杯以 ShadowMaterial 接影混搭
- 選項 C：清空報紙、河景、木桌，只留唯一 3D 咖啡杯在純色標本式舞台，
  以杯中圖案與文字承載「城市河畔」
- **決定：選項 C**。理由是使用者明確表示「還是覺得那杯很假」，且希望
  「緩慢、優雅、清閒」的節奏；唯一主體消除假環境的對照，載入成本最低
  （刪掉兩張木紋貼圖與 entire 2D 分層），也保留杯子可玩的物理互動。

### 敘事與互動（A + B + C-lite）
- **A 骨架《冷掉之前》**：9–10 段短詩、15:30→17:00 每 10 分鐘一拍，
  滾動進度 `p` 由 600–800svh 長軌道＋低阻尼（0.06–0.08/幀）推動，
  段落中段 plateau，只有呼吸傾斜與蒸氣在動。
- **B 高潮《杯中的河畔倒影》**：不以自然河流/沙洲或真實河景照片表現，
  改以杯中拉花 shader morph 成「橋＋天際線方塊＋欄杆刻痕」，
  倒影隨既有 curl/slosh 搖晃；結尾碎成窗燈奶點再隨液位淡化。
  城市感靠直線/方塊/橋等人工幾何，而非照片。
- **C-lite《擋風》**：指標移動＝河風、拖曳＝手掌護杯（shield factor
  降低蒸氣偏轉與倒影搖晃）、點按＝短暫喚香但不能逆轉結局。
  互動是全頁唯一「使用者動作」的敘事語法，不做成遊戲。

### 行銷主軸與結尾資訊
- **決定**：全頁文案圍繞「美景、咖啡、來了之後時間停止」，提煉舊文案
  既有的 `Esquerra del Riu`、巴塞隆納河岸步道、面水露台座位、「下午被拉長」
  等元素，不新增真實世界事實。
- 最後一段（p ≥ 0.92）以實心紙卡呈現虛擬地理位置、抽象 2D SVG 地圖
  （≤30KB、無外部圖磚）、假訂位電話（555 虛構號段、純文字無 `tel:`），
  配合既有 disclaimer 雙重標示為虛構。

### UI/UX 與 i18n
- 以 `/ui-ux-pro-max` 搜尋三組方向（不 `--persist`，不覆寫本站 `MASTER.md`），
  **決定 1+2 混合**：方案一〈紙上標本〉的米紙留白與 Motion 2 效能骨架
  ＋方案二〈地中海編輯〉的完整到店資訊紙卡。
  不採 glassmorphism/backdrop blur、粉紅 Accent、新字體與方案三深底反白。
- **i18n**：日語 `ja` 改為西語 `es`（巴塞隆納在西班牙），`?lang=es`；
  店名 `Esquerra del Riu` 保留加泰隆尼亞語原名。

### 效能取捨
- 保留 three.js 動態 `import('three')`、`CupStatic` 首幀占位、
  pixelRatio 桌機 2／行動 1.5、行動關 antialias、陰影 512/1024 與完整 dispose。
- 杯中城市倒影全為廉價 2D SDF，不新增貼圖、模型、粒子全景或影片下載。

## 影響

- `apps/demos/coffee-roastery/` 大多數表現層重寫；`specs/022-coffee-cup-reflection/` 承接新 plan/tasks，
  不覆寫 `specs/021-coffee-riverside-demo/` 歷史。
- 移除 `NewspaperStack.tsx`、`NewspaperStack.test.ts`、`wood-color.webp`、
  `wood-bump.png`、`scripts/bake-wood-textures.mjs`、`ja.json`；新增 `es.json`、
  `StoryOverlay.tsx`、抽象 SVG 地圖元件。
- `check:demo-isolation`、`check:demo-tsconfig`、`check:tokens` 與 demo 自身的
  typecheck/test/build 為關鍵閘門；四寬度（375/768/1024/1440）視覺回歸。
- 不進行任何 deploy；由使用者確認後下達 commit／push（`.cursor/rules/052`）。
