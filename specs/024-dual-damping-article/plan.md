# 計畫：雙遲滯捲動進度寫作與可玩舞台（Dual-Damping Scroll Progress）

**狀態**：待施工
**任務級距**：L3 Heavy（新增 inline demo、改 registry／SEO 關鍵詞表、動效依 `AGENTS.md` 0.3 自動升級）
**建立日期**：2027-01-02
**對應作品**：[`coffee-brand`](../../content/projects/coffee-brand.md)（`apps/demos/coffee-roastery`）
**工作期決策**：[`runs/decisions/2027-01-02-dual-damping-article.md`](../../runs/decisions/2027-01-02-dual-damping-article.md)

> 這份文件回答怎麼做。技術選型、檔案異動、資料流。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 產出 | 英中雙語部落格（開發歷程）＋英中雙語靈感庫（可玩成果） | 兩篇互補，一篇記取捨、一篇給可拖曳舞台；各自認領不重複主查詢 |
| 互動舞台 | 2D Canvas + 右側靛藍垂直 bar（拖曳／鍵盤） | 不載 three.js，符合 `design-system/pages/inspiration.md` compact 舞台與 preview 30fps / 3s 預算 |
| 算式 | `apps/web/lib/motion/dual-damping-progress.ts` 純函式 | 與渲染分離，Vitest 直接測阻尼、量化、收斂與決定性；動效本身不做單元測試（`AGENTS.md` 7.3） |
| 封面 | `make-cover.mjs` 新增 `dual-damping` 母題 | 步階輸入＋快慢兩條錯位阻尼曲線與刻度；只讀 `tokens.css`，朱印保留 |

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `specs/024-dual-damping-article/tasks.md` | 施工清單 |
| `runs/decisions/2027-01-02-dual-damping-article.md` | 三段式工作期決策 |
| `apps/web/lib/motion/dual-damping-progress.ts` | 純函式：`stepDamped`、`dualDampingStep`、`shouldCommitProgress`、`stageStyleVars`、`previewProgressAt`；集中 `0.07` / `0.035` / `0.004` / `0.0004` |
| `apps/web/lib/motion/dual-damping-progress.test.ts` | Vitest：遠景落後中景、單調、同 inputs 同輸出、量化門檻、收斂、preview 決定性 |
| `apps/web/components/inspiration/demos/DualDampingProgress.tsx` | 2D Canvas 舞台：右側垂直 bar 拖曳／鍵盤移動目標進度，畫目標／快／慢三線與兩層視差方塊、mono 讀數；preview 3 秒決定性掃描；reduced-motion 只畫一幀 |
| `content/posts/dual-damping-scroll-progress.md` | 英中部落格（`One Scroll Variable, Four Slow Clocks`／`一條捲動變數，四個慢時鐘`） |
| `content/inspirations/dual-damping-progress.md` | 英中靈感庫（`Dual-Damping Scroll Progress`／`雙阻尼捲動進度`） |
| `content/media/dual-damping-scroll-progress-{cover,card,og}.webp` | 部落格三種 preset |
| `content/media/dual-damping-progress-{cover,card,og}.webp` | 靈感庫三種 preset |

### 修改

| 檔案 | 改什麼 |
|---|---|
| `apps/web/scripts/make-cover.mjs` | `THEMES` 顯式加兩筆 `motif: 'dual-damping'`；`coverSvg()` 新增繪製分支 |
| `apps/web/lib/inspiration.ts` | `DEMO_KEYS` 加 `'dual-damping-progress'` |
| `apps/web/components/inspiration/registry.ts` | `REGISTRY` 加 lazy dynamic 匯入 |
| `apps/web/collections/Inspirations.ts` | `inlineKey` select 加選項 |
| `design-system/pages/inspiration.md` | inline demo 清單補一列 |
| `decideLogs/09-seo.md` | 新增 4 列英中主查詢，無 cannibalization |

`content/tags.md` 沿用既有標籤（`gsap`、`motion`、`performance`），不新增。

---

## 資料流

```mermaid
flowchart TD
  Scroll["scrollY / maxScroll"] --> Raw["linearProgress -> raw p"]
  Raw --> Mid["midDamped: damping 0.07"]
  Raw --> Far["farDamped: damping 0.035"]
  Mid --> Quantize{"delta >= 0.004?"}
  Far --> Quantize
  Quantize -->|yes| React["setP + CSS custom properties"]
  Quantize -->|no| Skip["skip render"]
  React --> Three["three.js cameraPose / cup"]
  React --> Svg["RiverbankBackdrop SVG parallax"]
  React --> Text["StoryOverlay opacity & scale"]
  React --> Sky["stageBgAt / city-glow"]
  Demo["Inspiration DualDampingProgress"] --> Math["lib/motion/dual-damping-progress.ts"]
```

---

## 實作順序

1. 文件先行（本檔 + tasks.md + 決策紀錄 + 關鍵詞表）
2. 純函式先 RED 再 GREEN（`dual-damping-progress.ts` + `.test.ts`）
3. `DualDampingProgress.tsx` + demo key 四方一致
4. 兩篇英中雙語文章（AEO 問答骨架＋雙向內部連結）
5. `make-cover.mjs` 新母題＋六篇三 preset＋`coverAlt`
6. 本機同步、目視、全套 gate 與四寬度視覺回歸

---

## 驗收關卡

- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm lint` exit 0
- [ ] `pnpm test` 全綠（含新增純函式案例）
- [ ] `pnpm check` 全 PASS
- [ ] 負向探針：量化與收斂門檻踩線輸入驗證、不存在的 demo key 顯示 fallback
- [ ] 四個 URL 英中目視：封面／alt／舞台拖曳與鍵盤／展牆 hover／reduced-motion
- [ ] 375／768／1024／1440 四寬度無水平溢出
- [ ] 正式站四頁 200、sitemap／canonical／hreflang／JSON-LD 驗證（由使用者 push 與 seed 後）
