# Decision：建築事務所 demo 設計師資質段落與局部日照歸屬

## 背景

使用者要求移除 architecture-studio 的「材料庫」段落，改為「設計師資質」段落，
一位首席設計師（佐藤清十郎）與兩位專家設計師，並提供三張肖像照片，
要求轉 WebP 壓縮後放入。希望以更有創意的方式呈現，選定「日照歸屬」方案：
日出／正午／日落分別對應一位設計師，與既有大樓背景的日出→日落光影呼應。

## 選項與決定

- 日照進度來源：
  - 選項 A：全頁 `p`（背景大樓既有 `window.scrollY / maxScroll`）
  - **決定**：局部進度 `q`（設計師段自己量，不 pin、不 sway）。理由：設計師段位於
    Process 與 Contact 之間（約 70% 捲動處），若直接用全頁 `p` 只會看到日落，
    晨／午永遠不會被點亮；局部 `q` 讓三時段在段內真正走完一次。
  - 選項 C：設計師段反過來 drive 背景太陽 — 捨棄，避免耦合背景 rAF 與手動跳轉衝突。
- 行動版呈現：
  - **決定**：垂直日照帶＋可點時段尺（晨→午→昏單欄，誰靠近視窗中央照明帶誰亮起，
    頂端按鈕平滑捲至對應卡片）。理由：不 pin、總頁長不變、reduced-motion 降級乾淨；
    捨棄 sticky 舞台（手機多捲 2–3 視窗且與 `overflow: clip` 交互風險高）。
- 照片處理：
  - **決定**：sharp 轉 480×600 WebP，品質 80→70→60→50 直到 ≤80 KB／張
    （實測三張各 63.2–63.3 KB，q80），放 `src/assets/portraits/` 並以 ESM import
    載入（配合 `base: './'` 與 `build-demos.mjs` 的 dist 複製）。原始 JPEG 留桌面不入 repo；
    不進 `content/media` 以免與 CMS 媒體庫混用。
- 天空接線：
  - **決定**：`TowerScene` 以 callback 回報 `skyAt(p)` 給 `TowerBackdrop`，
    直接寫入 `.tower-backdrop` 的 `--sky-dawn/noon/dusk`，由三層 opacity 漸層混合；
    解決既有 `TowerScene.tsx` 算了權重卻無 CSS 消耗的斷線。
- 日照互斥與可視性修正（card_anchored）：
  - 背景：原 `tri(center, 0.5)` 在 `q=0.25` 讓晨／午同時 0.5（兩張恆亮），
    且桌機 `q` 以 `rect.height + innerHeight` 為分母，第三峰值落在頁尾外。
  - **決定**：`credentialIllumination` 收窄為半寬 0.35 的三角核（峰值精準 1/0，
    過渡中點 0.286），並以 TDD 鎖住「任一 q 至多一張 > 0.5」；桌機 `q` 改為
    `(0.25H - gridTop) / (gridH - 0.25H)`，把三峰值全數收進卡片可視區間，
    時段尺改 `position: sticky`、資質段補底部留白讓 third peak 在卡片仍可見時抵達；
    時段按鈕改按映射倒推目標捲動位置。

- 互動曝光與全頁宏觀縱軸（取代 card_anchored）：
  - 背景：card_anchored 在 `q=1` 時 `gridTop = -303px`，第三張卡人像已被裁掉，
    仍要捲到頁尾才亮；把聚光綁在捲動上無法根治倒數第二段落的可視性問題。
  - **決定**：卡片聚光與捲動完全解耦，改為互動曝光計 `exposureAt`＋釘選比較
    `activeCardIllumination`（桌機 hover／pointer／focus，手機 tap／拖曳，鍵盤
    方向鍵／Enter／Escape），並以 `transform: scale(...)` 區分層級；卡片不 drive
    背景大樓（避免與全頁 `p` 及縱軸游標衝突、不推翻 `TowerScene` 被動 rAF）。
    另新增 `DaylightSpine` 承接宏觀時間敘事：與 `TowerScene` 共用全頁 `p`，
    左緣 1px 縱軸＋transform 游標標示 06:00／12:00／17:30，刻度只做段落跳轉。
  - 結果：移除資質段 `padding-bottom: min(42rem, 70vh)` 與 sticky 橫向時段尺，
    頁長變短，三張卡片在視窗內皆可獨立被照亮。

## 影響

- 移除 `App.tsx` 的 Materials 區段與三語字典 `materials` / `materialItems`；
  保留 `MaterialStack.tsx`（全頁混凝土 noise 表面，非材質段落）。
- 新增 `src/components/CredentialsSection.tsx`、`src/components/DaylightSpine.tsx`、
  `src/assets/portraits/*.webp`、`src/vite-env.d.ts`，以及 `sun.ts` 的純函式
  `credentialIllumination(q)`／`activeCardIllumination`／`exposureAt`／
  `exposureAzimuth`（TDD 覆蓋）。
- 三語字典新增 `credentials`、`credentialsContent`（含三人 `portraitAlt`），
  `locales.test.ts` 的 flatten 擴充以遞迴檢查陣列內物件。
- `TowerScene.tsx` 加 `onSkyWeights` callback；`TowerBackdrop.tsx` 接管天空 CSS 變數；
  `tokens.css` 新增天空三層混合與資質段樣式。
- 同步 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`。
