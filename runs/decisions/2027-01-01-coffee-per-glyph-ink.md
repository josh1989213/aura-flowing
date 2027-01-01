# Decision：咖啡杯 Demo 第十七輪（只有壓到杯子的字變色，逐字）

## 背景

使用者回報第十六輪整段換色不符需求：特寫時整塊詩句（主句/guide/軸標/免責聲明）一律換深墨，連完全沒壓到杯子、位在深色建築背景上的字也變黑，反而看不見（截圖 16:00 左側段、16:10 右側段）。使用者裁定改為逐字粒度：「只有文字跟杯子重疊時的文字變色」。

根因：第十六輪以 `storyOverlapsCup(closeup > 0.5)` 對整個 `.story-overlay__inner` 加 class，四層字全換 `--on-cup` 深墨；未壓到杯子、落在深底上的字對比歸零。

## 選項與決定

- **逐字變色（使用者選定）**：詩句五層字串拆成逐字 span（CJK 逐字、拉丁語系逐詞＋逐標點，空白轉 NBSP 防塌陷），每個 span 以其 `getBoundingClientRect()` 與杯身螢幕多邊形相交判定，只有相交的字加 `story-char--on-cup` 換深墨，其餘維持原米白。
- **投影純函式進 `cameraPose.ts`**：`cupScreenPolygon(p, w, h)` 以 `CoffeeCupScene` 相同公式（`cameraPose(p, false, aspect)`、`lookAt(CUP_CENTER_X, lookY-0.15, 0)`、`FIT_FOV_Y=38` 透視投影）把杯身取樣環（依 outerProfile 半徑於各高度取 16 點）與杯耳極點投影到 CSS px 後求凸包；`rectIntersectsPolygon(rect, poly)` 以角點包含＋頂點包含＋邊相交判定，涵蓋跨界半壓字（整字變深）。
- **忽略傾杯與 yaw**：杯身為繞 Y 軸對稱 Lathe，yaw 不改杯身輪廓（僅杯耳方位改變，凸包以杯耳極點靜態包含最寬範圍，判定取保守）；傾杯上限 ±2.5° 的位移小於一個字寬，誤判僅可能發生在杯緣正上方的單字，視覺上可接受且不另建模。
- **移除第十六輪整段換色**：刪 `storyOverlapsCup` 與其單測、`StoryOverlay` 的 over-cup class、`tokens.css` 的 `.story-overlay__inner--over-cup` 規則（含 opacity 覆寫）；`--on-cup` token 保留，改由 `.story-char--on-cup` 使用。`--story-opacity` 與 `--closeup-text-scale` 行為不動。
- **捨棄逐像素 blend**：`mix-blend-mode` 逐像素反色在咖啡橘面上會翻成藍灰色、與暖棕色系衝突，且需求外段落也會被改色；雙層文字＋動態裁切貼合杯身輪廓成本與風險皆高於逐字判定。

## 影響

- `cameraPose.ts`：新增 `cupScreenPolygon`、`rectIntersectsPolygon`；移除 `storyOverlapsCup`。`cameraPose.test.ts` 同步單測。
- `StoryOverlay.tsx`：五層字串逐字/逐詞拆分（`story-char` span）、`useLayoutEffect` 量測判定並直接 toggle class（不進 React state）、resize 重測；移除 over-cup 接線。
- `tokens.css`：刪 over-cup 規則段；新增 `.story-char` transition 與 `.story-char--on-cup` 換色。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十七輪 T-110–T-114。
- 不動：杯身/液面/拉花 shader、相機軌跡、控制列、文案內容、`--on-cup` 色值、reduced-motion 行為（p=0 多邊形不在文字區，結果全原色）。
