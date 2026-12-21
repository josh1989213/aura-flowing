# 計畫：服務理念隨讀動效（Principle Focus Motion）

**狀態**：待施工
**任務級距**：L3 Heavy（GSAP 動效，依 AGENTS.md 0.3 自動升級）
**建立日期**：2026-12-22
**設計來源**：`C:\Users\user\.cursor\plans\service_principle_motion_d1d7b705.plan.md`（使用者已確認）
**工作期決策**：[`runs/decisions/2026-12-22-principle-focus-motion.md`](../../runs/decisions/2026-12-22-principle-focus-motion.md)

> 這份文件回答怎麼做。首頁「服務理念」的五列清單目前是靜態表格，
> 視覺與互動偏枯燥；在**不違反動效紅線**的前提下，加一段「隨讀」的漢字提亮。

## 決定摘要

- **第一段（既有，不改）**：`useMotion` 對 `<section data-motion="permeate">`
  做一次整段淡入 + 16px 上浮。
- **第二段（新增）**：每一列的 mono 編號與漢字，在捲到時再提亮一次
  （`opacity 0.55 → 1`、`y 8px → 0`、`0.6s`、`expo.out`、`once: true`）。
  quality / detail 文字不參與第二段，維持完整可讀。
- **手機 / 平板（< 1024px）**：不做第二段；每列漢字只做一次 `0 → 1` 浮現，
  避免在小視窗內與第一段叠成兩次動畫。
- **reduced-motion**：所有寬度都直接顯示 final state，不建立任何 tween。

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 動效引擎 | GSAP + `useGSAP`（`@gsap/react`）+ ScrollTrigger | 與 `MotionAction` / `ProcessLine` 既有模式一致 |
| 裝置/降級判斷 | `gsap.matchMedia()` + `useReducedMotion()` 雙守衛 | MASTER 6.3 要求降到底，不可只降一半 |
| 參數 | `@/lib/motion/config` 的 `MOTION.enter/shift/start` | 不在元件內硬編碼 0.6 / 16 / 'top 88%' |
| 元件邊界 | server `DesignPrinciple` + client `PrincipleFocus` wrapper | 沿用 `Capabilities → MagneticList`、`ProcessSteps → ProcessLine` 模式 |
| 測試 | 不新增 tween mock 測試；既有 `pnpm test` 全綠 + 四寬度目視 | AGENTS.md 7.3：動效本身不做單位測試 |

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/components/home/PrincipleFocus.tsx` | `'use client'` wrapper；`useGSAP` scope、兩組 `matchMedia` 分支、`fromTo` 只動 opacity/y、`mm.revert()` 清理 |
| `runs/decisions/2026-12-22-principle-focus-motion.md` | 工作期決策（背景 / 選項與決定 / 影響） |
| `specs/011-principle-focus-motion/plan.md` | 本檔 |
| `specs/011-principle-focus-motion/tasks.md` | 可勾選的施工清單 |

### 修改

| 檔案 | 內容 |
|---|---|
| `apps/web/components/home/DesignPrinciple.tsx` | 把左側 mono 編號 + 漢字包進 `PrincipleFocus`；server component 與 message 文案不變 |
| `design-system/pages/home.md` | 服務理念段補「隨讀提亮」與「動效注意」條目；寫明 < 1024px 單次浮現 |
| `design-system/MASTER.md` | 6.2 表格新增「服務理念漢字」一列 |

### 不改

- `apps/web/messages/*.json`、`apps/web/app/(frontend)/[locale]/(site)/page.tsx`
- `apps/web/lib/motion/config.ts`（MOTION 常數）、`useMotion.ts`、`MotionProvider.tsx`
- 朱色白名單、色彩 token、字級、分隔線、排版柵格

## 資料流

```mermaid
flowchart TD
  Server[DesignPrinciple server component] --> Wrapper[PrincipleFocus client wrapper]
  Wrapper --> Ref[useRef HTMLSpanElement]
  Ref --> GSAP[useGSAP scope]
  GSAP --> Desktop["matchMedia min-width 1024px"]
  GSAP --> Small["matchMedia max-width 1023px"]
  Desktop --> Tween1["fromTo opacity 0.55 to 1, y 8 to 0, once"]
  Small --> Tween2["fromTo opacity 0 to 1, y 8 to 0, once"]
  Tween1 --> Cleanup["return mm.revert"]
  Tween2 --> Cleanup
```

## 紅線檢查

1. 動詞：全案都是滲（`data-motion="permeate"` 既有 + 漢字提亮也屬滲）。
2. 只動 `opacity` / transform（`y`）；禁止 `top/left/width/height`。
3. 進場 `0.6s` / `expo.out`（MASTER 6.1）；不另設離場（單向 `once`）。
4. 每視窗 ≤ 2 個動畫元素：桌面最壞 2 個（section + 一列）；
   手機/平板最多 1 個（只做單次浮現）。
5. `prefers-reduced-motion: reduce` → 不建立 tween，元素直接 final state。
6. 不用朱色、不用磁吸、不用視差、不 scroll-jacking、不用裝飾性循環。
7. UI 字串仍走 next-intl；wrapper 不渲染任何文字。
8. 零圓角、零陰影；不新增視覺元素。

## 風險與緩解

- **風險**：`gsap.fromTo` 的 `immediateRender` 會在 SSR HTML 寫入 opacity 0，
  造成 hydration 不匹配。
  **緩解**：只在 client 的 `useGSAP` 建立 tween，並用 `useReducedMotion()`
  初值 `false` + `matchMedia` 守衛；必要時設 `immediateRender: false`。
- **風險**：`once: true` 的 ScrollTrigger 在 SPA 語系切換後不重觸發。
  **緩解**：`useGSAP` 的 dependencies 空陣列 + scope 在 wrapper；切換語系會重新 mount。
- **風險**：桌面與手機 matchMedia 切換時出現舊 tween 殘留。
  **緩解**：`mm.revert()` 在 matchMedia cleanup 與 `useGSAP` unmount 都執行。

## 驗收

- `pnpm typecheck`、`pnpm lint`、`pnpm test` 全綠（不新增動效 mock 測試）。
- `pnpm check`（contrast / tokens / rules / pages / mcp / ports）全過。
- DevTools 模擬 `prefers-reduced-motion: reduce`：沒有 GSAP tween、漢字直接可見。
- 375 / 768 只做一次浮現；1024 / 1440 是兩段式；四寬度都沒有「先亮後暗再亮」。
- 同視窗最多 2 個動畫元素。
- 視覺回歸截圖或觀察紀錄寫入 `runs/DEV/12-2026/22-dev.md`。
