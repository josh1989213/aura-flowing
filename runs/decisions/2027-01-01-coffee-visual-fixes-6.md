# Decision：咖啡杯 Demo 第六輪修正（熱氣柔化繞流、杯字置中、H1 店名蒸氣凝字）

## 背景

第五輪後使用者回報三個問題：

1. 熱氣碰撞文字效果像被劃破割裂。
2. 杯上文字太靠右。
3. 原本想用杯面店名代替頁面店名，但效果不好，改回頁面放 H1 店名，並要求給 GSAP 動效方案。

## 選項與決定

- **熱氣避讓柔化（`CoffeeCupScene.tsx` STEAM_FRAGMENT）**：根因是直角 `sdBoxRect` + 近階梯 smoothstep + 墊高門檻造成 alpha 硬崖，且最近邊硬選軸使角落切線翻 90°。決定改圓角 SDF、寬羽化 `smoothstep(-0.04, 0.18, sd)` 以 influence² 為權重、侵蝕改 alpha 末端乘法衰減 `(1.0-0.88*influence²)`（門檻僅保留 ≤0.08 輔助）、法向改由最近點差值連續推導並朝上取向、切線平移改循環相位 `sin(uTime*0.7+uSeed)`，順帶加寬 pillar 邊緣 smoothstep。
- **杯字置中**：相機 `x=0` 但 `lookAt(CUP_CENTER_X=0.25)` 造成約 2.4°–4° 視線偏角，文字中心假設正對 +Z 而偏右。決定以最小改動相位校正 `cupTexture.offset.x 0.25→0.243`，不動相機（避免把手出框與圖框測試變動）。
- **H1 店名（使用者裁定 A 蒸氣凝字）**：新增左上角固定品牌標 `<h1 class="brand-mark">Esquerra del Riu</h1>`，逐字 span 以 GSAP timeline stagger 由模糊上漂凝聚（`blur(8px)→0`、`y:-12→0`、`scale:1.12→1`），呼應杯口熱氣；`reduced-motion` 時直接顯示。到店卡既有 `h1.visit-card__title` 降為 `<p>` 確保全頁單一 h1；`document.title` 改只用 `dict.title` 消除「Esquerra del Riu — Esquerra del Riu」重複。使用者另裁定杯面店名保留並校正，故與 H1 並存。

## 影響

- `CoffeeCupScene.tsx`：STEAM_FRAGMENT 避讓段重寫、pillar 柔邊、cupTexture offset 相位。
- `App.tsx`：品牌標 h1、GSAP 凝字 timeline（cleanup kill）、title 修正。
- `StoryOverlay.tsx`：到店卡標題 h1→p。
- `tokens.css`：`.brand-mark` 定位/字型/響應式。
- 不動：相機姿態、GSAP density 包絡、文字量測、杯型剖面。
