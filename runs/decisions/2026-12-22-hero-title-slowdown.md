# Decision：Hero 五字標題放緩

## 背景

首頁 Hero 的五字標題改成逐字遮罩、由中擴散後，總長約 0.84s
（`stagger 0.06`、`duration 0.6`、`expo.out`），使用者覺得跑太快、不夠優雅。
`MASTER.md` 6.1 上限是進場 700ms、stagger 0.06s，已無調整空間。

## 選項與決定

- 選項 A：在規格內微調（0.7s / 0.06 / delay 0.2）→ 變化太小。
- 選項 B：放寬上限並換 easing（0.8s / 0.09 / delay 0.25 / `power3.out`）。
- **決定**：選項 B。使用者選擇放寬規格並改用 `power3.out`；手機為
  0.7s / 0.06 / 0.15，仍比桌機短，因為手機沒有墨場景、標題是唯一動畫。
  `power3.out` 只限 Hero 標題，全站其餘進場維持 `expo.out`。

## 影響

- `MASTER.md` 6.1 新增「Hero 標題進場（例外）」列、6.2 Hero 標題列更新。
- `DECISIONS.md` UX-028、`pages/home.md` 動效注意段落。
- `apps/web/lib/motion/config.ts` 的 `MOTION.hero` 改成含
  `duration` / `delay` / `ease` 的完整參數；`config.test.ts` 同步新契約。
- 桌機五字總長約 1.41s、手機約 1.09s。
