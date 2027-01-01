# Decision：咖啡杯 Demo 第十一輪（手機渡輪、Hover 驚鳥、窗燈恆亮）

## 背景

使用者回報：(1) 手機畫面看不到渡輪；(2) 棲鳥光圈奇怪，改 Hover 驚鳥，行動裝置維持好點的觸發；(3) 建築燈光前幾秒亮、中間最亮、之後全暗，捲回最上仍全暗，應恆亮僅隨捲動改變亮度。

查證根因：
- 渡輪在 ≤767px 被 `tokens.css` 明確 `display:none`，且 `App.tsx startAmbient()` 直接 return，屬刻意關閉而非畫錯。
- 鳥光圈為第十輪 `.riverbank-bird-halo` 暖黃橢圓；且背圖層 `pointer-events:none`，Hover 到不了鳥。
- 窗燈在 `glow<0.05` 時做 `opacity:0` 淡出，effect 依賴 `[p]`，捲動 cleanup `kill()` 未完成 tween，`clearProps` 未執行，inline opacity:0 卡死蓋過 CSS 保底，捲到哪都不恢復。

## 選項與決定

- **手機渡輪歸位**：只解除渡輪的手機隱藏（霧帶維持隱藏），手機也啟動橫越（放慢約 36s），375 slice 裁切下船體仍在河面帶可見。
- **鳥去光圈、Hover 整群飛**：刪 halo 橢圓；鳥加透明命中矩形熱區，圖層 `pointer-events:none` 下僅命中形狀接事件。桌面 `(pointer:fine)` Hover 任一隻整群 `scareBirds` 往右飛，2.5s 守衛防連環。手機保留點任意處＋滑入自動飛（使用者裁定：不要求精確點鳥）。
- **窗燈恆亮**：CSS 改 `calc(0.30 + glow*0.62)`（兩端 0.30、中段 0.92；倒影 `0.10 + glow*0.35`），shader 鐘形不動；波浪 effect 刪淡出到 0 分支，離開亮帶僅重置旗標並清 inline；所有 cleanup 一律 `clearProps`，杜絕卡死亮度。

## 影響

- `App.tsx`：手機渡輪啟動、Hover 監聽 effect、波浪刪淡出＋cleanup 清 inline、閃爍 base 對齊新公式。
- `RiverbankBackdrop.tsx`：刪 halo、加 `riverbank-bird-hit` 命中矩形。
- `tokens.css`：手機解除渡輪隱藏、刪 halo 規則、鳥命中樣式、窗燈恆亮公式。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十一輪 T-086–T-089。
- 不動：`CoffeeCupScene.tsx`、`cupPhysics.ts`、`progress.ts`；本輪無新純函式，不加單測。
