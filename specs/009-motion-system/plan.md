# 計畫：P4 動效系統（D 方案：分層漸進）

**狀態**：進行中
**任務級距**：L3 Heavy
**建立日期**：2026-12-19
**對應規格**：無（L3 Heavy 只需 plan + tasks）
**工作期決策**：[`runs/decisions/2026-12-19-motion-system.md`](../../runs/decisions/2026-12-19-motion-system.md)

> 這份文件回答**怎麼做**：把 `design-system/MASTER.md` 第六節的動效規格
> 分成三層落地，每層可獨立驗收。

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 動效引擎 | GSAP + ScrollTrigger（`gsap`、`@gsap/react`） | MASTER 6.2 指名，且是專案既有技能敘事 |
| Hero 3D | three.js，動態 `import()` | 只在桌機且非 reduced-motion 時載入 |
| 標題遮罩 | 手寫 span 包裹 + `clip-path` | SplitText 是 GSAP Club 外掛，不引入 |
| 磁吸 | `gsap.quickTo` | MASTER 6.2 指定，強度 0.25–0.3 |
| 媒體查詢 | `gsap.matchMedia()` | 行動端自動刪除磁吸與視差 |
| 降級 | `matchMedia('(prefers-reduced-motion: reduce)')` + 靜態 SVG | 降到底，不可只降一半 |
| 測試 | Vitest（純函式與 hook 邏輯） | 動效本身不做單元測試（AGENTS.md 7.3） |

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/lib/motion/config.ts` | MASTER 6.1 參數常數（單一來源） |
| `apps/web/lib/motion/reduced-motion.ts` | `useReducedMotion()` |
| `apps/web/lib/motion/useMotion.ts` | 依 `data-motion` 建立 permeate / current 動效 |
| `apps/web/lib/motion/mask-lines.ts` | 標題逐行遮罩的純函式 |
| `apps/web/components/motion/MotionProvider.tsx` | client provider：註冊插件、清理 |
| `apps/web/components/hero/InkScene.tsx` | three.js 墨暈場景（動態載入） |
| `apps/web/components/hero/InkStatic.tsx` | 靜態墨暈 SVG（reduced-motion / 行動端） |
| `apps/web/lib/motion/*.test.ts`、`mask-lines.test.ts` | 參數範圍與遮罩切行測試 |
| `specs/009-motion-system/plan.md`、`tasks.md` | 本計畫與任務清單 |

### 修改

| 檔案 | 改什麼 |
|---|---|
| `apps/web/package.json` | 加 `gsap` `@gsap/react` `three` `@types/three` |
| `apps/web/app/(frontend)/[locale]/(site)/layout.tsx` | 掛 `MotionProvider` |
| `apps/web/app/(frontend)/[locale]/(site)/page.tsx` | Hero 標題遮罩、`InkWash` → `InkScene`/`InkStatic`、section `data-motion` |
| `apps/web/app/(frontend)/[locale]/(site)/works/page.tsx` | 網格進場 |
| `apps/web/components/ui/ProjectCard.tsx` | 朱色掃光、`data-motion="permeate"` |
| `apps/web/components/ui/Button.tsx`、`Tag.tsx`、`FilterBar.tsx`、`Nav.tsx` | hover/focus 時長 token 化 |
| `apps/web/components/home/ProcessSteps.tsx` | 流程線 scrub 繪製 |
| `apps/web/components/home/Capabilities.tsx` | 桌面磁吸 |
| `apps/web/app/(frontend)/globals.css` | `.motion-*` 基礎類別、掃光漸層 |
| `runs/DEV/12-2026/19-dev.md` | 驗證輸出 |

## 資料流

```mermaid
flowchart LR
  DOM["section / card 上的 data-motion"] --> Hook["useMotion"]
  Hook --> MM["gsap.matchMedia"]
  MM -->|"md 以上且非 reduced"| Full["permeate + current + 磁吸"]
  MM -->|"行動端"| Mobile["permeate only"]
  RM["prefers-reduced-motion"] -->|"直接 return"| Static["無動效，內容照常顯示"]
  Hero["InkScene"] -->|"reduced 或行動端"| InkStatic["InkStatic SVG"]
```

## 實作順序

1. `specs/` 與 decision log
2. 安裝依賴
3. `lib/motion` + `MotionProvider`（含測試）
4. CSS 微互動
5. 滾動進場、流程線、磁吸、Hero 標題
6. InkScene（three.js）
7. 頁面轉場（可延後）
8. 驗證

## 風險與緩解

| 風險 | 緩解 |
|---|---|
| client bundle 變大 | three 動態 import；GSAP 只在 MotionProvider 載入 |
| 每視窗動畫超過 2 個 | 以 section 為單位觸發，`ScrollTrigger.batch` 一次只處理進入中的元素 |
| reduced-motion 只降一半 | hook 回傳 reduced 時完全不建立 tween，測試覆蓋 |
| `.open-next` 沿用舊產物 | 建置後確認 bundle 確實更新 |

## 驗收關卡

- [ ] `tsc --noEmit` exit 0
- [ ] `eslint` exit 0
- [ ] `vitest run` 全綠
- [ ] `node scripts/check-all.mjs` all gates passed
- [ ] reduced-motion 下無 GSAP 動畫、無 three.js 請求
- [ ] 每視窗動畫元素 ≤ 2
- [ ] 375 / 768 / 1024 / 1440 四寬度目視（人工）
