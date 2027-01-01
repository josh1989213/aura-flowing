# Decision：咖啡杯 Demo 第十三輪（鳥翅展開、燈光不全滅、文案去風、搖桿長推轉杯）

## 背景

使用者回報：(1) 棲鳥飛起時感覺沒先打開翅膀；(2) 建築燈光有一秒會全滅；(3) 搖桿文案與風無關，應改「搖晃一下杯子」類並同步相關詩句；(4) 想要杯子能被左右旋轉。

查證根因：
- 鳥翼只是一小塊貼背色塊，起飛直接小幅 rotation 扇動，沒有展開段，遠看只是平移。
- 波浪 effect 以 `opacity:0` 起跳把全部窗燈先壓暗再 stagger 點亮，即一秒全滅；開關燈窗 brightness 0.2 亦加重熄滅感。
- `affordanceHint` 與 16:20、16:40 段落仍寫「護住/遮風/shield the wind」，與現行搖晃杯子看倒影不符。
- `CoffeeCupScene` 只套傾杯 rotation.x/z（±2.5°），rotation.y 未接線。

## 選項與決定

- **鳥先展開再飛**：翅膀換展開型大翅（肩部 (0,-10) 向左上），靜止預旋 +52° 貼背；起飛 0.18s 展開回 0° 後才啟動扇翅（−18°↔12°），落地/出畫回 +52°。樞軸改 `100% 100%`（肩部）。
- **燈光不全滅**：波浪只動 scale（0.45→1）、結束 clearProps transform，不再寫 opacity；開關燈窗熄滅點軟化為單點 brightness 0.45；CSS 保底公式與每窗呼吸不動。
- **文案三語改稿＋旋轉說明（使用者追加要求）**：hint＝「搖晃杯子，推左或右到底停住轉動杯身」；16:20 guide 改為搖晃看橋影；16:40 line 改「杯子輕晃，橋影也跟著搖」、guide 寫明「左右推到底停住，杯子會慢慢轉；放開回到正面。輕點搖晃，香氣冒起來。」en/es 同義定稿見下：en hint「Push left or right and hold to turn the cup」，guide「Push the stick fully left or right and hold — the cup turns slowly; let go to face front again. Tap to stir the aroma.」；es hint「Empuja a izquierda o derecha y mantén para girar la taza」。
- **原搖桿長推 yaw（使用者裁定，不加第二顆）**：以原始 stick 判斷推邊（|x|≥0.8 且 |x|≥|y|×1.5）滿 1000ms 後送 setYawInput(±1)，放開送 0；scene 以 stepYaw 積分（30°/s、夾制 ±80°、回正 20°/s）、rotation.order=YXZ。短推 <1 秒維持原傾杯手感。

## 影響

- `RiverbankBackdrop.tsx`：鳥翼路徑與靜止預旋。
- `App.tsx`：起飛展開段＋stopFlap 回休止角；波浪只動 scale。
- `tokens.css`：開關燈窗 keyframes 軟化。
- `i18n/locales/{zh-TW,en,es}.json`：hint、16:20 guide、16:40 line/guide。
- `cupPhysics.ts`：新增 yawInputForStick / stepYaw 純函式＋單測；`CoffeeCupScene.tsx` 加 setYawInput 與 yaw 積分；`CupAffordance.tsx` 加推邊停留判定。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十三輪 T-094–T-098。
- 不動：`progress.ts`、其餘互動邏輯。
