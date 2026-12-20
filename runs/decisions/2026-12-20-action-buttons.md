# Decision：文章「閱讀」與首頁「所有作品」按鈕

## 背景

`/blog` 列表的卡片只有標題是連結，右下角沒有行動按鈕；
首頁作品段落右上角只有一個 mono 小連結「看全部 →」。
需要兩顆明確的行動按鈕，且要有符合 AURA 語彙的 GSAP 動效，
但不能破壞「每視窗 ≤ 2 個動畫元素」與 `prefers-reduced-motion` 的規則。

## 選項與決定

動效提出三個方案：

- **A 墨線生長**（滲）：進場淡入上浮 8px；hover 時 1px 底線由左 `scaleX` 長出 200ms，箭頭右移 4px；離場 150ms。
- **B 藍底掃入**（流）：進場上浮 12px；hover 時內層靛藍色塊由左掃滿 250ms，文字轉白，箭頭右移 6px；離場 180ms。
- **C 磁吸箭頭**（流）：箭頭跟隨游標（`quickTo`），桌機限定。

**決定**：`/blog` 的「閱讀」用 **A**，首頁的「所有作品」用 **B**。

理由：

- `/blog` 是閱讀區，`design-system/pages/blog.md` 明寫「本頁無版面動效」。
  A 只有底線生長，最安靜，符合閱讀區的節制。
- 首頁的「所有作品」是要被看見的 CTA，B 的掃光與既有 `Button` hover
  轉藍底白字的行為一致，只是把瞬變改成掃光，語彙不新增。
- C 需要 `matchMedia` 限桌機、額外監聽游標，且與能力區的磁吸重複，
  對兩顆小按鈕來說存在感過重，捨棄。

實作集中在 `apps/web/components/ui/MotionAction.tsx`，
參數放進 `apps/web/lib/motion/config.ts` 的 `MOTION.action`。

## 影響

- 訊息檔新增 `blog.read` 與 `home.worksAllButton`（en / zh-TW）。
- `design-system/pages/blog.md`、`home.md` 需同步按鈕與動效說明。
- 進場動畫避開 `[data-motion]` 屬性（那是 `useMotion` 的管轄），
  按鈕只用 `data-motion-action` 自我標記，不佔用區段進場預算。

## 追加（同日）：朱紅掃光

藍底／底線之後，光層（`data-motion-light`、`.action-hover-sweep`）以
`xPercent -100 → 100` 掠過一次，300ms，離場 150ms 收回。
朱色白名單因此由五處擴為六處（MASTER 3.4、UX-026），並為
「朱不壓藍底」加上掃光光層的例外。token gate 的 `VERMILION_ALLOWED`
同步新增 `action-hover-sweep` 脈絡。

之後再調整：光層改為雙層（20% 核心 + 10% 外圈光暈，峰值仍 20%），
掃光 ease 改 `power1.out`，時長維持 300ms 的微互動上限。
理由是單層 20% 在暗底上不夠明顯，而提高峰值會動到白名單規格；
雙層在同一峰值下增加覆蓋面積，ease 則拉長感知時長。
