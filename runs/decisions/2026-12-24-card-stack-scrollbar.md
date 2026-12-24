# Decision：Card Stack 3D 改為垂直捲軸 bar 與均速預覽

## 背景

上一輪把 `card-stack` 做成游標水平追隨：展牆 hover 一進去就依 x 座標跳段，
文章舞台也是 `pointermove` 直接映射到 0..1，導致：
- 展牆只見一兩張卡飛走，看不出五張堆疊抽取；
- 文章舞台滑鼠移入就跳到第 3 張，前兩張已被 `opacity: 0.2` 抽走；
- 卡片是深色底加技術標籤（`perspective: 1200px` 等），讀起來像程式碼外漏，
  與封面的和紙色五張中央朱印卡不一致。

## 選項與決定

- 選項 A：保留水平游標追隨，只調慢 lerp。
- 選項 B：重建五張和紙色中央朱印卡；展牆改均速時間軸抽走 1–2 張；
  文章舞台改右側一條模擬瀏覽器捲軸的垂直靛藍 bar，上下拖拉抽卡／回卡。
- 選項 C：回到 ScrollTrigger 捲動钉住。

**決定**：選項 B。展牆均速 3 秒走 `0 → 0.45`（1.8 段），停住不跳；
文章舞台用 `progressFromVertical` 映射拖曳 y，`draw(progress)` 對稱可回捲；
卡片外觀比照 `make-cover.mjs` 的 `deckLayers`（和紙底、中央大朱印 01–05）。

## 影響

- `apps/web/lib/motion/card-stack.ts`：`progressFromPointer` 改
  `progressFromVertical`，新增 `PREVIEW_MAX_PROGRESS` 與 `previewProgress`。
- `apps/web/components/inspiration/demos/CardStack3D.tsx`：三模式改寫。
- `content/inspirations/card-stack-3d.md`、`design-system/pages/inspiration.md`、
  `design-system/DECISIONS.md`（UX-030）、
  `.cursor/rules/050-inspiration-authoring.mdc`、`specs/016-inspiration-interactive-stage/`。
