# Decision：咖啡杯 Demo 第三輪修正——繁體守衛、白話引導、放大下層字、杯面印字、蒸氣粒子化

## 背景

第二輪無欄位浮出版面後，使用者覆核提出五項問題：

1. zh-TW 文案混入簡體字「赶」（16:20 段），繁體版面出現簡體字形；
2. 詩句下方的軸標籤與免責聲明字級過小（0.62rem／0.64rem，特寫再縮至約 6px），幾乎不可讀；
3. 每段只有詩句與軸標籤，缺少白話引導，使用者不知能如何互動、也不知主軸（美景／咖啡／時間停止）；
4. 店名 Esquerra del Riu 在畫面上無處凸顯——杯身為純色材質，正面無任何圖案；
5. 熱氣是 3 條以 ShaderMaterial 繪製、靠 lookAt 正對鏡頭的平面 ribbon，只以 uWind 整體平移，看起來像 2D 貼圖；蒸氣穿過文字而不避讓，離開杯口後也不擴散消散。

## 選項與決定

- **繁體修正範圍**：只改「赶」→「趕」。註：16:50／17:00 的「只剩」之「只」為副詞（only），繁體本來就寫「只」，量詞「隻」用於動物，**不改**。守衛測試掃描簡體專用字集（繁簡不同形且繁體不會出現的字），「只」不在禁列。
- **白話引導**：`Segment` 新增必填欄位 `guide`，三語 10 段全覆蓋，每段一行口語引導句，穿插互動提示（往下捲、拖搖桿護杯、點杯喚香、結尾到店資訊），與詩句同進退場。
- **下層字放大**：`.story-axis` 0.62rem → 0.88rem、`.disclaimer` 0.64rem → 0.82rem、新增 `.story-guide` 1.05rem；`closeupTextScale` 由 `1 − 0.4c`（下限 0.6）改為 `1 − 0.28c`（下限 0.72），特寫時仍 ≥ 約 10px 可讀。
- **杯面印字**：以 CanvasTexture 在杯身正面印深棕 `#3B2618` 店名（Amatic SC）與一行小字；LatheGeometry 接縫在 phi=0（正面）問題以 `offset.x = 0.5` + `RepeatWrapping` 把接縫移至背面；把手保持純色材質。對位以實拍截圖校準。
- **蒸氣改粒子**：刪除 ribbon，改單一 `THREE.Points` 軟圓粒子（桌面約 140 粒、行動約 80 粒），CPU 物理步進（渦流上升、橫向漂移、生命週期淡入→長尾淡出→回收）。**GSAP 只控制參數物件的時間曲線**（濃度包絡與重生間隔取樣），不逐粒子逐幀插值——逐幀寫入 140 粒多欄位既浪費又與渲染主迴圈打架；與先前 `CupAffordance` 邀請脈衝的分工一致（GSAP 管時間軸、RAF 管連續狀態）。濃度與既有由 p 驅動的 steamAlpha 以相乘包絡，避免雙真源漂移。
- **遇文字避讓**：`App` 量測 `.story-overlay__inner` 矩形（canvas CSS 座標）寫入 `textRectRef`；粒子在螢幕空間投影後以純函式 `steamPush` 檢測：進入矩形擴張帶時沿最近邊緣向外推開，速度投影至邊緣切線並保留沿邊分量（貼邊滑行＋小幅上浮），走出範圍後恢復自由上升。手機上方安全區與桌機左右交替共用同一矩形機制，不寫死位置。螢幕推力經相機 right/up 向量轉回世界位移。
- **先寫 failing test**：`steamPush` 與消散曲線 `steamAlphaAt` 純函式測試先 RED 再 GREEN；既有蒸氣無單元測試，ribbon 的 `uWind` 斷言不存在需改寫的部分僅在場景程式碼——測試面新增上述純函式與簡體守衛、特寫下限三組。

## 影響

- 影響檔案：`apps/demos/coffee-roastery/src/i18n/*`（index 型別、三語詞典、i18n.test）、`components/StoryOverlay.tsx`、`styles/tokens.css`、`scene/cameraPose.ts` 與測試、`scene/cupPhysics.ts` 與測試、`scene/CoffeeCupScene.tsx`（杯面貼圖＋蒸氣粒子）、`App.tsx`（textRectRef 量測）。
- `Segment.guide` 為新增必填欄位，三語詞典必須同步補齊，否則型別檢查與 parity 測試失敗。
- `reduced-motion` 路徑不載入 three.js、不生成粒子，維持不變；`CupStatic` 靜態圖不在本次範圍。
- 杯面貼圖需 `document.fonts.load` Amatic SC 後建立，失敗 fallback sans-serif；貼圖須加入 dispose。
- 正式上線仍走使用者 push → Workers Builds，本決策不授權任何 deploy（052）。
