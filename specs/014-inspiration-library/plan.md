# Plan：靈感庫（Inspiration Library）

> 對應 spec：[`spec.md`](spec.md) · 任務清單：[`tasks.md`](tasks.md)

## 一、檔案異動清單

### 新增（apps/web）

| 檔案 | 內容 |
|---|---|
| `collections/Inspirations.ts` | `inspirations` collection（versions/drafts、SEO group、hooks 同 posts） |
| `lib/inspiration.ts` | 純函式：排序、技術棧篩選、從 content 取第一個 demo、demo 步驟、FAQ 抽取、demo 路徑白名單 |
| `lib/preview-arbiter.ts` | 單例預覽狀態機（3s / 30fps / DPR 1.5 常數） |
| `lib/relationship.ts` | 純 `populated<T>`，供 client component 解析關聯欄位而不拉進 Payload 設定 |
| `components/inspiration/PreviewContext.tsx` | `activeId` 單例 context + `claim/release` |
| `components/inspiration/PreviewCard.tsx` | 卡片預覽：hover / tap / IO / visibilitychange 三重門 |
| `components/inspiration/WallGrid.tsx` | 展牆網格與 `WallFilter` |
| `components/inspiration/DemoStage.tsx` | 成果舞台：工具列、replay、code toggle、fallback、reduced-motion |
| `components/inspiration/registry.ts` | `inlineKey` → lazy component 對照表 |
| `components/inspiration/demo-types.ts` | demo 共用型別與 `DemoHandle` |
| `components/inspiration/code.ts` | 程式碼高亮與截斷的純函式 |
| `components/inspiration/demos/HoverInk.tsx` | GSAP 內嵌 demo |
| `components/inspiration/demos/InkParticles.tsx` | three.js 內嵌 demo（動態 `import('three')`） |
| `public/inspiration-demos/ink-particles/index.html` | iframe 沙盒 demo（30fps clamp、DPR 1.5、`noindex`） |

### 新增（其他）

| 檔案 | 內容 |
|---|---|
| `specs/014-inspiration-library/spec.md` `plan.md` `tasks.md` | 本批文件 |
| `design-system/pages/inspiration.md` | 兩頁的介面覆寫規格 |
| `runs/decisions/2026-12-23-inspiration-library.md` | 工作期決策 |

### 修改

| 檔案 | 改動 |
|---|---|
| `apps/web/payload.config.ts` | 註冊 `Inspirations` |
| `apps/web/lib/queries.ts` | `getInspirations` `getInspirationBySlug` `getRelatedInspirations` `getAdjacentInspirations`；`resolveLocalizedSlug` / `getLocalizedEntries` 加入 `inspirations` |
| `apps/web/lib/jsonld.ts` | `techArticleJsonLd` `howToJsonLd` `faqJsonLd` `collectionPageJsonLd` `itemListJsonLd` |
| `apps/web/components/blog/RichText.tsx` | `demoStage` / `codeSample` block 渲染 |
| `apps/web/components/ui/FilterBar.tsx` | 新增 `param` 與 `label` 選用屬性（沿用 URL 狀態模式） |
| `apps/web/components/layout/Nav.tsx` | 導覽列加入 `/inspiration` |
| `apps/web/messages/en.json` `zh-TW.json` | `nav.inspiration` 與 `inspiration.*` |
| `apps/web/app/sitemap.ts` | 靜態 `/inspiration` 與動態 inspirations 條目 |
| `apps/web/app/robots.ts` | 阻擋 `/inspiration-demos` |
| `design-system/pages/README.md`、`decideLogs/03-site-layout.md`、`decideLogs/08-content-model.md`、`AGENTS.md`、`decideLogs/README.md` | 路由表、collection、索引 |
| `runs/DEV/12-2026/23-dev.md` | 當日紀錄 |

## 二、技術選型

| 問題 | 選擇 | 理由 |
|---|---|---|
| 預覽狀態 | 純 reducer + Context | 可單元測試（L2 的 TDD 要求），且只有一個 `activeId` 來源，不會各卡自顧自播 |
| three.js | 動態 `import('three')` | reduced-motion / saveData 時完全不請求 chunk（紅線 4.2） |
| iframe demo | `public/inspiration-demos/` + `sandbox="allow-scripts"` | 與主站 bundle 隔離，不含 `allow-same-origin` |
| 相關文章 | 以 `tags` 交集計分 | 重用既有 taxonomy，不另建 relation |
| 上下篇 | 以 `publishedAt` 排序 | 與部落格一致 |

## 三、資料流

```
D1 (inspirations) → lib/queries.ts (locale-aware)
  ├→ /inspiration 列表 → WallGrid → PreviewCard → PreviewContext（單例）
  └→ /inspiration/[slug] → RichText
        ├→ demoStage block → DemoStage → registry (inline) 或 iframe
        └→ codeSample block → <pre>
     jsonld：TechArticle + HowTo（有 stage 步驟）+ FAQPage（有 FAQ 段）
```

## 四、風險

| 風險 | 對策 |
|---|---|
| client component 拉到 Payload 設定（`node:assert`） | `lib/relationship.ts` 只放純函式；`lib/payload.ts` 反向 re-export |
| 多張卡同時跑動畫 | `PreviewContext` 只有一個 `activeId`，`claim` 會先 `release` 舊的 |
| 手機長按 / 捲動時殘留動畫 | IntersectionObserver + `visibilitychange` + tap 再點即停 |
| 分頁背景仍耗電 | `document.hidden` 時釋放；回到前景不自動重播 |
| iframe 被索引 | `robots.ts` 阻擋 + 頁面 `noindex, nofollow` |

## 五、驗證方式

- 單元：`lib/inspiration.test.ts`、`lib/preview-arbiter.test.ts`、`lib/jsonld.test.ts`
- 元件：`RichText.test.tsx`（block 渲染）
- 靜態 gate：`node scripts/check-all.mjs`
- 建置：`pnpm --filter web build`
- 人工：hover / tap / 捲出 / 切分頁 / reduced-motion / saveData 的節能行為
