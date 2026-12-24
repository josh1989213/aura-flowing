# 計畫：靈感庫互動舞台（Inspiration Interactive Stage）

**狀態**：實作中
**任務級距**：L3 Heavy（GSAP 動效，依 AGENTS.md 0.3 自動升級）
**建立日期**：2026-12-24
**對應規格**：[`specs/014-inspiration-library/plan.md`](../014-inspiration-library/plan.md)、[`specs/015-inspiration-card-stack-3d/plan.md`](../015-inspiration-card-stack-3d/plan.md)
**介面決策**：[`UX-030`](../../design-system/DECISIONS.md#ux-030)
**工作期決策**：[`runs/decisions/2026-12-24-card-stack-interactive.md`](../../runs/decisions/2026-12-24-card-stack-interactive.md)

> 靈感庫的條目標題是效果名稱，舞台是可玩的：展牆 hover 隨指標反應
> （保留 3 秒預算），文章頁舞台可用指標、點擊與鍵盤操作。

## 決定摘要

- **標題＝效果名稱**：`Card Stack 3D` / `卡片堆疊 3D`，句子式標題退場。
- **展牆預覽均速**：3 秒內抽走前 1–2 張卡，不隨游標位置跳段。
- **文章頁舞台垂直捲軸 bar**：拖曳右側靛藍 bar 往下抽卡、往上回卡；
  不再用水平指標或點擊跳轉。
- **算式留在純函式**：`progressFromPointer`、`advanceProgress` 可測。
- **流程防呆**：新增 `050-inspiration-authoring` 規則與
  `aura-inspiration-post` 技能，並更新索引。

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `.cursor/rules/050-inspiration-authoring.mdc` | 靈感庫撰寫規則 |
| `.cursor/skills/aura-inspiration-post/SKILL.md` | 端到端流程 |
| `specs/016-inspiration-interactive-stage/plan.md` | 本檔 |
| `specs/016-inspiration-interactive-stage/tasks.md` | 施工清單 |
| `runs/decisions/2026-12-24-card-stack-interactive.md` | 工作期決策 |

### 修改

| 檔案 | 改什麼 | 影響範圍 |
|---|---|---|
| `apps/web/lib/motion/card-stack.ts` | 新增 `progressFromPointer`、`advanceProgress` | 舞台與展牆共用 |
| `apps/web/lib/motion/card-stack.test.ts` | 新增 7 個案例 | 單元測試 |
| `apps/web/components/inspiration/demos/CardStack3D.tsx` | 三模式：pinned / preview / interactive | 展牆與舞台 |
| `content/inspirations/card-stack-3d.md` | 標題、摘要、caption、內文定位 | 內容 |
| `design-system/pages/inspiration.md` | AEO 第 1 條、舞台互動說明、demo 清單 | 規格 |
| `design-system/DECISIONS.md` | 新增 `UX-030` | 介面決策 |
| `AGENTS.md` | 規則與技能索引、4.5 紅線 | 入口 |
| `.cursor/rules/046-content-publishing.mdc` | 註明只管 `/blog` | 範圍 |
| `.cursor/skills/aura-blog-post/SKILL.md` | Step 0 導向靈感庫流程 | 範圍 |

## 資料流

```mermaid
flowchart TD
  Content["content/inspirations/card-stack-3d.md demo block"] --> Loader[content-loader + lexical-from-markdown]
  Loader --> D1[(D1 inspirations)]
  D1 --> Wall["/inspiration wall"]
  D1 --> Article["/inspiration/slug"]
  Wall --> PreviewCard --> Registry[registry.ts lazy dynamic]
  Article --> DemoStage["DemoStage compact"]
  DemoStage --> Registry
  Registry --> Demo[CardStack3D]
  Demo --> Math["lib/motion/card-stack.ts"]
  Demo --> Mode{props}
  Mode -->|"preview"| Steady["steady 3s peel, 0 to 0.45"]
  Mode -->|"pinned=false"| Bar["vertical scrollbar drag + keys"]
  Mode -->|"pinned"| Pin["ScrollTrigger pin + scrub 300%"]
  Mode -->|"reduced motion"| Rest["static staircase"]
```

## 實作順序

1. 內容：標題、摘要、caption（先改文件，再改程式）
2. 純函式與測試（先 RED 再 GREEN）
3. `CardStack3D` 三模式
4. 規則、技能、索引
5. 設計文件與 UX-030
6. 本機同步與驗證、全套 gate

## 測試計畫

| 層 | 測什麼 | 工具 |
|---|---|---|
| 單元 | 指標映射、步進與 clamp、單卡除零 | Vitest |
| 頁面 | 路由 ↔ 規格 ↔ collection | `check:pages` |
| 規則 | 索引一致 | `check:rules` |
| 視覺 | 朱色白名單、無硬編碼色 | `check:tokens` |
| 人工 | 四寬度、展牆 hover、舞台互動、reduced-motion | 截圖記錄 |

動效本身不做單元測試（AGENTS.md 7.3）。

## 風險與緩解

| 風險 | 影響 | 緩解 |
|---|---|---|
| 舞台互動搶走頁面捲動 | 體驗 | 只監聽舞台內指標，不 `preventDefault` 垂直捲動 |
| 展牆預覽持續耗能 | 效能 | 保留 3 秒預算與三道 gate |
| 指標追隨在觸控裝置無效 | 可用性 | 點擊與鍵盤可推進；觸控走 tap-to-play |
| 文件改了索引沒改 | gate 失敗 | 收尾跑 `pnpm check` |

## 驗收關卡

- [ ] `pnpm test` 全綠（含 7 個新案例）
- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm lint` exit 0
- [ ] `pnpm check` 六支 gate 全過
- [ ] `pnpm build` exit 0
- [ ] 四寬度目視：展牆 hover、舞台互動、reduced-motion
- [ ] 負向探針：不存在的 `inlineKey` 顯示 fallback
