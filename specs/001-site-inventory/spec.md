# 規格：網站頁面清單與內容模型

**狀態**：規格中
**任務級距**：L3 Escape Hatch
**建立日期**：2026-12-07

> 這份文件回答**為什麼做**與**要做成什麼**。
> 不寫框架、API、檔案結構——那些在 `plan.md`。

---

## 背景

aura-flowing 已經有兩層文件，但兩層對不上。

架構層 `decideLogs/03-site-layout.md` 有一張 9 條路由的頁面結構表，
介面層 `design-system/pages/` 只有 5 份頁面規格（home / works / blog / demo / contact）。
差在哪裡：

| 缺口 | 現況 | 後果 |
|---|---|---|
| 語系路由未定義 | `decideLogs/03` 的路由表只有單一語系，但 UX-019 已定案語系切換要保留路徑，隱含雙語並存 | P3 實作時路由結構臨場決定，SEO 設定與 hreflang 落空 |
| `/about` 無獨立規格 | 混在 `design-system/pages/contact.md` 裡，只寫 4 行 | P3 靜態版面階段沒有可依循的規格 |
| `/admin` 無規格 | 只在 `decideLogs/03` 有 6 行 ASCII 草圖 | Payload 後台版面沒有介面層依據 |
| 404 / error 無規格 | 完全沒有 | 訪客掉到壞連結時是未定義狀態 |
| Payload collection 欄位未定義 | 只知有 5 個 collection 名稱 | 「每頁有哪些內容」無法落地成可填的欄位 |
| 無路由↔規格對應 gate | `scripts/check-rules-index.mjs` 只檢 rules/skills | 新增頁面時規格可能漏寫，而且沒有人會發現 |

根因不是「忘了寫文件」，是**缺少一份權威的頁面清單**，以及**缺少一個會喊人的機制**。
同一類問題在 `runs/feedback/20261206-rules-index-drift.md` 已經出現過一次：
索引宣稱有規則，檔案卻不存在，下一個 session 找不到。
這次要在文件層重演同一種漂移之前，先把對應關係變成可執行的檢查。

---

## 使用者情境

### 情境 1：實作者要為新頁面找規格（主要）

**角色**：未來接手的開發者（人或 AI agent），正要實作某一頁
**情境**：接到「把 `/pricing` 頁面做出來」或「實作 `/about` 頁」這類任務
**行動**：查 `AGENTS.md` 第 3 節的事實來源索引，找到該頁的權威規格
**預期結果**：知道這一頁有沒有規格、規格在哪一份、這頁的內容從哪個
Payload collection 來、哪些區塊、哪些路由對應
**驗收**：能在兩次查閱內回答「這頁的規格在哪」，且規格檔本身寫明
「內容來源」段落

### 情境 2：維護者要新增一個頁面

**角色**：維護者，要加一個新頁面（例如 `/services`）
**情境**：改完路由表與頁面規格，但漏了其中一邊
**行動**：執行 `node scripts/check-all.mjs`
**預期結果**：gate 直接報出「路由表有這條路由但沒有對應規格檔」
或「這個規格檔在路由表找不到對應路由」，並指出檔名與行號
**驗收**：用一份故意缺規格的路由表測，gate 必須 fail 且 exit code 非 0

### 情境 3：內容編輯者要知道後台要填什麼欄位

**角色**：本人（唯一的 Payload 管理員），在後台發一篇新文章
**情境**：想先知道「文章要填哪些欄位、哪些必填、哪些是系統算的」
**行動**：查內容模型文件
**預期結果**：看到每個 collection 的完整欄位清單（型別、必填、用途）
**驗收**：文件裡每個欄位都有型別與必填標記，不出現「等等還有別的欄位」

### 情境 4：訪客掉到壞連結

**角色**：造訪網站的一般訪客
**情境**：點到失效的連結，或輸入不存在的路徑
**行動**：看到 404 頁
**預期結果**：頁面明確告知「找不到這個頁面」，並提供返回首頁的路徑，
而不是看到空白或技術錯誤堆疊
**驗收**：404 與 error 兩種狀態都有獨立規格

---

## 功能需求

- **FR-001**：必須存在一份權威頁面清單，列出所有公開頁面路由（含兩種語系的
  對應）與所有系統路由
- **FR-002**：權威頁面清單中每一條公開頁面路由，都必須對應到
  `design-system/pages/` 底下唯一一份頁面規格檔
- **FR-003**：每份頁面規格檔都必須有「內容來源」段落，指明該頁的內容
  來自哪些 Payload collection 與哪些欄位
- **FR-004**：`/about`、`/admin`、`/not-found`（含 error 狀態）必須各有獨立規格，
  不得混在別的頁面規格裡
- **FR-005**：必須定義 Payload 的 5 個 collection（Posts、Projects、Media、
  Categories/Tags、Settings、Users）每個欄位的型別、必填性與用途
- **FR-006**：必須定義雙語路由結構：預設語系不使用前綴，另一語系使用前綴
- **FR-007**：必須定義雙語的 hreflang 與 canonical 行為，以及語系切換時
  路徑的保留規則
- **FR-008**：必須存在一支可執行的 gate，檢查「路由表 ↔ 頁面規格 ↔
  collection 名稱」三方對應，任何一邊不一致就 fail
- **FR-009**：該 gate 必須被掛進 `node scripts/check-all.mjs`，成為專案
  gate 集合的一部分
- **FR-010**：該 gate 必須用違規檔測過（負向探針），確認違規時真的會擋下
- **FR-011**：前台不得出現任何付款資訊（延續 AGENTS.md 4.4 紅線），
  Wise 連結不得放進 Settings collection
- **FR-012**：第一階段展示專案數量必須定案，不能留在「3～4 個」這種模糊狀態

---

## 成功標準

| # | 標準 | 量化方式 |
|---|---|---|
| SC-001 | 權威頁面清單涵蓋所有公開路由，沒有任何一條路由查不到規格 | 執行 gate，違規數為 0 |
| SC-002 | 每份頁面規格檔都寫明內容來源，且引用的 collection 名稱都存在 | 執行 gate，違規數為 0 |
| SC-003 | 新增一頁時，忘寫規格會被 gate 抓到 | 負向探針測試，gate fail 且 exit code 非 0 |
| SC-004 | 規格檔多出一份但路由表沒列，會被 gate 抓到 | 負向探針測試，gate fail 且 exit code 非 0 |
| SC-005 | 內容來源寫錯 collection 名稱會被 gate 抓到 | 負向探針測試，gate fail 且 exit code 非 0 |
| SC-006 | 從路由到規格到欄位，一次查閱就能走完，不需要開第二份文件 | 人工走查 `/blog` 這條路徑所需的檔案數 ≤ 3 |
| SC-007 | 全部專案 gate 通過 | `node scripts/check-all.mjs` exit 0 |
| SC-008 | `/about`、`/admin`、404 三者都有可依循的介面規格 | 三份檔案存在且各有版面描述 |
| SC-009 | 展示專案數量在架構文件中只有一個數字 | 在 `decideLogs/` 與 `design-system/` 搜尋「3～4」無並存結果 |

---

## 假設與邊界

### 假設

- 語系固定兩種：預設 `en`（無前綴）、`zh-TW`（前綴）。日後要加語系時，
  路由結構不需要重做，只需擴充 locale 清單。
- 頁面規格的載體沿用 `design-system/pages/<key>.md` 的既有慣例，
  不引入新的文件格式。
- Payload 的多語欄位以原生 `localized: true` 為預設方案（詳見待確認事項）。
- `readingTime` 由內容字數推導，不作為可編輯欄位。
- 媒體一律走 R2，檔案存在 Media collection，不在 Settings 裡存圖片。

### 明確排除（不在本次範圍）

- 不實作任何頁面。實作屬 P3（靜態版面）與 P4（動效與展示專案）。
- 不建立 `apps/web`，不動 `wrangler.jsonc`，不碰 D1 migration。
- 不改 `design-system/MASTER.md` 既有 token 的數值。
- 不決定 OG 圖片的產生方式（列入待確認事項，留待實作階段）。
- 不引入 GraphQL。Workers 上不保證可用，只用 REST 與 Local API。
- 不設計後台的視覺細節到「可直接交付給 Payload 客製化實作」的程度，
  只定義欄位分組與資訊架構。

---

## 依賴

- `design-system/MASTER.md` — 色彩與版面 token 的既有真實來源
- `design-system/DECISIONS.md` UX-019（語系切換保留路徑）— 本規格的語系前提
- `decideLogs/02-tech-stack.md` — Payload 3.x + D1 + R2 的技術限制
- `decideLogs/03-site-layout.md` — 既有頁面結構，會被本次更新

---

## 風險

| 風險 | 影響 | 緩解 |
|---|---|---|
| Payload 原生 `localized: true` 在 D1 SQLite adapter 上有未預期的行為（unique slug、關聯查詢） | 中 | 列為待確認事項，P1 初始化時對照 Payload 3.x 官方文件實測後定案；規格以原生為預設並標明可替換 |
| 頁面清單定得太細，之後每加一頁都要改多份文件，反而更容易漂移 | 中 | 把「路由表 ↔ 規格 ↔ collection」做成 gate 自動檢查，讓維護成本低於漂移成本 |
| 雙語路由讓 SSG 靜態產出路徑翻倍，建置時間增加 | 低 | 首頁與作品頁維持 SSG，部落格維持動態 + 快取（沿用 `decideLogs/03` 既有策略） |
| 404 / error 規格使用的色彩或排版超出 MASTER.md 既有 token 範圍 | 低 | 規格只引用既有 token；若有新需求需先更新 MASTER.md 再寫規格 |

---

## 驗收方式

| 項目 | 方式 | 通過條件 |
|---|---|---|
| 文件一致性 | `node scripts/check-all.mjs` | exit 0 |
| 路由↔規格對應 | `node scripts/check-page-specs.mjs` | exit 0 |
| 索引一致性 | `node scripts/check-rules-index.mjs` | exit 0 |
| 對比值 | `node scripts/check-contrast.mjs` | exit 0 |
| 負向探針 | 暫存一份缺規格的路由表，執行 gate | fail 且 exit code 非 0，探針已刪除 |
| 負向探針（細項） | 9 種違規情境逐一測試 | 每種都被擋下且失敗原因正確，探針已刪除 |
| 人工 | 從 `/blog` 路由查到欄位規格 | 需開啟的檔案數 ≤ 3 |

> 指令清單的單一來源是 `AGENTS.md` 第 9 節。
> 只寫這裡存在的指令，不要寫不存在的。

---

## 待確認事項

- **[NEEDS CLARIFICATION: Payload 多語欄位的實作方式]** 原生
  `localized: true`（每語系一列）與自訂 `locale` select 欄位（一列一語系）
  會影響 slug 的 unique 行為、關聯查詢是否需帶 locale 條件、以及 REST 回應
  結構。本規格以原生 `localized: true` 為預設，P1 初始化時對照 Payload 3.x
  官方文件實測後定案。

- **[NEEDS CLARIFICATION: `readingTime` 的來源]** 建議由 `content` 字數計算
  並在讀取時推導（不儲存），以免內容改了但閱讀時間沒更新。代價是無法
  手動微調。若要手動可控，改為數字欄位並接受內容與時間漂移的可能。

- **[NEEDS CLARIFICATION: OG 圖片的產生方式]** `/og/{slug}` 是文章發佈時
  預先產生並存入 R2，還是每次請求即時繪製。前者快但需要發佈鉤子與
  重試邏輯；後者簡單但每次請求都要運算，且 D1 單執行緒下耗時不可控。
