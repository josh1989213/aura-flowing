# 計畫：建築日照內容集群（Architecture Daylight Content Cluster）

**狀態**：待施工
**任務級距**：L3 Heavy（three.js／動效／成果舞台互動，依 `AGENTS.md` 0.3 自動升級）
**建立日期**：2026-12-28
**對應規格**：[`specs/002-demo-repertoire/spec.md`](../002-demo-repertoire/spec.md)、[`specs/016-inspiration-interactive-stage/plan.md`](../016-inspiration-interactive-stage/plan.md)、[`specs/017-architecture-tower-scene/plan.md`](../017-architecture-tower-scene/plan.md)
**工作期決策**：[`runs/decisions/2026-12-28-architecture-daylight-content-cluster.md`](../../runs/decisions/2026-12-28-architecture-daylight-content-cluster.md)

> 這份文件回答怎麼做。技術選型、檔案異動、資料流。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 舞台互動 | 共用 `DaylightBar` 垂直滑軌 + 三個 thin demo | 複用 `CardStack3D` 的 `role="slider"`／鍵盤／`FOLLOW` 阻尼契約，避免三份重複 |
| 算式 | `lib/motion/daylight-cluster.ts` 純函式 | 與 three.js／DOM 分離，可 Vitest 直接測；動效本身不做單元測試（`AGENTS.md` 7.3） |
| 渲染 | A/C 用 2D Canvas／SVG，B 舞台按需動態 `import('three')` | 展牆預覽不載 three.js，30fps、DPR ≤ 1.5，符合預算 |
| 色彩 | 滑軌與讀數只用 `--indigo-300`／`--indigo-800`／`--ink-300` | 朱色白名單已用滿 7 處（UX-029），不新增 |

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `specs/018-architecture-daylight-cluster/tasks.md` | 施工清單 |
| `runs/decisions/2026-12-28-architecture-daylight-content-cluster.md` | 三段式工作期決策 |
| `apps/web/lib/motion/daylight-cluster.ts` | 三組純算式（`sectionBand`、`sunVector`、`shadowGroundPoint`、`towerYaw`、`skyWeights`、`visibilityFloor`） |
| `apps/web/lib/motion/daylight-cluster.test.ts` | 邊界／clamp／單調／無除零／取樣點測試 |
| `apps/web/components/inspiration/demos/DaylightBar.tsx` | 共用垂直靛藍滑軌（preview／interactive／reduced 三模式） |
| `apps/web/components/inspiration/demos/DaylightDemos.tsx` | 三個 thin demo 元件，各自 `draw(p)` 與 mono 讀數 |
| `content/posts/section-weighted-daylight.md` | A 開發歷程（英／中） |
| `content/posts/tower-yaw-shadow-sweep.md` | B 開發歷程（英／中） |
| `content/posts/dusk-tower-visibility.md` | C 開發歷程（英／中） |
| `content/inspirations/section-weighted-daylight.md` | A 成果展示（英／中） |
| `content/inspirations/tower-yaw-shadow-sweep.md` | B 成果展示（英／中） |
| `content/inspirations/dusk-visibility.md` | C 成果展示（英／中） |

### 修改

| 檔案 | 改什麼 |
|---|---|
| `apps/web/lib/inspiration.ts` | `DEMO_KEYS` 加 `daylight-sections`、`tower-shadow`、`dusk-visibility` |
| `apps/web/components/inspiration/registry.ts` | `REGISTRY` 加三個 lazy dynamic 匯入 |
| `apps/web/collections/Inspirations.ts` | `inlineKey` 加三個選項 |
| `design-system/pages/inspiration.md` | inline demo 清單补三列 |
| `apps/web/scripts/make-cover.mjs` | `THEMES` 加三筆，`coverSvg()` 加 `sunpath`／`shadow-plan`／`dusk-band` 分支 |
| `content/media/*.webp` | 六篇各三個 preset（cover／card／og） |
| `apps/web/app/sitemap.ts` | `dynamicEntries` 加 `inspirations` collection |
| `apps/web/lib/queries.ts` | `getLocalizedEntries` 接受 `'inspirations'` |
| `apps/web/app/llms.txt/route.ts` | 加 Inspirations 清單 |
| `decideLogs/09-seo.md` | 新增 6 組英中主查詢 |

---

## 資料流

```mermaid
flowchart TD
  Content["content/inspirations/*.md demo block"] --> Loader["content-loader + lexical-from-markdown"]
  Loader --> D1[(D1 inspirations)]
  D1 --> Wall["/inspiration wall"]
  D1 --> Article["/inspiration/slug"]
  Wall --> PreviewCard --> Arbiter["preview-arbiter (3s / 30fps / single)"]
  Article --> DemoStage["DemoStage compact (pinned=false)"]
  Arbiter --> Registry[registry.ts lazy dynamic]
  DemoStage --> Registry
  Registry --> DaylightDemo["DaylightDemos (3 variants)"]
  DaylightDemo --> DaylightBar["DaylightBar (slider + keys)"]
  DaylightDemo --> Math["lib/motion/daylight-cluster.ts"]
```

---

## 實作順序

1. 文件先行（本檔 + tasks.md + 決策紀錄 + 關鍵詞表）
2. 純函式先 RED 再 GREEN（`daylight-cluster.ts` + `.test.ts`）
3. `DaylightBar` 與三個 thin demo
4. Demo key 三方一致 + 頁面清單
5. 三篇部落格 + 三則靈感庫雙語內容
6. 封面三母題與三個 preset、回填 `coverAlt`
7. sitemap／queries／llms.txt 接線
8. 本機同步、目視、全套 gate 與視覺回歸

---

## 驗收關卡

- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm lint` exit 0
- [ ] `pnpm test` 全綠（含新增純函式案例）
- [ ] `pnpm check` 全 PASS
- [ ] 負向探針：不存在的 `inlineKey` 顯示 fallback；違規 `--vermilion` 被 `check:tokens` 擋
- [ ] 六頁英中目視：封面／alt／程式碼／舞台拖曳回拖／鍵盤／展牆 hover／reduced-motion
- [ ] 375／768／1024／1440 四寬度無水平溢出
- [ ] 正式站六頁 200、sitemap／llms.txt／JSON-LD 驗證（由使用者 push 與 seed 後）
