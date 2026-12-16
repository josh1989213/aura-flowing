# 計畫：展示專案改版為五個品牌敘事 demo

**狀態**：草稿
**任務級距**：L3 Escape Hatch
**建立日期**：2026-12-15
**對應規格**：[spec.md](./spec.md)

> 這份文件回答**怎麼做**。技術選型、檔案異動、資料流。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| demo 技術 | Vite + React + GSAP + three.js（沿用） | 與既有技術棧一致，每個 demo 獨立 app |
| 卡片預覽 | 預錄影片（WebM/AV1，H.264 fallback） | 不用每個 demo 寫 preview 模式，手機也能播 |
| hover 互動 | `video.currentTime` 隨滑鼠 X 位置 scrub | 手感最強，且不需要額外的 iframe 載入 |
| 影片錄製 | Playwright `recordVideo` + ffmpeg | 可重錄、可版本化，不依賴人工錄影 |
| 產業篩選 | URL query `?industry=` | 可分享、可 SEO，與既有 `?tag=` 模式一致 |

> 此選擇取代 UX-022，屬架構層改變，已寫入
> [`runs/decisions/2026-12-15-demo-repertoire.md`](../../runs/decisions/2026-12-15-demo-repertoire.md)
> 與 `design-system/DECISIONS.md` 的 UX-024 / UX-025。

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/demos/architecture-studio/` | 建築事務所 demo（一頁式） |
| `apps/demos/coffee-roastery/` | 咖啡烘焙 demo（一頁式） |
| `apps/demos/saas-product/` | SaaS 產品 demo（一頁式） |
| `apps/demos/skincare-brand/` | 保養品品牌 demo（一頁式） |
| `scripts/record-demos.mjs` | Playwright 錄製卡片影片並用 ffmpeg 轉檔 |
| `apps/web/public/media/demo-cards/` | 錄製產出（影片 + poster），或上傳 R2 |

### 修改

| 檔案 | 改什麼 | 影響範圍 |
|---|---|---|
| `design-system/DECISIONS.md` | UX-022 標記取代；新增 UX-024、UX-025 | 設計系統 |
| `decideLogs/02-tech-stack.md` | demo 目錄、影片管線 | 建置 |
| `decideLogs/03-site-layout.md` | demo 表、卡片呈現 | 路由與版面 |
| `decideLogs/07-i18n-routing.md` | slug 範例 | i18n |
| `decideLogs/08-content-model.md` | `projects` 新欄位、`media` 影片 | 內容模型 |
| `design-system/pages/works.md` | 影片卡片、產業篩選 | 作品頁 |
| `design-system/pages/home.md` | 精選卡規格 | 首頁 |
| `design-system/pages/demo.md` | 本站 demo 直連 | 體驗頁 |
| `design-system/pages/admin.md` | 欄位分組 | 後台 |
| `.cursor/rules/010-visual-system.mdc` | globs 收斂至 `apps/web/**` | 規則 |
| `.cursor/rules/030-workflow-conventions.mdc` | demo 清單 | 規則 |
| `AGENTS.md` | P4 五個 demo | 入口 |
| `scripts/check-visual-tokens.mjs` | 排除產業 demo | gate |

### 刪除

| 檔案 | 為什麼 |
|---|---|
| `apps/demos/particle-morph/` | 已被產業敘事取代（若已存在） |
| `apps/demos/scroll-product/` | 同上 |
| `apps/demos/magnetic-cursor/` | 同上 |
| `apps/demos/shader-gradient/` | 同上 |

---

## 資料流

```
Payload projects ─┬─ cardVideo ── R2 ── <video> (hover scrub)
                  ├─ cardPoster ─ R2 ── poster / reduced-motion
                  ├─ industry ──────── 篩選列 ?industry=
                  └─ demoKind ──────── embedded → /demo/[slug]
                                       site     → /

scripts/record-demos.mjs
  demo dev server ─ Playwright 捲動腳本 ─ WebM ─ ffmpeg ─ AV1/WebM + poster
                 ────────────────────────────────────────────→ media/demo-cards/
```

---

## 實作順序

1. 決策與文件同步（DECISIONS、decideLogs）
2. 內容模型欄位
3. 卡片元件（影片 + scrub + 降級）
4. 四個產業 demo 各自開發（各自一份規格）
5. Playwright 錄製腳本

> 順序要讓每一步都能獨立驗收。

---

## 設計系統對應

| UI 元素 | 對應 token／元件 | 來源 |
|---|---|---|
| 卡片框線 | `--sumi-600` | `MASTER.md` 7.2 |
| 產業標籤 | mono 11px `--ink-500` | `MASTER.md` 7.2 |
| 卡片 CTA | `--indigo-300` → hover 藍底白字 | `MASTER.md` 7.2 |
| 篩選選中項 | `--indigo-800` 底 + `--ink-100` | `pages/works.md` |
| 產業 demo 品牌色 | 各自 demo 的 token 檔 | 不受 `MASTER.md` 約束 |

---

## 測試計畫

| 層 | 測什麼 | 工具 |
|---|---|---|
| 單元 | 產業篩選的 query 解析、卡片連結目標（site / embedded） | Vitest |
| 元件 | 卡片在無影片時退回 poster、reduced-motion 分支 | Vitest + RTL |
| 視覺 | 卡片規格合規 | `pnpm check:tokens` |
| 規則 | 索引一致性 | `pnpm check:rules` |
| 整合 | 五個 demo 的路由與 iframe | Playwright |

> 動效與 three.js 場景不做單元測試，走視覺回歸與人工驗收。

---

## 風險與緩解

| 風險 | 影響 | 緩解 |
|---|---|---|
| 舊 slug 殘留 | 文件不一致 | 最後全文搜尋驗證，歷史紀錄明文保留 |
| demo 品牌色被 gate 誤擋 | 無法建置 | 010 globs 收斂 + 掃描排除 + 負向探針 |
| 影片 scrub 在 Safari 卡 | 手感變差 | 短片、低解析度、H.264 fallback |

---

## 驗收關卡

- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm lint` exit 0
- [ ] `pnpm test` 全綠
- [ ] `pnpm check:contrast` 無違規
- [ ] `pnpm check:tokens` 0 違規
- [ ] `pnpm check:rules` 索引與磁碟一致
- [ ] `pnpm check:pages` 一致
- [ ] `pnpm check:mcp` 無違規
- [ ] `pnpm build` exit 0
- [ ] 對應文件已同步更新
