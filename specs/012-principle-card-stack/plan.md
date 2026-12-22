# 計畫：服務理念改為堆疊卡牌（Principle Card Stack）

**狀態**：施工中
**任務級距**：L3 Heavy（GSAP 動效，依 AGENTS.md 0.3 自動升級）
**建立日期**：2026-12-22
**設計來源**：`C:\Users\user\.cursor\plans\principle_brush_reveal_4ce13d26.plan.md`（使用者已確認）
**工作期決策**：[`runs/decisions/2026-12-22-principle-card-stack.md`](../../runs/decisions/2026-12-22-principle-card-stack.md)
**取代**：[`specs/011-principle-focus-motion/`](../011-principle-focus-motion/plan.md)
的動效設計（011 的「隨讀漢字提亮」保留為歷史紀錄）

> 這份文件回答怎麼做。首頁「服務理念」的五列清單改為五張堆疊卡牌：
> 桌機釘住段落、隨捲動一張張翻開，翻完才看下一段；手機改為橫向滑動。
> 以「最佳 UX 體感」為最高優先，不是最大戲劇效果。

## 決定摘要

- **桌機（≥1024px）**：`ScrollTrigger` 釘住「01 / 服務理念」標題＋卡牌堆疊，
  `scrub` 把約兩個視窗高的捲動距離映射成五張卡的翻開進度，可倒捲。
- **翻卡幅度（克制）**：60–75 度、不位移 Z 軸、縮到 0.85，減少動暈。
- **堆疊漂浮**：每層 `translateY(8px * depth)`、`scale(1 - 0.01 * depth)`、
  1px 邊框呈現邊緣，不畫陰影。
- **翻卡方向**：墨 左上、藍 右、流 右下、間 左、滲 右上；方向為「該側先縮小」，
  以該側為鉸鏈的反向邊為 `transformOrigin`。
- **翻完的卡**：翻轉並縮小後落到堆疊最底層（y 更大、scale 0.94、低透明度），只有邊緣可見。
- **手機（<1024px）**：不釘住。橫向 `snap-x` 滑動，`IntersectionObserver`
  對當前卡做輕微 `scale` / `rotateY` 過場。
- **reduced-motion**：純 CSS 退回一般垂直清單（`motion-reduce:`），JS 不建立任何 tween。
- **卡面**：透明底 + 1px 邊框，背後的 three.js 墨暈持續可見。
- **卡片高度**：固定（`lg:h-[22rem]`）。

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 動效引擎 | GSAP + `useGSAP` + ScrollTrigger | 與 `ProcessLine` 既有模式一致 |
| 釘住 | `pin: true` + `scrub` + `anticipatePin` | 使用者明確要求「翻完才看下一段」 |
| 裝置分支 | `gsap.matchMedia()` 兩分支 + `useReducedMotion()` | MAJOR 6.3 要求降到底 |
| 參數 | `@/lib/motion/config` 的 `MOTION.enter/scrub/shift` | 不硬編碼節奏 |
| 堆疊層級 | grid 同一格 + `order`（painting order） | 不用任意 z-index（token gate） |
| 測試 | 不新增 tween mock 測試 | AGENTS.md 7.3 |

## 紅線例外

`UX-018`、`AGENTS.md` 4.2、`MASTER.md` 6.3 禁止 scroll-jacking。本案桌機版
需要 `pin + scrub`：

- 例外範圍：僅首頁 01 段落、僅 ≥ 1024px
- 手機不釘住；reduced-motion 不釘住
- 以最佳 UX 參數執行：短釘住、角度小、可倒捲、完整降級
- 記錄方式：新增 `UX-027`，並在 `MASTER.md` 6.3 標註該段例外

另外，01 段落會**移除** `data-motion="permeate"`。原因：`useMotion` 的進場
以 WAAPI `fill: 'both'` 留下 `translateY(0)`，在段落上建立 containing block，
會破壞內部元素的 `position: fixed` 釘住。段落的動效改由卡牌元件負責。

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/components/home/PrincipleCardStack.tsx` | `'use client'`；桌機 pin + scrub、翻卡、堆疊、手機滑動、reduced-motion 降級 |
| `runs/decisions/2026-12-22-principle-card-stack.md` | 工作期決策（三段式） |
| `specs/012-principle-card-stack/plan.md` | 本檔 |
| `specs/012-principle-card-stack/tasks.md` | 施工清單 |

### 修改

| 檔案 | 內容 |
|---|---|
| `apps/web/components/home/DesignPrinciple.tsx` | 改為 server component 取翻譯，渲染標題＋lead＋卡牌元件；卡片資料（word/quality/detail）在此整理 |
| `apps/web/app/(frontend)/[locale]/(site)/page.tsx` | 01 段落移除 `data-motion` 與 `<h2>`（移入 DesignPrinciple），保留 section 樣式 |
| `design-system/pages/home.md` | 服務理念段改為卡牌描述、動效注意段更新 |
| `design-system/MASTER.md` | 6.2 更新服務理念一列；6.3 標註釘住例外 |
| `design-system/DECISIONS.md` | 新增 `UX-027` |

### 刪除

| 檔案 | 原因 |
|---|---|
| `apps/web/components/home/PrincipleFocus.tsx` | 由卡牌元件取代 |

### 不改

- `apps/web/messages/*.json` 文案
- `apps/web/lib/motion/config.ts`、`useMotion.ts`、`MotionProvider.tsx`
- 朱色白名單、色彩 token、字級、分隔線、排版柵格

## 資料流

```mermaid
flowchart TD
  Server[DesignPrinciple server] --> Data["cards: index, word, quality, detail"]
  Data --> Stack[PrincipleCardStack client]
  Stack --> MM{gsap.matchMedia}
  MM -->|"min-width 1024px"| Pin["ScrollTrigger pin + scrub timeline"]
  MM -->|"max-width 1023px"| Swipe["IntersectionObserver + snap scroll"]
  MM -->|"prefers-reduced-motion"| None["CSS motion-reduce: plain list, no tween"]
  Pin --> Cards[five cards flip to back]
  Swipe --> Cards
```

## 紅線檢查

1. 動詞：滲（一次性揭開，不循環）。
2. 只動 `transform` / `opacity`：`rotateX/rotateY/scale/translate/opacity`。
3. 每視窗 ≤ 2 個動畫元素：同一時間只有「正在翻的卡」一個 tween（單卡時間軸）。
4. `prefers-reduced-motion: reduce` → 不建立 tween，CSS 退回清單。
5. 不用朱色、不用磁吸、不用裝飾性循環。
6. UI 字串仍走 next-intl；卡牌元件不新增任何文案。
7. 零圓角、零陰影：透明卡面 + 1px 邊框。
8. 無障礙：DOM 順序維持語意順序；`order` 只改繪製層級不改文件順序。

## 風險與緩解

- **風險**：`pin` 與段落進場衝突（containing block）。
  **緩解**：01 段落移除 `data-motion`，pin 由卡牌元件獨佔。
- **風險**：grid `order` 在部分瀏覽器的繪製順序。
  **緩解**：以 Chrome / Safari / Firefox 目視確認；必要時改為 inline CSS 變數。
- **風險**：透明卡面在墨暈移動時影響文字對比。
  **緩解**：沿用既有文字 token（ink-100 / ink-300 / indigo-300），實測後若不足再加極輕微底色。
- **風險**：手機滑動與固定 header 重疊。
  **緩解**：容器加 `scroll-px` / `scroll-mt` 對應的內距。
- **風險**：釘住區在小筆電（768px 高）內容超出。
  **緩解**：卡面 `lg:h-[22rem]`，標題＋lead 控制在 180px 內。

## 驗收

- `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check` 全過。
- 375 / 768：橫向滑動，不釘住。
- 1024 / 1440：釘住 + 翻卡，可倒捲。
- reduced-motion：無 tween、無釘住、五張全部可見。
- 鍵盤可操作、螢幕閱讀器順序正確。
- 視覺回歸紀錄寫入 `runs/DEV/12-2026/22-dev.md`。
