# Decision：建築事務所方案 B 文案、3 秒影片 poster 與卡片不裁切

## 背景

建築事務所 demo 的視覺已改為「背景大樓＋天空＋光影＋日夜時間敘事＋冷暖色調」，
但 `/works` 的介紹文案與 demo 首段仍停留在「紙上落墨／暖紙底／結構即美」，
且沒有標註這是虛擬事務所的效果展示。同時，使用者提供 3 秒 hover 預覽影片
`architecture-studio-preview.mp4`，希望優化上傳；兩張作品卡（建築事務所與
`aura-flowing`）皆無真實 poster，只顯示 `placeholderSvg()` 的墨底同心圓佔位圖。
此外，影片原檔比例為 1396×720（約 1.94:1），在 `aspect-[16/10]` 卡片中使用
`object-cover` 會被左右裁切。

## 選項與決定

- 文案：**決定方案 B（可操作的時間系統）**——`/works` 的 `summary` /
  `designConcept` / 正文，以及 demo 三語 `subtitle` / `hero` 全數改寫，扣住
  背景大樓、天空、光影、日夜、冷暖與結構美學，並明確標註「虛擬建築事務所／效果展示」。
  同步修正已過期的 `interactions` / `tech`（移除「點擊換色盤」「pinned sections」）。
- Hover 互動：**決定不做 hover scrub**，維持 `ProjectCardMedia` 既有 3 秒自動播放
  （對齊 `PREVIEW_DURATION_MS = 3000` 與方案 B 的 3 秒影片）。
- 影片不裁切：
  - 選項 A：**`object-contain`＋`bg-sumi-900` 墨底 letterbox**（決定）——不改影片比例、
    不強制補邊轉檔，任何比例的影片與 poster 皆完整顯示，留白與本站墨底一致。
  - 選項 B：ffmpeg 補黑邊成 16:10 再沿用 `object-cover`（捨棄，需重轉檔且改動影片畫面）。
- 影片與 poster：
  - `architecture-studio-preview.mp4`：4,543,626 B、含 AAC 音軌 →
    `libx264 -crf 32 -preset slow -pix_fmt yuv420p -movflags +faststart -an -t 3`
    → 499,492 B（crf 30 實測 615,564 B 超 500 KB 門檻，故用 32）、無音軌、`moov < mdat`。
    `aura-flowing-preview.mp4` 已符合規格（364,579 B、3 秒、無音軌），不重轉。
  - 兩張 poster 皆取優化後影片**第 1 秒**（`-ss 1`）單幀 WebP，比照
    `runs/decisions/2026-12-27-home-maker-signature.md` 的 `maker-portrait.webp` 做法。

## 影響

- `apps/web/components/ui/ProjectCardMedia.tsx`：`object-cover` → `object-contain`，
  外層補 `bg-sumi-900`；新增測試鎖住不裁切。所有 5 張作品卡皆受惠。
- `design-system/pages/works.md`：如實記錄目前為 3 秒自動播放與 letterbox，
  並標明 hover scrub 仍為未實作項目（避免規格與實作漂移）。
- `content/media/`：新增 `architecture-studio-preview.{mp4,webp}`、
  `aura-flowing-preview.webp`。
- `content/projects/architecture-studio.md`：方案 B 雙語文案＋`cover`＋`cardVideo`＋
  互動／技術欄位更新；`content/projects/aura-portfolio.md` 補 `cover`。
  `sync-core.ts` 會把 `cover` 寫入 `cardPoster` / `thumbnail` / `heroMedia`。
- `apps/demos/architecture-studio/src/i18n/locales/{en,zh-TW,ja}.json`：改 `subtitle` /
  `hero`，不增刪 key（`locales.test.ts` 三語一致）。
- `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`：品牌定位與敘事同步。
- 需要由使用者下達 commit & push 觸發 Workers Builds 部署（因有程式改動），
  再由使用者執行正式站 seed 上傳新影片與 poster（見 `.cursor/rules/052-release-authority.mdc`
  與 `.cursor/rules/046-content-publishing.mdc`）。
