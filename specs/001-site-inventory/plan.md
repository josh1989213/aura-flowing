# 計畫：網站頁面清單與內容模型

**狀態**：實作中
**任務級距**：L3 Escape Hatch
**建立日期**：2026-12-07
**對應規格**：[spec.md](./spec.md)

> 這份文件回答**怎麼做**。技術選型、檔案異動、資料流。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 頁面清單的權威來源 | `decideLogs/03-site-layout.md` 的路由表 + `design-system/pages/README.md` 總表 | 路由表是架構層既有事實來源，改它比另立新檔更容易被查到 |
| 頁面規格檔名 | `design-system/pages/<key>.md`，key 為語意名而非路由字面 | `/works/[slug]` 與 `/works` 共用一份 `works.md`，避免規格爆炸 |
| 語系路由 | 預設語系 `en` 無前綴、`zh-TW` 有 `/zh-TW` 前綴 | 英文是主要接案語系，前綴會讓既有分享連結與 SEO 權重全部要重建 |
| Payload 多語欄位 | 原生 `localized: true` | 官方支援、REST 回應結構標準、Lexical 與 upload 欄位都能直接用 |
| 翻譯來源 | 純 Payload 欄位，不用 next-intl | 內容型文字（文章、專案、站名）本來就在 Payload，UI 字串才用 next-intl |
| Gate 實作 | 新增 `scripts/check-page-specs.mjs`，解析 markdown 表格 | 文件是 markdown，gate 直接解析同一份來源，不另建中間格式 |
| Gate 資料來源 | 直接讀 `decideLogs/03` 路由表與 `decideLogs/08` collection 表 | 同上，避免第二份事實來源 |

> 語系前綴策略與既有 `AGENTS.md` 4.4「所有 UI 字串走 locale 欄位或 next-intl」
> 不衝突：那一條管的是元件裡的字串，這裡管的是路由與內容欄位。

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `specs/001-site-inventory/spec.md` | 為什麼、兩個以上使用者情境、FR-001 起、可量化成功標準、假設與邊界 |
| `specs/001-site-inventory/plan.md` | 本檔 |
| `specs/001-site-inventory/tasks.md` | 原子步驟，每項有驗收方式 |
| `decideLogs/07-i18n-routing.md` | locale 前綴路由、預設語系無前綴、hreflang、語系切換、渲染策略 |
| `decideLogs/08-content-model.md` | 5 個 collection 的完整欄位規格、共用欄位規則、D1 對內容模型的影響 |
| `design-system/pages/README.md` | 頁面規格索引 + 頁面清單總表（路由 × 對象 × 區塊 × 內容來源） |
| `design-system/pages/about.md` | About 頁獨立規格 |
| `design-system/pages/admin.md` | Payload 後台版面規格 |
| `design-system/pages/not-found.md` | 404 / error / loading 三種狀態規格 |
| `scripts/check-page-specs.mjs` | 路由↔規格↔collection 三方對應 gate |
| `runs/decisions/2026-12-07-site-inventory.md` | 本次工作期決策（三段式） |

### 修改

| 檔案 | 改什麼 | 影響範圍 |
|---|---|---|
| `decideLogs/03-site-layout.md` | 路由表改為 locale 化兩組；補 404/error/admin/sitemap/robots/og；demo 數量定案 4；補「頁面 × 內容來源」對照表；補 `/demo/` vs `/demos/` 用語表 | 架構層事實來源，gate 以此為輸入 |
| `design-system/pages/home.md` | 補「內容來源」段；語系切換器位置 | 首頁實作依據 |
| `design-system/pages/works.md` | 補「內容來源」段；篩選 query 與 locale 前綴共存 | 作品頁實作依據 |
| `design-system/pages/blog.md` | 補「內容來源」段；`readingTime` 改為 computed；locale 化的 slug | 部落格實作依據 |
| `design-system/pages/demo.md` | 補「內容來源」段；`/demos/` 資產路徑用語 | 體驗頁實作依據 |
| `design-system/pages/contact.md` | 移除 `/about` 內容（移到 `about.md`）；語系切換器補 locale 規則 | 聯絡頁實作依據 |
| `design-system/DECISIONS.md` | 新增 UX-020（雙語 locale 路由）、UX-021（頁面清單與內容模型的權威來源）、UX-022（demo 數量定為 4） | 介面層決策索引 |
| `design-system/MASTER.md` | 第九節補 404/error 的色彩與排版引用（僅在沿用既有 token 時補說明） | 視覺真實來源 |
| `AGENTS.md` | 第 3 節事實來源索引新增 07、08 與 `design-system/pages/README.md`；第 7.4 節新增 `check:pages`；第 8 節規格體系表新增本 spec；第 9 節 gate 表新增新 gate | agent 常駐入口 |
| `decideLogs/README.md` | 索引新增 07、08；設計系統段補 pages 說明；gate 表新增一列 | 架構決策索引 |
| `decideLogs/05-agent-rules.md` | gate 表補上頁面規格與埠號一致性兩支 | 架構層 gate 說明 |
| `.cursor/rules/030-workflow-conventions.mdc` | 檔案清單新增六支 gate；Payload 結構段補 locale 欄位規則 | 開發慣例 |
| `.cursor/rules/042-verification.mdc` | 驗證指令表新增頁面規格 gate；負向探針段補三條探針撰寫規則 | 完工驗證 |
| `.cursor/rules/043-uiux-gate.mdc` | 「三支 gate」改為六支的敘述修正 | gate 說明一致性 |
| `.cursor/rules/045-local-dev.mdc` | `check-all.mjs` 的 gate 數量改為六支 | 說明一致性 |
| `specs/README.md` | gate 清單同步 | 規格撰寫規範 |
| `runs/feedback/20261207-probe-mutation-silent-failure.md` | 本次負向探針的教訓（探針沒改到檔案卻看起來像 gate 失效） | session 教訓 |
| `runs/DEV/12-2026/07-dev.md` | 本次 session 的開發流水帳 | 流水帳 |
| `scripts/check-all.mjs` | 掛入新 gate | gate orchestrator |
| `package.json` | 新增 `check:pages` 指令 | 快捷指令 |

### 刪除

| 檔案 | 為什麼 |
|---|---|
| （無） | 本次只新增與修改，不刪除既有文件 |

---

## 資料流

```mermaid
graph LR
  editor["Payload 後台 /admin"] -->|REST 寫入| d1[("D1<br/>Posts / Projects / Settings")]
  editor -->|媒體上傳| r2[("R2<br/>封面 / 縮圖 / OG")]
  d1 -->|REST 讀取| page["Next.js 頁面<br/>(payload) 佈局層"]
  r2 --> page
  build["apps/demos/*<br/>Vite build"] -->|建置產出| static["Workers Static Assets<br/>/demos/{slug}/"]
  static --> iframe["/demo/{slug} 的 iframe"]
  page -->|slug 查詢| route["路由表<br/>decideLogs/03 + pages/README.md"]
```

D1 只在 Payload 的讀寫路徑被觸碰；R2 只在媒體上傳與讀取被觸碰；
靜態展示專案完全不經過 Payload。

規格資料流（本次文件的實際產出）：

```mermaid
graph TD
  dl07["decideLogs/07-i18n-routing.md"] --> dl03["decideLogs/03-site-layout.md"]
  dl08["decideLogs/08-content-model.md"] --> dl03
  dl03 --> pages["design-system/pages/*.md"]
  dl08 --> pages
  pages --> gate["scripts/check-page-specs.mjs"]
  dl03 --> gate
  dl08 --> gate
  gate --> all["scripts/check-all.mjs"]
```

---

## 實作順序

1. 寫 `specs/001-site-inventory/spec.md`（不含實作細節，只寫為什麼與需求）
2. 寫 `decideLogs/07-i18n-routing.md`（先定路由，因為路由表被其他文件依賴）
3. 寫 `decideLogs/08-content-model.md`（collection 欄位）
4. 更新 `decideLogs/03-site-layout.md`（把 07、08 的結果整合進路由表與內容對照表）
5. 新增 `design-system/pages/README.md`（頁面清單總表）
6. 新增 `design-system/pages/about.md`、`admin.md`、`not-found.md`
7. 更新既有 5 份 `design-system/pages/*.md`（補內容來源段與 locale 調整）
8. 更新 `design-system/DECISIONS.md`（UX-020/021/022）
9. 新增 `scripts/check-page-specs.mjs` 並掛進 `scripts/check-all.mjs`
10. 更新 `AGENTS.md`、`decideLogs/README.md`、`.cursor/rules/` 的索引
11. 寫 `runs/decisions/2026-12-07-site-inventory.md`

> 順序要讓每一步都能獨立驗收。第 9 步之前 gate 還不存在，
> 文件一致性靠人工比對；第 9 步之後由 gate 接手。

---

## 設計系統對應

本次只新增規格文件，不動 UI。既有頁面規格沿用的 token 不變，
以下列出 404 / error 頁會用到的既有 token，確認不需要新增：

| UI 元素 | 對應 token／元件 | 來源 |
|---|---|---|
| 404 頁背景 | `--sumi-900` | `MASTER.md` 3.1 |
| 404 頁主文字 | `--ink-100`（對比 18.97） | `MASTER.md` 3.2 |
| 404 頁次要文字 | `--ink-300`（對比 9.55） | `MASTER.md` 3.2 |
| 404 返回連結 | `--indigo-300`（對比 6.30） | `MASTER.md` 3.2 |
| 直排標籤 | 既有 `VerticalLabel` 裝置 | `MASTER.md` 5.4(a) |
| 分隔線 | 1px `--sumi-600` | `MASTER.md` 3.1 |

> 動 UI 前確認這張表填得完。填不出來代表還沒想清楚視覺。

---

## 測試計畫

| 層 | 測什麼 | 工具 |
|---|---|---|
| 單元 | 本次無純函式產出 | — |
| 元件 | 本次無元件產出 | — |
| 視覺 | 本次不動視覺值 | `node scripts/check-contrast.mjs` |
| 規則 | 索引一致性 + 頁面規格對應 | `node scripts/check-rules-index.mjs`、`node scripts/check-page-specs.mjs` |
| 整合 | 本次無應用程式碼 | — |

**本次的「測試」是 gate 本身**。依 `043-uiux-gate.mdc` 與
`runs/feedback/20261206-rules-index-drift.md` 的教訓，
新 gate 必須用違規檔做負向探針測過：

| 探針 | 預期 | 驗證的檢查 |
|---|---|---|
| 路由表指到不存在的規格檔 | 被擋 | 路由 → 規格 |
| 在 `design-system/pages/` 放一份沒有對應路由的規格 | 被擋 | 規格 → 路由 |
| 規格的內容來源寫了不存在的 collection | 被擋 | collection 名稱存在性 |
| 規格的內容來源寫了 collection 上不存在的欄位 | 被擋 | 欄位存在性 |
| 規格缺少「內容來源」段落 | 被擋 | 段落必填 |
| zh-TW 路由不符合 `/zh-TW` 前綴規則 | 被擋 | locale 路由規則 |
| 同一條路由出現兩次 | 被擋 | 路由唯一性 |
| 路由表的列少一欄 | 被擋 | 表格結構完整性 |
| pages README 漏列一份規格 | 被擋 | 索引與磁碟一致 |
| 全部還原 | PASS | 不是無差別攔截 |

探針以「整行」為單位操作並在取代後比對前後是否不同，
避免因為換行符（CRLF vs LF）讓替換靜默失敗。
探針斷言同時檢查 exit code 與失敗原因，不只看 exit code。
細節見 `runs/feedback/20261207-probe-mutation-silent-failure.md`。

---

## 風險與緩解

| 風險 | 影響 | 緩解 |
|---|---|---|
| Payload 原生 `localized: true` 在 D1 上的行為未實測 | 中 | 列入 spec 的 NEEDS CLARIFICATION，P1 初始化時實測定案 |
| 頁面清單過度細化，日後維護成本高 | 中 | 靠 gate 自動檢查對應關係，把維護成本壓在改一份檔案 |
| gate 只擋「缺規格」，擋不住「規格內容寫錯」 | 低 | 內容層面的正確性靠 spec 的驗收方式與人工審查，gate 負責結構性對應 |
| 雙語讓 SSG 路徑翻倍 | 低 | 首頁與作品頁維持 SSG，部落格維持動態 + 快取 |

---

## 驗收關卡

- [ ] `node scripts/check-page-specs.mjs` exit 0
- [ ] `node scripts/check-all.mjs` exit 0
- [ ] `node scripts/check-rules-index.mjs` exit 0
- [ ] `node scripts/check-contrast.mjs` exit 0
- [ ] 負向探針四種情境都被擋下，且探針已刪除
- [ ] 對應文件已同步更新
- [ ] `specs/001-site-inventory/tasks.md` 全部項目已勾選
