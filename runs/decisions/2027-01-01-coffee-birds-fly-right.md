# Decision：咖啡杯 Demo 第九輪（棲鳥朝畫面右邊飛）

## 背景

第八輪後使用者認為畫面有趣，希望幾隻鳥飛起來往畫面右邊飛。現行驚鳥為左右來回交替落棲（左棲位 ↔ 右落點），且鳥形為靜態側影、飛行時無扇翅動作。

## 選項與決定

- **單向右飛兩段式循環**：第 1 次 tap 鳥群由左棲位往右飛、落到右側欄杆（既有落點 x1140+i×32、y574）；第 2 次 tap 由右棲位繼續往右飛出右緣淡出，隨後重置回左棲位淡入停棲。tap 可無限重複，每次起飛方向皆向右，消除原來回交替中向左飛的段落。
- **stagger 起飛**：5 隻鳥由左至右依序間隔 0.1s 起飛，每隻飛行以兩段 timeline（起飛上升→滑翔落棲／出畫），弧頂比起點高約 140px，路徑在杯身後方（z2 圖層，杯 z3 自然遮擋），不改 z-index。
- **扇翅**：鳥形新增 `riverbank-bird-wing` 翅膀 path，以身體中段為樞軸，飛行期間 GSAP `rotation` -18°↔10°、0.18s yoyo 擺動，落地／出畫時 kill 並歸零；靜止停棲時翅膀貼回身體。採 rotation 為主、若定位不穩退 scaleY 的路徑在本輪以 rotation 實作並經型別／建置驗證。
- **觸發與降級不變**：仍由 tap 喚香觸發；reduced-motion 不飛；行動版同路徑（slice 裁切提早出畫、fade 以 x 為準）；無新 rAF、扇翅僅飛行期間計一個暫態動畫元素。

## 影響

- `RiverbankBackdrop.tsx`：`Bird` 新增翅膀 path，其餘鳥形不動。
- `App.tsx`：`scareBirds` 改兩段式右飛循環＋扇翅 tween＋出畫重置；全域 cleanup 涵蓋翅膀元素。
- `specs/022-coffee-cup-reflection/tasks.md`：補第九輪 T-077–T-080。
- 不動：`CoffeeCupScene.tsx`、`tokens.css`、`progress.ts`、其餘互動邏輯。
