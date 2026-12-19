# Decision：朱印統一、icon、封面差異化

## 背景

部落格封面生成器（`make-cover.mjs`）畫出的朱印，毛邊與 serif AF 的質感
比介面上的 `Seal.tsx`（方正朱方塊 + mono 13px 字）好。使用者要求把介面、
CTA 和 favicon 全部換成封面圖那個版本，並讓四篇文章的封面彼此可辨識。

## 選項與決定

- **字色**：選項 A 墨黑（AA 5.58）、選項 B 和紙白（約 2.8）、選項 C 兩者並存。
  **決定**：B，UI 與封面統一用和紙白。理由是使用者要的是「封面那顆印」的樣貌，
  兩套字色會讓品牌標記不一致。對比不足在 `MASTER.md` 5.4(b) 註記，
  並以 `role="img"` + `aria-label` 確保可存取名稱。
- **構圖差異**：選項 A 每 slug 不同構圖主題、選項 B 只換 seed、
  選項 C 從 frontmatter 讀參數。**決定**：A。
  seed 只讓墨團位置微幅漂移，四篇仍然像同一張；主題表改變墨團數量、
  環數、散佈與朱印位置，差異一眼可見。未列出的 slug 由 `hash(slug)` 選主題。
- **Icon**：SVG 版朱印（無毛邊濾鏡，16px 下不可見）＋ 由同一 SVG 產生的
  180px apple-icon。單一來源，避免兩套圖。

## 影響

- `apps/web/components/ui/Seal.tsx`、`Seal.test.tsx`、`SealStamp.tsx`
- `apps/web/app/icon.svg`、`apps/web/app/apple-icon.png`（新增）、
  `apps/web/app/(frontend)/favicon.ico`（刪除）
- `apps/web/scripts/make-cover.mjs`（`THEMES`、`--theme`）
- `content/media/*-{cover,card,og}.webp` 12 檔重生成、四篇 `coverAlt`
- `design-system/MASTER.md` 5.4(b)
- 新的 `.cursor/rules/047`、`048` 與 `.cursor/skills/aura-blog-post`
