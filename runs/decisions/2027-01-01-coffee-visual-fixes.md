# Decision：咖啡杯 Demo 特寫五項視覺與互動修復

## 背景

A+B+C 重寫落地後，實際特寫截圖（p≈0.42）暴露五項缺陷：
1. 照片佔位 `CupStatic` 與 3D 首幀視角／色調不一致，220ms 直接切換顯得僵硬；
2. `LATTE_FRAGMENT` 的 `citySparks`（`sin(x*42)*sin(y*38)`）與 `windowLights`（`step`/`fract` 雜湊）在特寫下呈方格「像素」，高頻 `fbm` 與 `mediump` 量化加劇碎點；
3. 方塊窗燈與高頻扭曲把橋／天際線／欄杆打散，近距俯角約 22° 使液面過扁，城市河景辨識度不足；
4. `.story-overlay` 的 `pointer-events: none` 被 `.lang-switch` / `.back-link` 繼承，且全寬特寫 `.cup-stage--closeup`（z-index 6）蓋過叠層，EN／繁／ES 無法點擊；
5. `.cup-stage` 固定在右側 42% 寬，特寫時杯體左右被欄界直接裁切。

## 選項與決定

### 佔位過場
- 選項 A：重產與 3D 首幀對齊的 `cup-static.webp`，延長交叉淡化
- **決定：選項 B（移除一般模式照片佔位）**：3D 首幀 render 完成後以 900ms `opacity` + `scale(0.985→1)` 柔和浮現，過場期間只有與 `--stage-bg` 同色的極淡呼吸；`CupStatic` 僅留給 reduced-motion 降級。消除「照片→3D」的形狀跳動。

### 液體與城市倒影
- 選項 A：簡化剪影、提高對比，維持罐頭式方塊
- **決定：選項 B（寫意平滑倒影）**：shader 精度升 `highp`（含 `mediump` fallback）；刪 `fbm`、`citySparks`、`windowLights` 雜湊與 `mod` 欄杆；改低頻連續水波剪力＋`smoothstep` 抗鋸齒 SDF；橋＋拱、5–7 棟高低天際線、8–10 根可數欄杆、柔和垂直暖光漸層取代方格窗燈。零貼圖、零新增 draw call，去除高頻反而降低 ALU。

### 特寫鏡頭
- **決定**：先寫 failing test 要求液面俯角 ≥ 30° 與 z ≥ 3.4，再調 `CLOSEUP_DESKTOP` / `CLOSEUP_MOBILE` 至約 `y: 3.3–3.6, z: 3.2–3.6`，讓完整杯口與城市剪影居中可辨。

### 跨欄與文字
- 選項 A：保留左欄詩句，只讓杯本體偏移越界
- **決定：選項 B（全寬 canvas + 特寫詩句淡出）**：由 `--closeup`（0–1）連續插值 `.cup-stage` 的 `left`/`width` 至 100% 寬，杯由右欄飄向中央、不再裁切；左欄詩句由 `closeupStoryOpacity(closeup)` 淡出，退場再淡入；`p>=0.92` 到店紙卡不受影響。

### i18n 點擊
- **決定**：將 `.lang-switch` 與 `.back-link` 移出 `.story-overlay`，改掛 `App` 底下 `z-index: 10` 的 `.demo-controls`（自身 `pointer-events: none`，子元素 `pointer-events: auto`），並在兩控制項直接補 `pointer-events: auto` 雙重保險；≥44px 熱區與 focus outline 不變。

## 影響

- 修改 `src/App.tsx`、`src/components/StoryOverlay.tsx`、`src/scene/CoffeeCupScene.tsx`、
  `src/scene/cameraPose.ts`、`cameraPose.test.ts`、`src/styles/tokens.css`；
  更新 `specs/022-coffee-cup-reflection/tasks.md`。
- 一般模式不再請求 `cup-static.webp`（reduced-motion 仍用），關鍵路徑更輕；
  `ResizeObserver` 已接 `camera.aspect`，舞台擴張時不需重建 renderer。
- 驗證：demo typecheck/test/build、专案 gates、375/768/1024/1440 視覺回歸與
  p=0.42 實測 i18n 三語切換；不 commit/push/deploy（`.cursor/rules/052`）。
