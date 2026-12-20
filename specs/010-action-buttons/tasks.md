# 任務：文章「閱讀」與首頁「所有作品」按鈕

**狀態**：已完成
**對應計畫**：[plan.md](./plan.md)

- [x] T-001 `MotionAction` 元件（underline / sweep、reduced-motion、hover 分支）
      - 驗收：`MotionAction.test.tsx` 6 個測試通過；`origin-left` 裝飾層為 `aria-hidden`
- [x] T-002 `MOTION.action` 參數（200 / 250 / 150ms、箭頭 4 / 6px）
      - 驗收：`config.test.ts` 斷言落在 150–300ms 且離場短於進場
- [x] T-003 `/blog` 的 `WideCard` 與 `CompactCard` 加「閱讀」按鈕
      - 驗收：`aria-label` 為「閱讀: <標題>」；按鈕靠右下對齊
- [x] T-004 首頁作品網格下方加「所有作品」按鈕，右上角連結保留
      - 驗收：`sweep` 方案，`surface="dark"`
- [x] T-005 訊息檔 `blog.read` 與 `home.worksAllButton`
      - 驗收：`en.json` / `zh-TW.json` 皆可解析
- [x] T-006 決策紀錄、頁面規格同步
      - 驗收：`runs/decisions/2026-12-20-action-buttons.md`、`design-system/pages/blog.md`、`home.md`
- [x] T-007 跑 typecheck / lint / test / check 與四寬度人工驗收
      - 驗收：全部 exit 0（記錄見回覆）
