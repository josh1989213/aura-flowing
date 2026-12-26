# Decision：行動版建築事務所大樓改用 3D 場景（Mobile Tower 3D）

## 背景

`runs/decisions/2026-12-25-architecture-tower-background.md` 與
`specs/002-demo-repertoire/architecture-studio/uiux-spec.md` 原本規定
「視窗 < 768px 或 `prefers-reduced-motion: reduce` → `TowerStatic` SVG，不載入 three.js」，
所以 [TowerBackdrop.tsx](../../apps/demos/architecture-studio/src/scene/TowerBackdrop.tsx)
的 `wide = window.matchMedia('(min-width: 768px)').matches` 讓手機永遠不執行
`TowerScene`：沒有真實光影，也沒有捲動帶動的太陽／鏡頭移動。

使用者在行動裝置上比對本機與正式站後明確表示：本地應有的大樓光影與鏡頭移動，
正式版沒有，並要求行動版也呈現 3D 光影與鏡頭移動。

## 選項與決定

- **選項 A**：維持手機 `TowerStatic` SVG，只重新部署正式站 worker。
  捨棄：此選項無法提供手機光影與鏡頭移動，不符合使用者期望。
- **選項 B（決定）**：行動版也渲染 `TowerScene`（three.js），僅以
  `prefers-reduced-motion: reduce` 作為降級條件；手機沿用 AGENTS.md 4.2 的
  `setPixelRatio(Math.min(devicePixelRatio, 1.5))`，並在 `TowerScene` 內
  以 `mobile` 分支調整相機與大樓位置（大樓置中偏底、不貼右被截斷），
  關掉-antialias、維持 `renderer.dispose()` + `cancelAnimationFrame()` + `ro.disconnect()`。

## 影響

- 行動版（非 reduced-motion）進入 `/demos/architecture-studio/` 時會下載
  `three.module-*.js`（約 753 KB，gzip 193 KB）；只該獨立 demo 載入，不影響主站首頁。
- `TowerStatic` 仍作為 `prefers-reduced-motion: reduce` 的降級，不載入 three.js。
- 取代 [2026-12-25-architecture-tower-background.md](2026-12-25-architecture-tower-background.md)
  中「手機與 reduced-motion 顯示靜態構圖」的條款。
- 同步更新 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md` 與
  `specs/017-architecture-tower-scene/plan.md` 的降級／資料流描述。
