# 任務：P4 動效系統

對應計畫：[`plan.md`](plan.md)。每項可獨立驗收，依序完成。

## 1. 基礎層

- [ ] 在 `apps/web/package.json` 加入 `gsap`、`@gsap/react`、`three`，devDeps 加入 `@types/three`
- [ ] `pnpm install` 更新 lockfile
- [ ] 新增 `apps/web/lib/motion/config.ts`：MASTER 6.1 的參數常數
- [ ] 新增 `apps/web/lib/motion/reduced-motion.ts`：`useReducedMotion()`
- [ ] 新增 `apps/web/lib/motion/mask-lines.ts`：標題逐行遮罩的純函式
- [ ] 新增 `apps/web/lib/motion/useMotion.ts`：依 `data-motion` 建立 permeate / current
- [ ] 新增 `apps/web/components/motion/MotionProvider.tsx`，掛在 `(site)/layout.tsx`
- [ ] 測試：`config.test.ts`、`reduced-motion.test.ts`、`mask-lines.test.ts`

## 2. CSS 微互動

- [ ] `ProjectCard`：朱色掃光 `::after` + `data-motion="permeate"`
- [ ] `Button`、`Tag`、`FilterBar`、`Nav`：hover/focus 使用 `--ease-enter` 與 token 時長
- [ ] `globals.css`：`.motion-permeate` / `.motion-current` 基礎類別與掃光漸層

## 3. 滾動層

- [ ] 首頁六個 section 加 `data-motion="permeate"`
- [ ] `/works` 網格加 `data-motion="permeate"`
- [ ] `ProcessSteps` 流程線改 scrub 繪製（`data-motion="current"`）
- [ ] `Capabilities` 桌面磁吸（`gsap.quickTo`）
- [ ] Hero 標題逐行遮罩上升

## 4. Hero 墨暈場景

- [ ] `InkStatic.tsx`：靜態墨暈 SVG（取代 `InkWash`）
- [ ] `InkScene.tsx`：three.js 噪聲 shader、pixel ratio 上限、pointer 視差
- [ ] unmount 清理：`renderer.dispose()` + `cancelAnimationFrame`
- [ ] reduced-motion 或行動端時不載入 three.js，改顯示 `InkStatic`

## 5. 頁面轉場（可延後）

- [ ] `(site)/layout.tsx` 覆蓋層，離場 250ms、進場 400ms

## 6. 驗證

- [ ] `pnpm --filter web exec tsc --noEmit`
- [ ] `pnpm --filter web lint`
- [ ] `pnpm --filter web exec vitest run`
- [ ] `node scripts/check-all.mjs`
- [ ] DevTools 開啟 reduced-motion：無 GSAP、無 three.js 請求
- [ ] 每視窗動畫元素 ≤ 2
- [ ] 四寬度截圖，寫入 `runs/DEV/12-2026/19-dev.md`
