# Decision：Card Stack 3D 內文主軸由 pin 改為捲軸 bar

## 背景

舞台與展牆 hover 已修正為「右側靛藍捲軸 bar + 展牆均速預覽」，
但 `content/inspirations/card-stack-3d.md` 仍以 `## Pin is a budget` /
`## 釘住是一種預算` 為主軸，且留有 6 處與實作矛盾的敘述：
十三個測試案例（實為 24）、`// ... no pin.` 註解（實為 `no listeners`）、
「1440 有 pin-spacer」的檢驗結論（本頁 `pinned=false` 無 pin）、
`CARDS.length` 引用（實為 `CARD_NUMBERS`）等。

## 選項與決定

- 選項 A：最小修正，只改過期數字與引文，保留 pin 主軸。
- 選項 B：重寫主軸為「捲軸 bar 是一種預算」＋「Hover 是定時預覽」，
  把 `PIN_DISTANCE = 3` 降為全寬版的歷史預算上限。
- **決定**：選項 B。讓英中內文與讀者親手玩的舞台一致，
  並說明「移入即跳到中段」為何是壞體驗、以及水平游標映射如何被取代。

## 影響

- `content/inspirations/card-stack-3d.md`：英中開場、主軸章節、新增 hover 段、
  測試案例數、註解引文、朱印語彙、驗證方式全數同步；frontmatter 與 `demo` block 不變。
- 不改 `CardStack3D.tsx`、`card-stack.ts`、`coverAlt`、封面圖，不需重新部署；
  只跑本機與正式站 `sync:content`。
