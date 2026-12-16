# 決策 02：技術棧

**狀態**：已定案
**決策日期**：2026-12-05

---

## 決策內容

### 前端

| 項目 | 選擇 |
|---|---|
| 框架 | Next.js（App Router） |
| 動畫 | GSAP（`gsap` + `@gsap/react`） |
| 3D | three.js |
| 樣式 | Tailwind CSS |
| Markdown | `react-markdown` + `remark-gfm` + `rehype-highlight` |

### 後端

| 項目 | 選擇 |
|---|---|
| CMS | Payload CMS 3.x |
| 執行環境 | Cloudflare Workers（透過 `@opennextjs/cloudflare`） |
| 資料庫 | D1（`@payloadcms/db-d1-sqlite` 的 `sqliteD1Adapter`） |
| 媒體 | R2（Payload storage adapter，binding 方式，不需要 API token） |
| 後台語言 | TypeScript |

### 展示專案

| 項目 | 選擇 |
|---|---|
| 框架 | Vite + React + three.js + GSAP（每個 demo 獨立 app） |
| 打包 | 建置後複製到 `apps/web/public/demos/<slug>/` |
| 基礎路徑 | Vite `base: './'`，讓 demo 可在子路徑下運作 |
| 卡片影片 | Playwright `recordVideo` 錄製 + ffmpeg 轉 AV1/WebM，輸出 `apps/web/public/media/demo-cards/`（或 R2） |
| 影片工具 | `@playwright/test`（devDependency）+ 系統 `ffmpeg` |

---

## 理由

### 為什麼是 Payload CMS

評估過四個方案：

| 方案 | 結論 |
|---|---|
| **Payload CMS** | **採用**。官方有 Cloudflare D1 專用 adapter 與一鍵部署範本，CMS 就跑在同一個 Next.js app 裡，前端版面完全不需改動；媒體上傳、圖片 resize、草稿、版本歷史全內建。 |
| Decap / Sveltia（git-based） | 次選但未採用。發佈需 push + 重新部署（1～3 分鐘延遲），媒體要自行外掛 R2，展示專案的多欄位資料用 markdown 陣列維護彆扭。適合作為未來簡化備案。 |
| TinaCMS | 未採用。依賴 TinaCloud 外部 SaaS，免費層有流量上限，且內容需經外部服務，與「私人後台」需求不符。 |
| SonicJS | 暫不採用。Workers 原生且 MIT，但 2026 年才發酵，專案成熟度不足以承載接案用途。 |

### 為什麼 Next.js（而不是純 SPA）

- 部落格需要 SEO 帶自然流量 → 純 Vite SPA 的內容 Google 抓不到
- Next.js 可同時滿足 SSG（首頁 / 作品）與動態渲染（部落格）
- Payload 直接安裝在 Next.js 的 `app/` 資料夾，兩者共存

### 為什麼 GSAP 用 `@gsap/react` 的 `useGSAP()`

GSAP 官方建議以 hook 取得 scope 與自動 cleanup。直接在 `useEffect` 裡用
`gsap.context()` 在 React StrictMode 下容易出現動畫重複執行或動畫中斷。

### 為什麼資料庫是 D1 而非 Postgres

單一管理員、低流量寫入、單一地區使用 → D1 的成本與維運負擔遠低於 Postgres。
代價是單執行緒（寫入需數毫秒）與 read replicas 需另外在 Dashboard 啟用。
Cloudflare 官方文章實測 read replicas 讓 P50 延遲降低 60%。

---

## 已確認的技術事實

### Payload CMS 版本相容性（查閱官方安裝文件）

- Node.js：`^22.23.5 || ^24.22.3 || >=26.13.1`
- Next.js：`15.2.9`–`15.2.x`、`15.3.9`–`15.3.x`、`15.4.11`–`15.4.x`、
  `16.4.5`+（低於 `17.0.0`）
- 官方資料庫 adapter：MongoDB / Postgres / SQLite
  （D1 使用 `@payloadcms/db-d1-sqlite`，為 SQLite adapter 的變體）

### Payload 安裝結構

```
app/
├─ (payload)/      ← Payload 產生的 API 與 admin（自動產生，不需手動維護）
│  ├─ admin/
│  ├─ api/
│  ├─ layout.tsx
│  └─ next.config.js
└─ (frontend)/     ← 自訂前端路由群組
```

`next.config.js` 需用 `withPayload` 插件，且必須是 ESM
（`"type": "module"` 或副檔名 `.mjs`）。

### Payload 已知限制

- **SQLite adapter 預設關閉 transactions**（`transactionOptions: false`）。
  官方說開啟會造成 database locking 問題。影響：多步驟寫入非原子。
- **GraphQL 在 Workers 上不保證可用**（上游 `workerd#5175` 問題）。
  → 只使用 REST API 與 Local API。
- **D1 唯一缺少的欄位型別是 Point**（Payload 官方註明「SQLite 尚未支援」）。
- Worker size 上限 64 MiB（未壓縮），Payload + Lexical + sharp 會逼近此限制。

### three.js / GSAP 效能守則（實作時必須遵守）

- three.js 以動態 `import()` 載入，只在需要時初始化，避免拖慢 LCP
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`，行動裝置降到 1.5
- 離開頁面時 `renderer.dispose()` + `cancelAnimationFrame`
- `gsap.matchMedia()` 區分桌機 / 行動的動畫差異
- 尊重 `prefers-reduced-motion`，直接呈現靜態版本且不載入 three.js
- 展示專案以 `ssr: false` 動態載入（Client Component wrapper）

---

## 目錄結構

```
aura-flowing/
├─ apps/
│  ├─ web/                      # Next.js 主站 + Payload
│  │  ├─ app/
│  │  │  ├─ (payload)/          # Payload API + /admin 後台
│  │  │  ├─ (frontend)/
│  │  │  │  ├─ page.tsx        # 首頁
│  │  │  │  ├─ works/
│  │  │  │  ├─ blog/
│  │  │  │  ├─ about/
│  │  │  │  └─ contact/
│  │  │  ├─ demo/[slug]/       # 全螢幕體驗頁
│  │  │  └─ sitemap.ts
│  │  ├─ components/
│  │  │  ├─ three/              # Hero 場景
│  │  │  ├─ gsap/               # ScrollTrigger 動畫模組
│  │  │  └─ ui/
│  │  ├─ public/
│  │  │  └─ demos/              # 展示專案實際檔案（建置產出）
│  │  ├─ payload.config.ts
│  │  ├─ open-next.config.ts
│  │  └─ wrangler.jsonc
│  └─ demos/                    # 展示專案原始碼（各自獨立 Vite app）
│     ├─ architecture-studio/
│     ├─ coffee-roastery/
│     ├─ saas-product/
│     └─ skincare-brand/
├─ scripts/
│  └─ build-demos.mjs           # 打包所有 demo 到 web/public/demos/
└─ decideLogs/
```

---

## 取捨

- **Payload 而非自刻後台**：多了一個相依套件與一份設定檔，換來媒體上傳、
  圖片處理、草稿、版本歷史、關聯欄位全部免寫程式。
- **D1 而非 Postgres**：省下資料庫與連線池的維運，換來單執行緒寫入限制。
- **Next.js 而非純 Vite SPA**：多一層建置與 OpenNext 設定，換來部落格的 SEO。
