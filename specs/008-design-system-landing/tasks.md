# 任務：設計系統落地（P2）

**狀態**：已完成
**對應計畫**：[plan.md](./plan.md)

- [x] T-001 `tokens.css` 補字體、間距階梯、z-index 到 `@theme inline`
      - 驗收：`pnpm check:tokens` 0 違規；元件可使用 `font-serif` / `p-24` / `z-[var(--z-nav)]`
- [x] T-002 `globals.css` 淺底切換與中文排版
      - 驗收：`[data-surface='light']` 切換底色；`:lang(zh-TW)` 行高 1.85
- [x] T-003 `layout.tsx` CJK 字體不 preload
      - 驗收：`pnpm build` exit 0，字體下載成功
- [x] T-004 `Seal` 元件 + 測試
      - 驗收：`Seal.test.tsx` 4 個測試通過；朱色僅在此元件
- [x] T-005 `VerticalLabel` 元件 + 測試
      - 驗收：`VerticalLabel.test.tsx` 3 個測試；index 為 `text-indigo-300`
- [x] T-006 `Button` 元件 + 測試
      - 驗收：`Button.test.tsx` 4 個測試；次要按鈕邊框為 `indigo-300` 非 `sumi-600`
- [x] T-007 `Nav` shell + 測試
      - 驗收：`Nav.test.tsx` 3 個測試；blur 只在 Nav
- [x] T-008 smoke 頁改用新元件
      - 驗收：`pnpm build` exit 0
- [x] T-009 vitest config + setup + eslint 接線
      - 驗收：`pnpm test` 全綠、`pnpm lint` exit 0
- [x] T-010 寫 decision log 與 DEV log
      - 驗收：`runs/decisions/2026-12-17-design-system.md`、`runs/DEV/12-2026/18-dev.md`
- [x] T-011 跑 typecheck / lint / test / check / build
      - 驗收：全部 exit 0（記錄見 DEV log）
