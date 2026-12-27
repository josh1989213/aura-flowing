# Decision：首頁「五筆落款」自我介紹段落

## 背景

使用者希望在首頁加入一段自我介紹，提供一支 2 秒、本人比 YA 的肖像影片，
故事素材為「1989 年生、水瓶座、資訊工程系畢業、全端工程、React / React Native /
GSAP / three.js / JavaScript、把網站當作畫布」。後續補充三項要求：

1. 影片要移除音軌並最優化。
2. 加入「AI 時代為什麼還需要我」的論點：因為十幾年經驗更知道怎麼做，
   加上水瓶座跳脫框架的創意思維，能做出別人複製不來、只屬於客戶的寶貝網站。
3. 資工／全端只提「有經驗」與「程式的底子」，AURA FLOWING 對外不再強調全端，
   也不碰客戶資料庫，專注在藝術、互動這類事情。

## 選項與決定

- 影片互動：
  - 選項 A：拖曳影片逐幀 scrub（如前一支 2.8MB 展示片的做法）
  - 選項 B：集滿五筆後小遊戲化解鎖影片
  - 選項 C：捲動推進影片並 pin
  - **決定**：「五筆落款」— 五筆可點／tap／鍵盤累積，五筆全開時
    2 秒肖像播一次作落款，可手動重播。理由：2 秒比 YA 肖像沒有時間軸變化可探索，
    scrub 只會像抖動照片；「一次落款」呼應首頁 CTA 墨聚成朱印、最後蓋下的既有動作，
    且比 loop 更有分量。捨棄小遊戲化（稀釋 `MASTER.md` 沉靜氣質）與 pin
    （避開 `UX-027`「首頁唯一釘住例外」）。
- AI 時代立場：
  - **決定**：方案 A「AI 是畫具，我是畫師」當五筆之前的引子，
    強化「十幾年寫程式經驗 → 知道哪一筆該留白、哪個互動值得做、哪裡該停手」
    與「水瓶座不照牌理出牌 → 別人複製不來、只屬於你的寶貝網站」。
    英文版把「寶貝」譯為 *a one-of-a-kind site that could only be yours*，不直譯 *baby*。
- 個人資歷 vs. 工作室定位：
  - **決定**：主文案拿掉「全端工程師」，改為「資訊工程系畢業，寫了十幾年程式」；
    第 04 筆改「十年的經驗」，第 03 筆改「程式的底子」。明定界線：
    AURA FLOWING 對外不強調全端、不碰客戶資料庫或後端系統，
    專注藝術、動效與互動前端（與 `Capabilities` 一致）。
- 影片處理：
  - **決定**：`-an` 徹底移除 `mp4a` 音軌（不只是播放器 `muted`），
    並以 `libx264 / crf 30 / preset slow / yuv420p / scale=720:-2 / +faststart`
    最優化，保留完整 2 秒。產出 `content/media/maker-portrait.mp4`（< 400 KB、
    無 `mp4a`）與末幀 `maker-portrait.webp`（< 60 KB）當 poster／reduced-motion 靜態幀。
    影片不上 Settings collection，不觸發 Payload schema／D1 遷移；
    由 `sync-core.ts` 的 `media()` 上傳至 R2，元件引用 `/api/media/file/maker-portrait.*`。
- 呈現語言：
  - **決定**：完全沿用既有裝置（12 欄格線、左 5 欄肖像窗、右 7 欄定義列表、
    1px 線、藍反轉、直排標籤 `VerticalLabel`、零圓角零陰影），
    不碰朱色白名單，每視窗 ≤ 2 個動畫元素，`prefers-reduced-motion` 全攤開。

## 影響

- `design-system/pages/home.md`：在「服務理念」後插入 `02 / The Maker`，
  其餘區段 02–06 順延為 03–07，補上定位界線與 `內容來源` 表格。
- `design-system/DECISIONS.md`：新增 `UX-030`（2 秒肖像＝落款一次播放，不 loop／不 scrub）。
- `apps/web/messages/zh-TW.json`、`apps/web/messages/en.json`：新增 `home.maker*` 雙語文案。
- 新增 `apps/web/components/home/MakerSignature.tsx` 與 `MakerSignature.test.tsx`。
- `apps/web/app/(frontend)/[locale]/(site)/page.tsx`：插入新段並重編區段編號。
- `content/media/maker-portrait.mp4`、`content/media/maker-portrait.webp`：新增媒體檔，
  不新增 Payload 欄位。
