# Decision：咖啡杯 Demo 第十六輪（文字壓杯時才換深色）

## 背景

使用者截圖回報：16:20 段詩句文字與杯子重疊處不清楚（米白字 `#F5F0E1` 壓在同色米白杯身、杯口與咖啡面上），要求「只要重疊的時候換色就好，其他時間不需要」。

根因：詩句層 `.story-overlay`（z-index 7）恆在杯舞台之上；特寫段落 `closeupAmount(p)` 於 p≈0.33–0.56 為 1、杯跨全寬，詩句上緣被杯口與杯身蓋住；字色米白與杯身陶瓷同色，加上特寫時 `--story-opacity` 降至 0.65，重疊段對比幾乎消失。已有現成接線可判定重疊：`cameraPose.closeupAmount(p)` 單調升降（進場 0.22–0.33、退場 0.56–0.67）。

## 選項與決定

- **門檻函式進 cameraPose**：新增純函式 `storyOverlapsCup(closeup)`（`closeup > 0.5` 為真；對應進入 p≈0.275、退出 p≈0.615），補單測（0 / 0.5 邊界 / 1 三點）。
- **只換會壓到的四層字**：重疊時 `.story-line`、`.story-guide`、`.story-axis`、`.disclaimer` 換為新增 token `--on-cup: #160B03`（demo 既有最深墨色；壓在米白杯身、咖啡面與白色拉花倒影上都可讀）。`.story-time` 與分隔線維持原色——它在版面頂端，橫線端點必然還壓在深色背景上，整塊換深色反而在該段看不見。
- **透明度回復 1**：over-cup class 內將 `.story-overlay__inner` opacity 設為 1（特寫峰值 `--story-opacity` 為 0.65，深字在亮杯面上需滿透明度才銳利）。
- **切換加過渡**：四層字色加 `transition: color 250ms var(--ease-out)`，p 阻尼緩移、門檻只跨越一次，來回捲動在門檻附近也只是 250ms 淡變，不跳色。
- **不採 `mix-blend-mode: difference`**：逐像素反色雖自動分段，但壓在咖啡面時米白字翻成藍灰色與暖棕色系衝突，且非重疊段（深背景）也改色，違反「其他時間不需要」。

## 影響

- `cameraPose.ts`：新增 `storyOverlapsCup` 純函式；`cameraPose.test.ts` 補門檻單測。
- `StoryOverlay.tsx`：依門檻附加 `story-overlay__inner--over-cup` class（visit-card 分支不套用）。
- `tokens.css`：新增 `--on-cup` token、over-cup 換色規則、四層字色 transition。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十六輪 T-106–T-109。
- 不動：杯身/液面/拉花 shader、相機軌跡、`--story-opacity` 計算、控制列、文案內容。
