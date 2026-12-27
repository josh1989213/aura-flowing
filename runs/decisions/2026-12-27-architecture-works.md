# Decision：建築事務所「精選作品」改為 6 件像素風完工建築＋方案 B 港灣式抽屜

## 背景

`apps/demos/architecture-studio` 的「精選作品」原為 `[1, 2, 3]` 三張 200px 灰色佔位方塊，
沒有圖片、沒有資料陣列、沒有互動，與「佐藤清十郎建築設計事務所」的 Concrete Brutalism
敘事（結構即美、完工量體）不符。使用者要求：增加到 6 件、六張風格各異的像素風完工建築圖、
每張底下加虛構地點與建案名稱（不限同一國）、並從三種互動方案中選定一種實作。

## 選項與決定

- 圖像生成：
  - 選項 A：外部 AI 圖像生成＋人工去背／量化（需授權確認、不可重現）
  - 選項 B：手繪 Aseprite／Piskel 後匯出 WebP（耗時、不易版本控管）
  - **決定**：選項 C — 純程式可重現腳本 `scripts/generate-works-art.mjs`，
    以 128×96 邏輯像素矩陣構成 crisp-edged SVG，再由已安裝的 `sharp` 無損轉成
    512×384 WebP（294–412 B／張，每張 12–15 色）；不新增相依套件、零版權疑慮、可重跑微調。
- 虛構命名：
  - **決定**：六案分屬六個擬人動物虛構國度（美貓國 貓力市／盟犬國 狗勾洲／
    長耳聯邦 兔原市／棕熊王國 蜜栗鎮／飛羽群島 鷹崖島／果凍共和國 碰碰港），
    延續「美貓國 貓力市／雅筑典範」的玩心但不限同一國，三語全譯。
- 互動方案（A 日光藍圖切片／B 港灣式作品抽屜／C 結構透視堆疊）：
  - **決定**：方案 B — 點選聚焦放大為主舞台，其餘 5 張 `opacity: 0.35` 退為側列，
    下方展開 `concept` 與切換控制；方向鍵／`Escape`／按鈕皆可操作，只動
    `transform`／`opacity`，同視窗動畫元素 ≤ 2，`prefers-reduced-motion` 全攤平降級。
    理由：不攔截捲動、行動版與鍵盤都直覺，且最貼合「港灣抽屜」的層次隱喻。

## 影響

- `src/i18n/locales/{en,zh-TW,ja}.json`：`worksContent` 改為 6 筆物件陣列，
  移除 `projectLabel`／`projectDescription`；`locales.test.ts` 強制三語 key 一致與 6 筆不重複。
- 新增 `src/data/works.ts`、`src/data/works-art.test.ts`、`src/data/works.test.ts`、
  `src/data/generate-works-art.d.ts`、`src/components/WorksSection.tsx`、
  `WorksSection.test.tsx`、`scripts/generate-works-art.mjs`、`src/assets/works/*.webp` (6)。
- `src/App.tsx` 移除原作品區塊改掛 `<WorksSection>`；`src/styles/tokens.css` 新增方案 B 樣式。
- `vite.config.ts` 加 `test.environment = 'jsdom'` 與 React alias，讓 RTL 元件測試與
  Vite 建置共用同一份 React（`apps/demos/architecture-studio` 本地為 React 18，
  workspace root 為 React 19；測試環境統一指向 root React 19 以免元素符號衝突）。
- 建置產出鏡像至 `apps/web/public/demos/architecture-studio/`（由 `build-demos.mjs` 執行）。
- 規格同步：`specs/002-demo-repertoire/architecture-studio/uiux-spec.md`。
