# Decision：手機版五筆落款肖像可見性與中央播放按鈕

## 背景

使用者回報手機上「五筆落款」的影片位在段落最上方，點完五筆時肖像早已
捲出視窗，2 秒落款根本看不到，中央回放按鈕也無從按下；希望改为手機自動播放
或在畫面中間給播放按鈕。與使用者確認後，選擇「手機把肖像移到五筆下方，
並在肖像正中央提供播放／回放方印，集滿前可提前播放；桌機維持左右並排、
集滿五筆自動播一次」，不採手機自動播放或 sticky 肖像。

## 選項與決定

- 根因：`.grid-cols-1 md:grid-cols-12` 的 DOM 順序為「肖像 → 五筆」；
  <768px 肖像 `aspect-[9/16]` 約 667px 高排在最上方，滑到五筆時已捲出畫面。
- **決定**：
  - 肖像容器加 `order-2 md:order-1`（含 `1989 / TAIPEI` 與 `[ 再看一次 ]`），
    五筆容器加 `order-1 md:order-2`；桌機維持左 5 欄肖像、右 7 欄五筆。
    不 pin、不 sticky、不 scroll-jacking（避開 `UX-027` 唯一例外）。
  - 肖像正中央 1px 方框按鈕：`canPlay && !isPlaying && (hasEnded || !hasAutoPlayed)`；
    集滿前顯示播放三角形（`home.makerPlay`），播完顯示回放圓箭頭
    （`home.makerReplay`），外觀沿用既有 `1px --indigo-300`、零圓角零陰影、
    `bg-sumi-900/70`、`h-16 w-16`；`prefers-reduced-motion` 與 `onError` 時不渲染。
  - 新增 `hasManuallyPlayed`／`isPlaying` state：提前手動播放後，集滿五筆
    不再重複自動播；播放中不顯示中央按鈕，以免遮住 2 秒落款。
  - 下方 `[ 再看一次 ]` 僅在 `canPlay && hasAutoPlayed` 出現，與中央按鈕
    共用 `playPortrait()`（同一個 `<video>`、`currentTime = 0` + `play()`）。

## 影響

- `apps/web/components/home/MakerSignature.tsx`、`MakerSignature.test.tsx`
- `apps/web/messages/{zh-TW,en}.json` 新增 `home.makerPlay`
- `design-system/pages/home.md` 五筆落款段、`design-system/DECISIONS.md` 的 `UX-031`
- 不新增 Payload schema／欄位，不變動影片檔或 `/api/media/file/maker-portrait.*`
