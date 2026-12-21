# 任務：服務理念隨讀動效

對應計畫：[`plan.md`](plan.md)。每項可獨立驗收，依序完成。

## 1. 決策與規格

- [ ] 寫 `runs/decisions/2026-12-22-principle-focus-motion.md`（三段式，含使用者決策鏈與手機/平板取捨）

## 2. 動效元件

- [ ] 新增 `apps/web/components/home/PrincipleFocus.tsx`
  - [ ] `'use client'`、`useRef<HTMLDivElement>`、`useGSAP({ scope: ref })`
  - [ ] `useReducedMotion()` 為 true 時直接 return，不建立 tween
  - [ ] `gsap.matchMedia()` 兩分支：`(min-width: 1024px) and (prefers-reduced-motion: no-preference)`
        與 `(max-width: 1023px) and (prefers-reduced-motion: no-preference)`
  - [ ] 桌面分支：`fromTo(el, { opacity: 0.55, y: MOTION.shift }, { opacity: 1, y: 0, duration: MOTION.enter, ease: 'expo.out', scrollTrigger: { trigger: el, start: MOTION.start, once: true } })`
  - [ ] 手機分支：同一個 `fromTo`，起始 opacity 改為 0（只浮現一次，不叠第二段）
  - [ ] `return () => mm.revert()` 清理；unmount 時 `useGSAP` 再 revert 一次

## 3. 接線

- [ ] 修改 `apps/web/components/home/DesignPrinciple.tsx`
  - [ ] 保持 `async function` + `getTranslations('home')`（server component）
  - [ ] `<li>` 左側 mono 編號 + 漢字的 `<div>` 改包在 `<PrincipleFocus>` 內
  - [ ] quality / detail 兩欄完全不動；文案 key 與 class 不變

## 4. 文件同步

- [ ] `design-system/pages/home.md`：服務理念段補隨讀提亮說明，動效注意段新增 `PrincipleFocus` → 滲，並寫明 < 1024px 單次浮現
- [ ] `design-system/MASTER.md` 6.2：表格新增「服務理念漢字」一列（0.55→1、8px、0.6s、expo.out、once；小螢幕 0→1）

## 5. 驗證

- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm lint` exit 0（既有 ConsentBanner 警告可接受）
- [ ] `pnpm test` 全綠（目前 128 tests / 22 files；不新增 tween mock 測試）
- [ ] `pnpm check` 六個 gate 全過
- [ ] `/zh-TW` 與 `/` 手動目視
- [ ] DevTools `prefers-reduced-motion: reduce`：無 GSAP tween、漢字直接可見
- [ ] 375 / 768 / 1024 / 1440 四寬度目視：驗證一次/兩段式切換與「每視窗 ≤ 2 動畫元素」
- [ ] 視覺回歸紀錄寫入 `runs/DEV/12-2026/22-dev.md`
- [ ] build（`pnpm --filter web build`）與 `build:worker` exit 0；部署與正式站驗證由使用者確認後執行
