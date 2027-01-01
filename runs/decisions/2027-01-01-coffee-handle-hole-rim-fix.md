# Decision：咖啡杯 Demo 第十八輪（杯耳孔洞與杯口邊界字誤判修正）

## 背景

使用者截圖回報 16:50 段兩處看不到：(1) 杯耳處「怎麼訂位。」幾乎看不到，問有其他顏色或替代方案；(2) 詩句「只剩一圈」也看不到、與背影重疊。查證第十七輪逐字判定有兩個幾何誤判來源，皆非顏色本身：

- **杯耳孔洞被填滿**：`cupScreenPolygon` 把杯耳極點加入凸包求輪廓（`cameraPose.ts` 第十七輪），凸包把杯耳圓環的鏤空孔洞（透出深色背影）也包進多邊形，孔洞裡的字被誤判壓杯、換深墨 `#160B03`，黑字壓深底自然看不見。
- **杯口邊界誤判**：凸包頂邊是杯口後緣弧最高點的弦線，且判定是「字元整矩形與多邊形相交」（em 行高框遠高於實際墨跡）；「只剩一圈」墨跡其實在杯口上方、落在深色背影與白霧上，卻因矩形底邊碰到多邊形頂邊而變深，與背影重疊消失。

## 選項與決定

- **幾何精修（使用者選定）**：`cupScreenPolygon` 改回傳雙多邊形 `{ body, handle }`：
  - body 為杯身真實凹輪廓（非凸包）：杯底前緣弧＋左右側影＋杯口背緣弧，咖啡面包含在內；
  - handle 為杯耳管狀 ribbon：以 `CoffeeCupScene` 的 CatmullRom 控制點（`(0.98,1.12,0)`→`(1.42,1.16,0)`→`(1.52,0.78,0)`→`(1.34,0.45,0)`→`(0.90,0.42,0)`，TubeGeometry 半徑 0.075）純函式取樣、投影後依切線法線 ±螢幕半徑展開，鏤空孔洞在多邊形外；
  - 判定改「字元矩形中心點落在任一多邊形內才變深墨」純函式 `rectCenterInsidePolygons`，取代整矩形相交判定（跨杯緣字以中心決定取捨，無半字黑白）；移除 `convexHull`、`CUP_HANDLE_EXTREMES`、`rectIntersectsPolygon` 與邊相交輔助函式。
- **顏色維持 `--on-cup` 深墨（使用者選定）**：真正壓到白瓷/咖啡面的字用 `#160B03` 對比最高；`tokens.css` 與 `.story-char--on-cup` 不動。
- **捨棄純換色/光暈**：孔洞與杯口上方根本無杯子，換色或加描邊只會讓誤判字在深底上以錯誤顏色呈現，治標不治本，且違反「其他時間不需要變色」。
- yaw/傾杯忽略理由同第十七輪（杯身對稱、傾杯 ±2.5°、杯耳以靜態控制點涵蓋）。

## 影響

- `cameraPose.ts`：`cupScreenPolygon` 回傳型別改為 `CupScreenPolygons`；新增凹輪廓建構、杯耳 CatmullRom ribbon、`rectCenterInsidePolygons`；刪除凸包與相交判定。`cameraPose.test.ts` 同步單測（雙多邊形非空落 viewport 內、孔洞中心判外、中心三態、退化回 false）。
- `StoryOverlay.tsx`：量測改以字元中心點判定 toggle `story-char--on-cup`；逐字拆分、resize、reduced-motion 行為不變。
- `specs/022-coffee-cup-reflection/tasks.md`：補第十八輪 T-115–T-118。
- 不動：`tokens.css` 色值、文案內容、相機軌跡、杯身/杯耳 mesh 與 shader、`CoffeeCupScene.tsx`（僅引用其杯耳控制點常數）。
