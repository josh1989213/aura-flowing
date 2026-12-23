# 計畫：靈感庫 3D 卡片堆疊 demo（Card Stack 3D）

**狀態**：實作中
**任務級距**：L3 Heavy（GSAP 動效，依 AGENTS.md 0.3 自動升級）
**建立日期**：2026-12-23
**對應規格**：[`specs/014-inspiration-library/plan.md`](../014-inspiration-library/plan.md)
**介面決策**：[`UX-029`](../../design-system/DECISIONS.md#ux-029)
**工作期決策**：[`runs/decisions/2026-12-23-card-stack-scroll.md`](../../runs/decisions/2026-12-23-card-stack-scroll.md)

> 把 3D 滾動卡片堆疊做成靈感庫的 inline demo：五張卡疊在 3D 空間，
> 隨捲動一張張翻出，其餘遞補一格。桌機釘住，手機不釘住，reduced-motion 不建立 tween。

## 決定摘要

- **inline React demo**，不寫成 iframe HTML 頁。可沿用 token、next-intl、
  `useReducedMotion()`、`runKey` 重播與 `DemoStage` 的降級通知。
- **釘住距離 `+=300%`**，不是原提示詞的 `+=800%`。成果舞台嵌在文章閱讀欄裡，
  8 個視窗高會挾持閱讀；3 個視窗高足夠走完 4 段。
- **不使用 Lenis**。`scrub` 已是阻尼追隨，再疊 lerp 是雙重平滑；也避免新增依賴。
- **桌機（≥1024px）釘住 + scrub、可倒捲**；手機只做一次性進場；reduced-motion 只顯示靜態堆疊。

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 實作形式 | inline React demo | 與 `HoverInk` / `RingToInk` 同一層級；不重複定義 token |
| 動效引擎 | GSAP + `useGSAP` + ScrollTrigger | 專案既有模式（`PrincipleCardStack.tsx`） |
| 裝置分支 | `gsap.matchMedia()` | 桌機釘住、手機不釘住 |
| 數學 | `lib/motion/card-stack.ts` 純函式 | 動效不做 mock 測試，但分段與插值可測 |
| 平滑捲動 | 不加 Lenis | 見上；`runs/decisions` 有完整理由 |

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/lib/motion/card-stack.ts` | `getSegment`、`stackTransform`、`waitingTransform`、`backOut`、`interpolate`、`CARD_STACK` |
| `apps/web/lib/motion/card-stack.test.ts` | 13 個測試：分段邊界、clamp、單卡除零、堆疊與交接點、ease |
| `apps/web/components/inspiration/demos/CardStack3D.tsx` | demo 元件：五張編號朱印卡、pin + scrub、preview 預算、reduced-motion |
| `specs/015-inspiration-card-stack-3d/plan.md` | 本檔 |
| `specs/015-inspiration-card-stack-3d/tasks.md` | 施工清單 |
| `runs/decisions/2026-12-23-card-stack-scroll.md` | 工作期決策 |

### 修改

| 檔案 | 改什麼 | 影響範圍 |
|---|---|---|
| `apps/web/lib/inspiration.ts` | `DEMO_KEYS` 加 `card-stack` | 伺服端驗證、測試、admin 選項 |
| `apps/web/components/inspiration/registry.ts` | `REGISTRY` 加 lazy `CardStack3D` | 展牆預覽與成果舞台 |
| `apps/web/collections/Inspirations.ts` | `inlineKey` 選項加一列 | Payload 後台 |
| `design-system/pages/inspiration.md` | inline demo 清單加一列 | 文件 |
| `design-system/MASTER.md` | 3.4 白名單加第 7 項、檢查清單 | 視覺規格 |
| `design-system/DECISIONS.md` | 新增 `UX-029` | 介面決策 |
| `scripts/check-visual-tokens.mjs` | `VERMILION_ALLOWED` 加 `card-stack` / `number-seal` pattern | token gate |

## 資料流

```mermaid
flowchart TD
  Payload["Inspirations content: demoStage inlineKey=card-stack"] --> Stage[DemoStage]
  Stage --> Registry[registry.ts lazy dynamic]
  Registry --> Demo[CardStack3D]
  Demo --> Math["lib/motion/card-stack.ts"]
  Demo --> MM{gsap.matchMedia}
  MM -->|"min-width 1024px"| Pin["ScrollTrigger pin + scrub 300%"]
  MM -->|"max-width 1023px"| Enter["one-shot entrance"]
  MM -->|"reduced-motion reduce"| None["static stack, no tween"]
  Pin --> Seg["getSegment(progress, 5)"]
  Seg --> Active["active card: power2.in lift"]
  Seg --> Waiting["waiting cards: backOut step-up"]
```

## 實作順序

1. 朱印白名單決策（`UX-029` + `MASTER.md` 3.4 + gate pattern），跑對比與 token gate
2. `card-stack.ts` 純函式與測試（先 RED 再 GREEN）
3. `CardStack3D.tsx`
4. 登記 `DEMO_KEYS` / `registry` / `inlineKey` / 文件
5. `specs/015` 與 `runs/decisions`
6. 全套驗證與視覺回歸

## 設計系統對應

| UI 元素 | token | 來源 |
|---|---|---|
| 卡片底與邊框 | `bg-sumi-800`、`border-sumi-600` | `MASTER.md` 3.1 |
| 標題 / 正文 / 標籤 | `text-ink-100`、`text-ink-300`、`text-ink-500` | `MASTER.md` 3.2 |
| 技術標籤 | `text-indigo-300` | 暗底藍最低階 6.30 |
| 編號朱印 | `bg-vermilion` + `text-washi` | 白名單第 7 項（UX-029），圖形標記 |

## 測試計畫

| 層 | 測什麼 | 工具 |
|---|---|---|
| 單元 | `getSegment` 邊界、`stackTransform`、交接點連續性、ease | Vitest |
| 視覺 | 無硬編碼 hex、朱色只在白名單情境 | `check:tokens`（含負向探針） |
| 規則 | 索引一致 | `check:rules` |
| 人工 | 四寬度、倒捲、preview 預算、reduced-motion | 截圖記錄 |

動效本身不做單元測試（AGENTS.md 7.3）。

## 風險與緩解

| 風險 | 影響 | 緩解 |
|---|---|---|
| 釘住段落打斷文章閱讀 | 體驗 | 限 300%、可倒捲、手機與 reduced-motion 不釘住 |
| 展牆 preview 持續耗能 | 效能 | preview 走一次性時間軸，`budgetMs` 後暫停 |
| 朱色越界 | gate 失敗 | 先立 UX-029 並以負向探針驗證 gate 仍會擋 |
| 交接處卡片跳動 | 視覺瑕疵 | `waitingTransform(depth, 1) === stackTransform(depth - 1)` 有測試 |

## 驗收關卡

- [x] `pnpm typecheck` exit 0
- [x] `pnpm lint` exit 0
- [x] `pnpm test` 全綠（200 tests / 30 files）
- [x] `pnpm check` 六支 gate 全過
- [x] `pnpm build` exit 0
- [ ] 四寬度截圖
- [ ] reduced-motion 降級
- [ ] 倒捲可逆
