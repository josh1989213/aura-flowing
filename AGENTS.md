# AGENTS.md — AURA FLOWING 專案指令

> 這份檔案是本專案所有 AI agent 的常駐入口。每次 session 開始時先讀本檔，
> 再依下方索引到對應文件取得細節。
>
> **本檔只放不可違背的規則與文件導引，不放可實作細節。**
> 色彩數值、元件規格、動效參數的單一真實來源是 `design-system/MASTER.md`。

---

## 0. 工作方法論

**收到任何新任務時，先判斷任務級距，再開始實作。**
詳細步驟見 `.cursor/skills/aura-task-router/SKILL.md`。

### 0.1 四級分流

| 級距 | 觸發條件 | 必走流程 |
|---|---|---|
| **L1 Trivial** | 改文案 / 調 token 值 / 修 typo / 改樣式數值 | 直接做 → typecheck → 檢查清單 |
| **L2 Standard** | 新增 L1 元件 / 修 bug / 加 Payload 欄位 / 小 refactor | TDD → 驗證 |
| **L3 Heavy** | 新頁面 / 動效模組 / 跨層改動 / Payload collection 變更 / 新資料模型 | Brainstorming → Decision Log → TDD → Review → 視覺回歸 |
| **L3 Escape Hatch** | 需求含糊 / 技術棧變更 / Breaking change / 跨系統整合 | L3 Heavy + 完整 SDD 三階段 |

### 0.2 觸發關鍵字對照

| 關鍵字 | 級距 |
|---|---|
| 改文案、修 typo、調 token | L1 Trivial |
| 新增元件、修 bug、加欄位 | L2 Standard |
| 新頁面、新功能、做 demo | L3 Heavy |
| 重構、換技術棧、整合 | L3 Escape Hatch |
| deploy、部署、上線 | L3 Heavy + 視覺回歸 |
| 動效、GSAP、three.js、shader | L3 Heavy（自動升級） |
| D1、migration、Payload 寫入 | L3 Heavy（自動升級） |

### 0.3 自動升級條件

即使表面級距是 L1/L2，觸及下列領域**自動升 L3**：

| 領域 | 為什麼 |
|---|---|
| 動效、GSAP、three.js、Canvas | 錯誤只有執行才暴露，code review 抓不到 |
| Worker runtime、Payload 寫入路徑、D1 查詢 | D1 單執行緒導致非原子寫入，行為與直覺不符 |

另外，出現下列訊號也升 L3：任務描述含糊、涉及多個假設、
預估超過 30 分鐘。

### 0.4 開始前必標記

分流後在回覆開頭明確標記：

```
[Task Level: L2 Standard]
```

**未標記不得開始實作。**

### 0.5 SDD 觸發時機

| 級距 | 需要的規格檔 |
|---|---|
| L1 Trivial | 不需要 |
| L2 Standard | 不需要檔案，但 commit 說明須寫驗收方式 |
| L3 Heavy | `specs/00N-<slug>/plan.md` + `tasks.md` |
| L3 Escape Hatch | `specs/00N-<slug>/spec.md` + `plan.md` + `tasks.md` |

### 0.6 強制寫 Decision Log 的情境（無論級距）

- 改 Payload collection 結構或新增欄位
- 改既有 REST endpoint 的 method 或路徑
- 新增 D1 migration
- 變更色票、字體或版面階梯
- 變更展示專案的技術棧
- 廢除既有功能

只對這個任務有效的選擇寫進 `runs/decisions/`；
會改變專案長期架構的寫進 `decideLogs/`（用下一個 `0X` 編號）。

---

## 1. 專案一句話

一個以**互動展示專案**（GSAP + three.js）為核心的接案作品集網站。
客戶從作品網格點進去，可以直接操作真的能玩的展示專案，而不是看錄影。
附部落格（SEO 帶流量）與 WhatsApp 聯絡入口，不串金流。

## 2. 技術架構

| 層 | 技術 |
|---|---|
| 主站 | Next.js App Router + Payload CMS 3.x |
| 執行環境 | Cloudflare Workers（`@opennextjs/cloudflare`） |
| 資料庫 | D1（`@payloadcms/db-d1-sqlite` 的 `sqliteD1Adapter`） |
| 媒體 | R2（Payload storage adapter，binding 方式） |
| 展示專案靜態檔 | Workers Static Assets（`/demos/<slug>/`） |
| 卡片影片／poster | R2 或 `apps/web/public/media/demo-cards/`（Payload `media` collection 管理） |
| 動畫 | GSAP（`gsap` + `@gsap/react`） |
| 3D | three.js |
| 樣式 | Tailwind CSS |
| 後台保護 | Payload users + Cloudflare Access |

**目錄結構**

```
aura-flowing/
├─ apps/
│  ├─ web/          # Next.js 主站 + Payload
│  └─ demos/        # 展示專案原始碼（各自獨立 Vite app）
├─ scripts/         # check-contrast.mjs、check-visual-tokens.mjs、check-rules-index.mjs、dev-servers.ps1
├─ content/         # posts/ 文章 Markdown、media/ 生成的封面圖、projects/
├─ logs/            # 開發伺服器日誌（web.log / worker.log），由 dev-servers.ps1 產生
├─ specs/           # 功能規格（SDD：spec → plan → tasks）
├─ runs/            # 工作期紀錄（decisions/ 決策、feedback/ 教訓、DEV/ 流水帳）
├─ decideLogs/      # 架構層決策
└─ design-system/   # 介面層規格
```

## 3. 事實來源索引

**動手前先讀對應文件，不要憑空發明設計值。**

| 問題類型 | 唯一來源 |
|---|---|
| 部署、限額、Payload on Workers 陷阱 | `decideLogs/01-deployment.md` |
| 技術棧、套件版本相容性、效能守則 | `decideLogs/02-tech-stack.md` |
| 頁面結構、版面、SEO、認證設計、路由表 | `decideLogs/03-site-layout.md` |
| 視覺方向與色彩依據 | `decideLogs/04-visual-design.md` |
| 規則架構與觸發策略 | `decideLogs/05-agent-rules.md` |
| 本機開發埠號、GitHub 遠端、Cloudflare 帳號與資源現況 | `decideLogs/06-local-dev-environment.md` |
| 語系路由、hreflang、語系切換 | `decideLogs/07-i18n-routing.md` |
| Payload collection 與欄位規格 | `decideLogs/08-content-model.md` |
| SEO、robots、sitemap、JSON-LD、關鍵詞表 | `decideLogs/09-seo.md` |
| 可實作的 token、元件、動效參數 | `design-system/MASTER.md` |
| 介面層決策理由與捨棄選項 | `design-system/DECISIONS.md` |
| 頁面清單總表（查表入口） | `design-system/pages/README.md` |
| 單頁覆寫規則 | `design-system/pages/<頁面>.md` |

**衝突優先序**：`design-system/pages/<頁面>.md` > `design-system/MASTER.md` >
`design-system/DECISIONS.md` > `decideLogs/`

## 4. 紅線

以下每一條都對應一條既有決策，違反即為錯誤，不是風格偏好。

### 4.1 色彩

- 暗底的藍只能用 `#6E93C9`（AA 6.30）或 `#8FB0DC`（AAA 8.87）。
  深階藍 `#1B3A6B` 壓墨底僅 1.76，**禁止**。
- 淺底的藍只能用 `#1B3A6B`（10.79）或 `#4A6FA5`（4.90）。
  淺階藍壓和紙底僅 2.81，**禁止**。
- 朱色只准出現在五處白名單：AF 印記、卡片 hover 掃光、部落格引用直線、
  demo 載入環、語系切換提示。全站朱色面積 **< 3%**。
- 朱色不可壓藍底（3.18）。淺底朱色文字限 `#D63300` 且底色限 `--paper`。
- 所有元件 `border-radius: 0`、`box-shadow: none`。focus ring 用 `outline`，
  不用 `box-shadow`。
- focus ring 用藍（暗底 `#6E93C9`、淺底 `#1B3A6B`），不用朱。
- 金色只用於獲獎標記，不與朱色同元件出現，全站 < 1%。

### 4.2 效能與無障礙

- three.js 以動態 `import()` 載入；`setPixelRatio(Math.min(devicePixelRatio, 2))`，
  行動端降到 1.5。
- 離開頁面時呼叫 `renderer.dispose()` + `cancelAnimationFrame()`。
- `prefers-reduced-motion: reduce` 時**不載入 three.js**，改顯示靜態墨暈 PNG，
  並停用磁吸游標與視差。
- 每個視窗最多 **2 個**動畫元素。
- 動畫一律只用 `transform` / `opacity`，禁止動 `top` `left` `width` `height`。
- 動效必須歸類為**滲**或**流**兩個動詞之一（`data-motion` 宣告）；
  禁止裝飾性循環，功能性載入指示除外。
- 離場時長永遠比進場短（進場 400–700ms，離場 200–300ms）。
- 禁止 scroll-jacking，只允許被動視差。
- 淺底正文對比 ≥ 4.5:1，暗底正文對比 ≥ 4.5:1。數值表見 `MASTER.md` 3.2 節。

### 4.3 平台

- Edge runtime 不支援，**禁止**寫 `export const runtime = "edge"`。
- 改動 `wrangler.jsonc` 後必須執行 `wrangler types --env-interface CloudflareEnv`。
- **禁止**用 `r2.dev` 上線，正式環境必須用 R2 custom domain。
- Payload 需要自訂 logger：預設 `pino-pretty` 依賴 `fs.write`，
  在 Workers 會拋 `fs.write is not implemented`。
- Media collection 必須加 `skipSafeFetch: true`，否則上傳會被 Workers 的
  SSRF 保護擋下。
- 只使用 REST API 與 Local API，**不要依賴 GraphQL**（Workers 上不保證可用）。
- `observability.enabled` 與 `observability.traces.enabled` 皆須為 `true`。
- Workers Paid 帳戶是必要條件（Free 的 10ms CPU 撐不住 Payload 認證與 SSR）。

### 4.4 內容與安全範圍

- 前台**不出現**任何付款資訊（Wise 連結由使用者在聊天視窗手打）。
- 不設獨立聯絡頁，**不設表單**，WhatsApp 與 email 入口落在首頁 CTA 區（`#cta`），只有 WhatsApp 按鈕與 email 純文字連結。
- 前台**不設**公開註冊入口，只有本人可登入後台。
- 所有 UI 字串走 locale 欄位或 next-intl，**不可硬編碼**在元件裡。
- 每篇文章（部落格與靈感庫）都必須交代效果實作在哪裡、給出可玩入口或導向靈感庫文章：英中固定 H2 `## Where this effect lives`／`## 這個效果做在哪裡`，且 frontmatter 必填 `sourceProject`（可玩作品 slug）或 `sourcePath`（內部真實來源檔）至少一項；**`sourcePath` 為內部欄位，禁止在前台 UI、文章正文、JSON-LD 或 metadata 揭露**，前台改由 `<OriginCallout />` 顯示作品／Demo 與靈感庫文章連結（`.cursor/rules/047`、`.cursor/rules/050`）。
- 中文語系行高 1.85、行寬上限 40ch、斷行 `line-break: strict`。
- 分隔線與版面語言用 1px 線，不用陰影。

### 4.5 送出授權

- **`git commit` / `git push`、正式站 seed（寫入正式 D1 / R2）、遠端部署，全受同一授權閘門管制：須由使用者明確下達，確認狀態無誤後由 agent 代為執行限定範圍；未經明確下達不得自行執行，不得帶入其他對話的 WIP。**
  正式上線預設走「commit + push → Workers Builds 自動建置部署 → 使用者下達 seed 後 agent 代為同步正式站」；僅在使用者明確點名時才由 agent 直接執行 `npx wrangler deploy` 或遠端部署。正式站憑證只以環境變數帶入，禁止寫入檔案或 commit，詳見 `.cursor/rules/052-release-authority.mdc`。
- agent 職責：本機實作與驗證、列出待送出檔案清單與驗證輸出截錄；使用者明確授權後代為執行限定範圍的 commit / push / 正式站 seed / 明確點名的 deploy。
- 本機 production build 僅在重現 CI 失敗／預演 Workers runtime／使用者要求 parity gate
  時執行，且必須先停 dev servers（受 `scripts/build-guard.mjs` 守衛）。

### 4.6 檔案層

- `apps/web/public/demos/` 是**建置產出**，不要手改；改 `apps/demos/*` 原始碼。
- 靈感庫條目一律放 `content/inspirations/`，部落格文章一律放 `content/posts/`；
  標題是效果的名稱，不是句子（`.cursor/rules/050-inspiration-authoring.mdc`）。
- 不要修改 Payload 自動產生的 `app/(payload)/` 內部檔案。
- 不要在程式碼裡硬編碼顏色值，一律用 `design-system/MASTER.md` 的 token。

## 5. 工作流程（P0–P5）

| 階段 | 內容 | 產出 | 驗收關卡 |
|---|---|---|---|
| **P0** 規則與規格 | 建立 AGENTS.md 與 `.cursor/rules/` | 本次工作 | 規則與 `MASTER.md` 無矛盾 |
| **P1** 專案初始化 ✅ | Next.js + Payload + OpenNext + wrangler | `apps/web` 可啟動 | 本機 `next dev` 能取得 D1 / R2 bindings |
| **P2** 設計系統落地 | token 檔、Tailwind theme、核心元件 | `tokens.css`、`ui/` 元件 | 抽樣比對與 `MASTER.md` 數值一致 |
| **P3** 靜態版面 | 首頁、作品、部落格、About、Contact、404 / error | 各頁版面 | 375 / 768 / 1024 / 1440 四寬度驗證 |
| **P4** 動效與展示專案 | Hero 墨場景、ScrollTrigger、5 個 demo（本站 + 建築 + 咖啡 + SaaS + 保養品） | `apps/demos/*`、動效模組 | reduced-motion 降級通過；每視窗 ≤ 2 個動畫 |
| **P5** 上線與維運 | 部署、Access、observability、內容 | 正式站台 | 四寬度視覺回歸；後台可登入並發文 |

### 每階段通用關卡

1. 型別檢查通過
2. 對比值符合 `MASTER.md` 3.2 節的表
3. `prefers-reduced-motion` 已處理
4. 對應文件已同步更新
5. 能在本機跑起來（不只看 code review）

### 階段決策點

- **P1 前**：確認 Workers Paid 帳戶已啟用
- **P2 前**：確認首頁第 06 區 CTA 區塊背景用白底或 `--indigo-900`

## 6. 開發前必做

- 動任何 UI 前先讀 `design-system/MASTER.md` 對應章節，
  以及該頁的 `design-system/pages/<頁面>.md`。
- 改視覺值時**同步更新** `MASTER.md`，不要只改程式碼。
- 新的介面層決策寫進 `design-system/DECISIONS.md`（編號 UX-0xx，
  格式比照既有條目）；新的架構層決策寫進 `decideLogs/`（編號 0X-）。
- 不確定規格時，先查上表索引，不要猜。

## 7. 測試與驗證

### 7.1 測試分層

依 aura-flowing 的實際可測性分層，不追求形式一致：

| 層 | 對象 | 工具 | 門檻 |
|---|---|---|---|
| 單元 | 純函式：token 換算、日期格式、slug 產生、對比計算 | Vitest | ≥ 80% |
| 元件 | `ui/` 元件渲染、`Seal` / `VerticalLabel` 結構 | Vitest + RTL | ≥ 70% |
| 視覺 | 色彩階層、字級、間距是否符合 `MASTER.md` | `check-visual-tokens.mjs` | 0 違規 |
| 整合 | Payload REST API、部署後 smoke | Playwright | 關鍵路徑全綠 |

覆蓋率門檻：專案整體 ≥ 80%，純函式與業務邏輯 ≥ 90%，UI 元件 ≥ 70%。

### 7.2 TDD 紅綠循環

適用 L2 Standard 以上。**沒有失敗測試就沒有實作。**

```
RED          寫 failing test
Verify RED   確認失敗原因是「功能不存在」，不是「測試寫錯」
GREEN        寫最少量程式碼通過
Verify GREEN 確認測試通過
REFACTOR     重構程式碼
```

### 7.3 動效與 three.js 不做單元測試（誠實說明）

**three.js 場景、GSAP 動畫、shader 效果不做單元測試。**

動畫的正確性取決於視覺結果與瀏覽器行為。單元測試只能驗證
「呼叫了哪些 API」，驗證不了「看起來對不對」。硬寫測試只會產出
對毫無意義的 mock 斷言。

這類改動的驗證方式：

| 驗證面向 | 方式 |
|---|---|
| 視覺正確 | 視覺回歸（Playwright 截圖比對，P4 建置）＋人工驗收 |
| 資源釋放 | 確認 `renderer.dispose()` + `cancelAnimationFrame()` 存在（可靜態掃描） |
| 無障礙降級 | 確認 `prefers-reduced-motion` 分支存在且不載入 three.js |
| 動畫預算 | 確認同一視窗動畫元素 ≤ 2 個 |

**在 commit 說明中記錄截圖證據**，取代測試輸出。

### 7.4 完工前驗證鐵律

**不準在沒看到驗證輸出前說完成。**「應該好了」不等於「確認好了」。

| 驗證項 | 指令 | 通過條件 |
|---|---|---|
| TypeScript | `pnpm typecheck` | exit 0，無錯誤（目前 `--filter web`，不含 demo） |
| Lint | `pnpm lint` | exit 0 |
| 單元測試 | `pnpm test` | 全綠（目前 `--filter web`，不含 demo） |
| 對比驗證 | `pnpm check:contrast` | 無失敗列 |
| Token 合規 | `pnpm check:tokens` | 0 違規 |
| 規則索引 | `pnpm check:rules` | 索引與磁碟一致 |
| 頁面規格 | `pnpm check:pages` | 路由 ↔ 規格 ↔ collection 一致 |
| MCP 呼叫 | `pnpm check:mcp` | 無違規 |
| 埠號一致性 | `pnpm check:ports` | 埠號一致且已接線 |
| 本機 seed 隔離 | `pnpm check:local-seed` | 本機 seed 走 Local API、listener 守衛與 config factory 接線 |
| Demo 設計隔離 | `pnpm check:demo-isolation` | demo 未引用本站 token / 元件 / 字體 |
| Demo CI 建置隔離 | `pnpm check:demo-tsconfig` | demo production `tsc` 排除測試檔、無未宣告套件 import |
| 建置守衛接線 | `pnpm check:build-guard` | `build` / `prebuild:worker` 接了 listener 守衛 |
| 送出授權 | `pnpm check:release-authority` | 052 已索引、無未授權的 agent 送出指令與 deploy 指令 |
| 建置（僅例外） | `pnpm build` | **仅允许 dev servers 已停時**（`build-guard.mjs` 會擋）；常態完工驗證不跑，由 CI 執行 |

> `pnpm typecheck` / `pnpm test` 目前只覆蓋 `apps/web`，不能取代 demo 的 CI 建置檢查；
> 動到 `apps/demos/*` 時必跑 `pnpm check:demo-tsconfig`。

pnpm workspace 已初始化，用 `pnpm check` 一次跑完 11 gates。

### 7.5 commit 時必須附驗證輸出

**commit / push 須由使用者明確下達， agent 確認狀態無誤後代為執行**（見 4.5 與 `.cursor/rules/052-release-authority.mdc`）。
agent 提供下列Verification 截錄，每條 commit 的 footer 附驗證結果截錄：

```
feat(ui): add Seal component

- Implement Seal per design-system/MASTER.md section 5.4
- Vertical stack layout, rotate(-3deg), 44px

Verification:
- typecheck: exit 0
- lint: exit 0
- test: 12/12 passed across 3 test files
- check:contrast: OK (30 table rows verified)
- check:tokens: OK (8 files scanned, 0 violations)
- check:rules: OK (15 indexed paths, 8 rules, 3 skills)
- check:pages: OK (16 routes, 8 specs, 7 collections)
- check:mcp: OK (0 violations)

Refs: specs/00N-<slug>/spec.md
```

### 7.6 改檔前檢查

| 動作 | 檢查 | 為什麼 |
|---|---|---|
| 既有檔案 | 先 `Read` 再 `StrReplace` | `Write` 會無聲覆蓋整檔 |
| 改 `package.json` | 跑 `pnpm install` 重新產生 lockfile | 避免 lockfile 與 manifest 不同步 |
| 改 `wrangler.jsonc` | 跑 `wrangler types --env-interface CloudflareEnv` | bindings 型別需同步 |
| 改 tsconfig | 確認所有 `*.config.ts` 都在 `include` | CI 與 IDE 行為會分裂 |
| 改 Tailwind / token | 跑 `pnpm check:tokens` | 避免產生不合規的樣式值 |
| 改 `AGENTS.md` / rules / skills | 跑 `pnpm check:rules` | 避免索引指向不存在的檔案 |
| 改本機 seed / `local-payload.ts` / 鎖守衛 | 跑 `pnpm check:local-seed` | 避免 seed 走回 REST 或移除行程級鎖 |

**覆蓋既有檔案一律用 `Read` + `StrReplace`**。`Write` 僅限新建檔案。

### 7.7 Windows 環境寫檔紀律

本專案在 Windows + PowerShell 環境。PowerShell 預設 console code page
會把中文寫成 U+FFFD 亂碼（單檔最高觀察到 1268 個 U+FFFD）。

- **一律用 Cursor `Write` / `StrReplace` 工具**建立與修改檔案
- 禁止 `Set-Content` / `Out-File` / `Add-Content` / here-string / pipeline 重導寫檔
- 讀檔可用 PowerShell，但印非 ASCII 內容改用
  `node -e "console.log(require('fs').readFileSync(p,'utf8'))"`

---

## 8. 規則與技能索引

`.cursor/rules/` 下的 `.mdc` 規則在 Terminal UI 不會被自動讀取，因此本檔
（`AGENTS.md`）已完整收錄所有紅線。兩份文件若有出入，以 `MASTER.md` 與
`decideLogs/` 為準。

**規則檔（依 globs 自動掛載，或依 description 由 Agent 判斷）**

| 檔案 | 觸發範圍 | 內容 |
|---|---|---|
| `.cursor/rules/010-visual-system.mdc` | `apps/web` 與 `apps/demos` 的 tsx / css | 色彩階層、字體、版面裝置、動效規格 |
| `.cursor/rules/020-cloudflare-platform.mdc` | wrangler、payload config、collections、lib | Workers / D1 / R2 / Payload 約束 |
| `.cursor/rules/030-workflow-conventions.mdc` | 全部 ts / tsx / mjs / json | 目錄、命名、提交前檢查清單 |
| `.cursor/rules/040-methodology.mdc` | alwaysApply | Task Router 四級分流、SDD 觸發時機、強制決策情境 |
| `.cursor/rules/041-tdd.mdc` | 全部 test / spec 檔 | Red-Green-Refactor、測試分層、動效不做單元測試的替代驗證 |
| `.cursor/rules/042-verification.mdc` | alwaysApply | 完工前驗證指令、改檔前檢查、commit message 格式 |
| `.cursor/rules/043-uiux-gate.mdc` | `apps/web` 與 `apps/demos` 的 tsx / css / ts | 對比驗證、token 合規與 11 gates orchestrator 的執行方式與違規型態 |
| `.cursor/rules/044-mcp-pattern.mdc` | alwaysApply | MCP 工具呼叫方式（pre-listed 直呼 vs CallMcpTool 包裝） |
| `.cursor/rules/045-local-dev.mdc` | wrangler.jsonc、payload.config.ts、seed / local-payload、dev-servers 腳本 | 本機埠號、`.next` 與 SQLite 寫入隔離、remote bindings、認證過期、禁止事項 |
| `.cursor/rules/046-content-publishing.mdc` | `content/posts/*.md`、seed / sync / local-client 腳本 | 文章寫好必須同步到正式站並驗證；本機 seed 須先停 dev servers |
| `.cursor/rules/047-blog-authoring.mdc` | `content/posts/*.md` | frontmatter 必填欄位、雙語格式、coverAlt 撰寫規範 |
| `.cursor/rules/048-blog-media.mdc` | `make-cover.mjs`、`optimize-media.mjs`、`content/media/*` | 封面三種 preset 尺寸與上限、主題表、重生成指令 |
| `.cursor/rules/049-seo.mdc` | robots / sitemap / seo / jsonld、寫文章 | robots 與 noindex 關係、canonical、JSON-LD、關鍵詞單一負責人 |
| `.cursor/rules/050-inspiration-authoring.mdc` | `content/inspirations/*.md`、`components/inspiration/**` | 靈感庫條目：標題永遠是效果名稱、必須有可玩 demo、demo key 三方一致、禁止寫進 `content/posts/` |
| `.cursor/rules/051-work-hover-video.mdc` | `ProjectCardMedia`、`ProjectCard`、`content/media/*`、`content/projects/*.md` | 作品集卡片 hover 影片：ffmpeg 轉檔配方（H.264 / yuv420p / faststart / -an / -t 3 / -crf 30）、`content/media/` 存放與 `cardVideo` / `legacySlugs` 關聯、404 排查 |
| `.cursor/rules/052-release-authority.mdc` | alwaysApply | 送出授權紅線：commit / push、正式站 seed、遠端部署皆須使用者明確下達後由 agent 代為限定範圍執行；預設上線走 push → Workers Builds → 授權 seed；本機 production build 例外與守衛 |

**Skills（依 description 由 Agent 判斷，載入時會給出具體步驟）**

| 檔案 | 何時載入 | 內容 |
|---|---|---|
| `.cursor/skills/aura-task-router/SKILL.md` | 收到任何新任務 | 四級分流表、腦霧檢查、自動升級條件 |
| `.cursor/skills/aura-spec-workflow/SKILL.md` | L3 Heavy 與 L3 Escape Hatch | spec / plan / tasks 三階段撰寫步驟與判準 |
| `.cursor/skills/aura-self-improvement/SKILL.md` | session 結束前、同一錯誤第二次出現 | 教訓落地流程、rules 同步、索引更新 |
| `.cursor/skills/aura-dev-servers/SKILL.md` | 開啟、重啟、排查開發伺服器 | 埠號清點、surgical kill、健康檢查、常見錯誤排查 |
| `.cursor/skills/aura-blog-post/SKILL.md` | 寫文章、改封面、補 alt | 端到端部落格流程：查關鍵詞表 → 草稿 → 封面 → alt → seed → 部署 → 正式站驗證 |
| `.cursor/skills/aura-inspiration-post/SKILL.md` | 寫靈感庫條目、新增可玩 demo | 端到端靈感庫流程：命名效果 → demo key 三方一致 → 條目 + demo block → 封面 → 同步 → 驗證 |
| `.cursor/skills/aura-seo/SKILL.md` | SEO 稽核、修 robots / sitemap / JSON-LD、選關鍵詞 | 稽核 → 決策紀錄 → 修復 → 驗證；外部 SEO skill 在 `.agents/skills/` |

**外部 skills（`.agents/skills/`，不列入本索引）**

由 `npx skills add` 安裝的第三方 marketing skill（kostja94 的技術 SEO 與關鍵詞
流水線、coreyhaines 的 ai-seo / copywriting / link-building）放在 `.agents/skills/`，
來源與版本記在根目錄的 `skills-lock.json`。

它們不列進上表，也不放在 `.cursor/skills/`，原因是
`scripts/check-rules-index.mjs` 要求 `.cursor/skills/` 下每個 SKILL.md 都被索引，
且其內所有反引號包住的 repo 路徑都必須存在於本專案磁碟。第三方 skill 會引用
自己 repo 的檔案（例如它自己的 scripts 目錄），那是 gate 的假設不適用於外部 skill，
不是 skill 有問題。

**規格體系**

| 檔案 | 內容 |
|---|---|
| `specs/README.md` | SDD 規格撰寫規範、命名編號、三階段職責 |
| `specs/000-template/` | spec.md / plan.md / tasks.md 三份模板 |
| `specs/001-site-inventory/` | 頁面清單與 Payload 內容模型的規格（本批文件的來源） |
| `specs/002-demo-repertoire/` | 五個品牌敘事 demo、影片卡片、`?industry=` 篩選（L3 Escape Hatch） |
| `specs/007-app-skeleton/` | 應用骨架（P1）：Next + Payload + D1/R2 + smoke 頁 |
| `specs/008-design-system-landing/` | 設計系統落地：token、Tailwind theme、核心元件與首頁版面 |
| `specs/009-motion-system/` | 動效系統：Hero 墨場景、ScrollTrigger、reduced-motion 降級 |
| `specs/010-seo-growth/` | SEO 成長基礎：robots、sitemap、JSON-LD、關鍵詞表（L3 Escape Hatch） |
| `specs/014-inspiration-library/` | 靈感庫：`inspirations` collection、展牆列表、成果舞台、單例預覽仲裁（L3 Escape Hatch） |

**工作期紀錄**

| 檔案 | 內容 |
|---|---|
| `runs/decisions/` | L3 任務的工作期決策（三段式） |
| `runs/feedback/` | session 教訓記錄（四段式） |
| `runs/DEV/` | 逐日開發流水帳（`runs/DEV/<MM>-YYYY/<DD>-dev.md`） |

### 8.1 MCP 呼叫決策樹

寫任何 MCP 工具呼叫前，先確認該工具是否已 pre-listed：

```
工具已列在當前 session 的 <mcp_meta_tools>？
   ├─ 是 → 直接呼叫獨立工具名，不包 CallMcpTool
   │     user-cloudflare-bindings-workers_list({})
   │     user-cloudflare-api-list_workers({})
   └─ 否（runtime 動態 discover）→ 用 CallMcpTool 包 descriptor
         CallMcpTool(server="...", toolName="...", arguments={...})
```

**`CallMcpTool` 不知道 `<mcp_meta_tools>` 已有的 descriptor**，
它走 runtime dispatch 路徑查找，找不到就回 `MCP descriptor not found`。
SAOME-REBUILD 為此發生過兩次生產事故。

**第一次 fail 立即切換**成獨立工具名呼叫，不要重試同一種寫法。

`node scripts/check-mcp-calls.mjs` 會靜態找出違規寫法。

### 8.2 規格體系

`specs/` 採 SDD（Spec-Driven Development），自建而非引入 spec-kit 外部 CLI。

### 8.3 本機開發伺服器

事實來源：[`decideLogs/06-local-dev-environment.md`](decideLogs/06-local-dev-environment.md)。

| 角色 | 指令 | 埠號 | 網址 |
|---|---|---|---|
| 前端 | `next dev -p 5174` | **5174** | http://localhost:5174 |
| 後端 | `wrangler dev --port 8789` | **8789** | http://127.0.0.1:8789 |

**開機（統一用腳本，不要手動開兩個終端機）**

```powershell
.\scripts\dev-servers.cmd -Restart   # 清點 + surgical kill + 啟動 + 健康檢查
.\scripts\dev-servers.cmd -Status    # 只看狀態
.\scripts\dev-servers.cmd -HealthOnly
```

腳本在 `apps/web` 不存在時會明確報錯並以 exit 66 結束，不會留下半死程序。

**遠端綁定**：預設 `wrangler dev` 是本機模擬，D1 / R2 內容為空。
要拿帳號上的真實資源需開 `experimental_remote: true`（Wrangler）
與 `initOpenNextCloudflareForDev({ remoteBindings: true })`（Next.js，頂層參數）。

**本機 seed**：`pnpm --filter web seed` / `sync:content` 走 `getPlatformProxy` +
Payload Local API，直接寫 `apps/web/.wrangler/state/v3`，**必須先停 dev servers**
（`.\scripts\dev-servers.cmd -Stop` → seed → `-Restart`）；見 045 / 046 與 `check:local-seed`。
**同時只能跑一個 seed process**：`local-payload.ts` 以
`apps/web/.wrangler/state/v3/.seed.lock` 為行程級鎖；第二個 process 會立即以非 0 退出並列出 holder pid；
crash 後的 stale lock 會自動回收。見 `.cursor/rules/045-local-dev.mdc` 第七之一節。

**Wrangler 認證 token 約 24 小時過期**，開機卡在 `Refreshing preview token...`
就是過期了，跑 `npx wrangler logout && npx wrangler login` 後重啟。

**Cloudflare 帳號**：本專案 account id 是 `cd7b540f1629801932098c2f55cc372c`。
所有 Cloudflare MCP 呼叫都必須顯式帶 `account_id`，
否則會退回錯誤並列出所有可選帳號（另一個是 `SAOME`，不要動）。

**GitHub 遠端**：`https://github.com/josh1989213/aura-flowing.git`，分支 `main`。

| 階段 | 產出 | 核心判準 |
|---|---|---|
| spec | `specs/00N-<slug>/spec.md` | 有使用者情境、可測需求、成功標準；**不含實作細節** |
| plan | `specs/00N-<slug>/plan.md` | 檔案異動清單、技術選型、資料流 |
| tasks | `specs/00N-<slug>/tasks.md` | 可勾選的原子步驟，每項可獨立驗收 |

撰寫規範見 `specs/README.md`，模板在 `specs/000-template/`。

---

## 9. 檢查指令

所有 gate 都是可執行的，不接受「我覺得符合」。

| 指令 | 檢查什麼 | 失敗代表 |
|---|---|---|
| `node scripts/check-all.mjs` | 一次跑完下面十一支 gate | 任一 gate 有違規 |
| `node scripts/check-contrast.mjs` | 重算 `MASTER.md` 3.2 節對比表、跨檔配色組合、規則檔對比值 | 文件對比值過期或違反色彩階層 |
| `node scripts/check-visual-tokens.mjs` | 掃描硬編碼 hex、圓角、陰影、間距、朱色越界 | 程式碼偏離設計系統 |
| `node scripts/check-rules-index.mjs` | `AGENTS.md` 規則索引與磁碟實體一致性 | 規則被引用但檔案不存在（SAOME 同類事故） |
| `node scripts/check-page-specs.mjs` | 路由表 ↔ 頁面規格 ↔ Payload collection 三方對應 | 有頁面沒規格、有規格沒路由、內容來源寫錯欄位 |
| `node scripts/check-mcp-calls.mjs` | `CallMcpTool` 是否包住 pre-listed server | MCP 呼叫會出現 descriptor not found |
| `node scripts/check-dev-ports.mjs` | 埠號在事實來源與各消費檔案間一致，且開機腳本確實把埠號傳給程序 | 埠號漂移，或宣告了卻沒接線 |
| `node scripts/check-local-seed.mjs` | 本機 seed 走 Local API、listener 守衛與 config factory 接線 | seed 走回 :5174 或守衛被移除 |
| `node scripts/check-demo-isolation.mjs` | demo 是否引用本站 token/元件/字體 | 本站設計系統汙染 demo |
| `node scripts/check-demo-tsconfig.mjs` | demo production `tsc` 是否排除測試檔、正式原始碼是否只 import 已宣告套件 | 本機靠 root `node_modules` 通過，CI `npm install` 卻報 TS2307 |
| `node scripts/check-build-guard.mjs` | `build` / `prebuild:worker` 是否接了 `build-guard.mjs` listener 守衛 | production build 可撞壞 dev `.next` |
| `node scripts/check-release-authority.mjs` | 052 已索引、授權邊界一致且 rules / skills 無 agent 主動 commit / push / deploy 指令 | agent 越權送出改動或 deploy |
| `CHECK_PROD_PARITY=1 SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-parity.mjs` | 正式站 `BUILD_ID`、外層 demo chunk 與 `/demos/*` 靜態 assets 的 SHA256 是否與本機 `.open-next/assets` 一致（僅在例外本機 build 後由使用者執行） | 正式站部署落後或 CDN/Static Assets  serving 舊檔 |

pnpm workspace 已初始化，`pnpm check`（一次跑完 11 gates）、`pnpm check:contrast`、
`pnpm check:tokens`、`pnpm check:rules`、`pnpm check:pages`、
`pnpm check:mcp`、`pnpm check:ports`、`pnpm check:local-seed`、
`pnpm check:demo-isolation`、`pnpm check:demo-tsconfig`、
`pnpm check:build-guard`、`pnpm check:release-authority` 為等價指令。

`check-visual-tokens.mjs` 與 `check-mcp-calls.mjs` 在應用程式碼還不存在時
會 exit code 2，代表「無可掃描內容」而非失敗；`check-all.mjs` 會把它們標為 SKIP。

**改動視覺值或規則後，必須跑對應的 gate 並確認 exit code 為 0。**
