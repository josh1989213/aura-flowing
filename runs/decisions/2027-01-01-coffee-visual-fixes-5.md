# Decision：咖啡杯 Demo 第五輪視覺修正（Billboard 蒸氣、深咖啡背景、杯面文字歸位）

## 背景

第四輪粒子縮小後仍像泡泡、熱氣幾乎看不見、杯面文字出現在杯身低段且被左右截字。

根因查證：

1. 蒸氣粒子是無紋理均勻軟圓盤，邊緣規則、無絲狀紋理；近白 `#FAF5E5` 對奶油背景 `#F5F0E1→#D9DAD7` 對比約 1.06:1，升出液面即消失。
2. 杯面 `offset.x=0.5` 把畫布中心對到 Lathe 接縫側面，正面只看到文字尾段；文字在世界 y≈0.51 且落在單一剖面段被擠壓。
3. 外壁與內壁共用杯口點重疊造成滲字，sun 自陰影無 bias 在內壁形成同心環紋。

## 選項與決定

- **蒸氣：Billboard 雲霧平面（使用者裁定）**。3 張（手機 2 張）面向鏡頭 yaw 的平面，fragment 以 fbm 噪訊做連續上升絲、高度侵蝕破碎消散；GSAP 只控 density 包絡，wind/aroma 沿用既有來源做 uniform。文字避讓改 fragment 層：以 viewport 歸一化文字矩形 SDF 提高侵蝕門檻並沿切線平移採樣，使熱氣沿字緣滑走。移除 Points 體系與 `steamSizeAt`/`steamAlphaAt`/`steamPush` 純函式（含測試），避免死碼假守衛。
- **背景：方案 A 深咖啡棕（使用者裁定）**。`--stage-bg` 由 `#4A3423` 隨 p 加深至 `#241407`；熱氣近白對深底對比約 9–15:1。浮層文字、邊框與控制項改奶油色系，次文 `#D8C9AE` 對最亮端 `#4A3423` 對比實測 7.13:1、主文 `#F5F0E1` 10.20:1、蒸氣 `#FAF5E5` 對亮端 10.66:1／暗端 `#241407` 16.35:1（皆 ≥4.5）。到店紙卡維持奶油底深字（實心卡本身可讀，不隨背景翻轉）。
- **杯面文字歸位**：`offset.x=0.5→0.25` 使畫布中心對正 +Z 正面；外壁剖面在關鍵段加密內插點消除單段擠壓；主行目標世界 y≈0.85（畫布 y≈422）、副行 y≈0.72（≈494）；`measureText` 限寬 ≤410px（40% 圓周）等比縮字；內壁起點微縮避杯口重疊；`sun.shadow.bias=-0.0005`、`normalBias=0.02` 消內壁環紋。

## 影響

- `CoffeeCupScene.tsx`：蒸氣 shader 與 mesh 整段重寫、杯面 offset/剖面/限寬/陰影設定、imports 清理。
- `cupPhysics.ts` + 測試：移除 steamSizeAt/steamAlphaAt/steamPush；新增 `stageBgAt(p)` 純函式放 `progress.ts` 並附端點/單調測試。
- `App.tsx`：`--stage-bg` 改深咖啡 lerp（經 `stageBgAt`）。
- `tokens.css`：html/body 預設深底、浮層與控制項翻奶油色（紙卡維持）。
- 不動 CPU 液面物理、相機姿態、GSAP density 包絡節奏。
