# Decision：咖啡杯 Demo 第十四輪（鳥翼貼身修正、杯名回正面）

## 背景

使用者回報：(1) 鳥翅膀跟身體分離了（截圖：翅膀在鳥身左側成一條獨立豎橢圓，與身體中間有空隙）；(2) 咖啡杯上的店名不該在杯耳那一側，應該在正面。

查證根因：
- 鳥翼分離：第十三輪靜止預旋寫在 CSS（`rotate(52deg)`、`transform-box: fill-box`、`transform-origin: 100% 100%`）。展開型翅膀翅尖在左上 (-20,-22)，以 bbox 右下角為樞軸順時針 +52° 後，翅尖向量 (-20,-15) 旋到約 (-0.5,-25)——翅膀被轉到身體上方、離開背部，成一條獨立豎條。且三個來源打架：CSS transform、GSAP inline transform、`stopFlap` 的 `gsap.set(rotation:52)`。正確折疊角是 -52°（逆時針，翅尖向量 (-20,-12) 旋到約 (-22,+8)，落在尾羽方向、貼著背部）。
- 店名在杯耳側：three.js `LatheGeometry` 的 UV：`u=0` 在 +Z（正面，朝相機）、`u=0.25` 在 +X（杯耳面，handleCurve 全在 z=0、x 0.9–1.52 的 +X 側）、`u=0.5` 在背面。畫布中心是 texture u=0.5，經 `offset.x=0.243` 換算落到幾何 u≈0.5-0.243=0.257——正好杯耳面。原註解「u_geo≈0.25 = +Z 正面」寫反了。

## 選項與決定

- **鳥翼：單一真實來源的折疊**。移除 `tokens.css` 的 `.riverbank-bird-wing` 預旋規則（CSS 不再管翅膀 transform）。翅膀 `<g>` 直接寫 SVG `transform="rotate(-52 0 -10)"` 靜止折疊（樞軸＝肩部 (0,-10)，折疊後翅尖約 (-22,-2) 貼背指向尾羽、翅根在身體內不露縫）。`App.tsx scareBirds` 全程改用 `svgOrigin: '0 -10'`（取代 bbox 百分比 `transformOrigin:'100% 100%'`）：展開 `fromTo rotation -52→0`（0.18s）、扇翅 `12↔-18` 同樞軸、`stopFlap` 回 `rotation:-52`。第二次起飛 GSAP inline transform 接手、展開仍以 -52 為起點，無跳變。
- **店名回正面**：`cupTexture.offset.x` 由 `0.243` 改為 `0.49`（畫布中心落到幾何 u≈0.01，即 +Z 正面再依相機偏角 +X 方向微調 0.01，沿用原 Δu 折衷）。註解更正 UV 對位（u=0 正面／0.25 杯耳／0.5 背面）。只改 offset 一個常數：文字不鏡像（u 隨 φ 由正面向 +X 遞增、從外側看由左至右）、杯耳位置與幾何不動。

## 影響

- `RiverbankBackdrop.tsx`：翅膀 g 加 `rotate(-52 0 -10)` 屬性＋註解。
- `tokens.css`：刪除 `.riverbank-bird-wing` 預旋規則。
- `App.tsx`：展開/扇翅/stopFlap 改 `svgOrigin:'0 -10'`、折疊角 -52°。
- `CoffeeCupScene.tsx`：`offset.x` 0.243→0.49＋更正 UV 註解。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十四輪 T-099–T-102。
- 不動：鳥身路徑、其餘互動、文案、yaw 時序、任何幾何。
