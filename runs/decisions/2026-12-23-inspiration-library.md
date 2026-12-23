# Decision：靈感庫（Inspiration Library）

## 背景

部落格與作品頁都接不住「單一技術手法 + 當場可玩的成果 + 可抄走的程式碼」。
使用者要求新增靈感庫，並在 brainstorming 中先選定文章頁 UI/UX 方案 A（工作坊）、
列表頁方案 1（展牆），再要求「點 A、B 就停止」的強效節能手段。
級距 L3 Escape Hatch：新頁面、新 collection、動效、SEO/AEO。

## 選項與決定

### 路由

- 選項：併入 `/blog` 的 category／獨立路由但不進導覽／獨立路由並進導覽
- **決定：獨立路由 `/inspiration` 並進導覽列**

理由：內容單位不同（技術筆記 vs 散文），篩選維度也不同（技術棧 vs 文章）。
共用 `/blog` 會讓兩者的 JSON-LD 與篩選互相牽制。

### 文章頁 UI/UX

- **決定：方案 A「工作坊」**：`--washi` 閱讀欄寬，成果舞台是全寬 `--sumi-900` 暗塊，
  形成「亮 → 暗 → 亮」節奏。

### 列表頁 UI/UX

- **決定：方案 1「展牆」**：`--sumi-900` 暗底，16:10 封面，1px 分隔線不用卡片框。

### 預覽節能

- 選項 A：每張卡各自管理自己的動畫
- 選項 B：全域單例仲裁
- **決定：選項 B**，且三重門全部要開才啟動：

| 門 | 為什麼 |
|---|---|
| hover（桌機）／tap（手機） | 使用者意圖 |
| IntersectionObserver | 捲出視窗即停，看不見的動畫沒有意義 |
| `visibilitychange` | 分頁在背景時 rAF 仍會被排程，必須主動停 |

追加限制：`dpr <= 1.5`、30fps、3 秒或一輪即停、`renderer.dispose()` +
`cancelAnimationFrame()`、reduced-motion 與 `saveData` 完全不建立預覽。

### 成果舞台的模式

- **決定：兩種都支援**（`inline` 與 `iframe`），由 `demoStage` block 的欄位決定。
  `inline` 給能與站上共用樣式與 token 的小 demo；`iframe` 給需要完全隔離
  （自己的 three.js 版本、自己的 CSS reset）的 demo。

### 內容關聯

- **決定：重用既有 `tags` 作為技術棧**，不另建 taxonomy。
  相關文章以 tags 交集計分。

## 影響

- 新增 `inspirations` collection；`payload.config.ts` 與 `payload-types.ts` 變動。
- 新增路由 `/inspiration`、`/inspiration/[slug]`（含 zh-TW），導覽列多一項。
- `lib/relationship.ts` 成為純關聯解析的唯一出口；`lib/payload.ts` 反向 re-export。
- `FilterBar` 從 `/works` 專用變成通用（新增 `param` / `label`）。
- `sitemap.xml` 與 `robots.txt` 有新的條目與阻擋路徑。
- 不改色彩 token、朱色白名單與既有動效常數。
