# Decision：SignalDesk AI 業務開發 Workflow 操作台 Demo

## 背景

`apps/demos/` 已存在 architecture-studio、coffee-roastery 兩支品牌敘事 demo，
下一個展示位是一个 AI Outbound SaaS 操作台。目標是向潛在客戶展現
「AI 業務開發流程的專業感」與「GSAP + Three.js 結合的功力」，
但它本質上是**可玩的展示品**，不是真的要打造一套 SaaS：
不接後端、不發信、不連 CRM、不呼叫 LLM、不做登入，且必須守住既有
demo 的效能預算（LCP < 3s、JS gzip < 500KB、首幀 < 1.5s、INP < 200ms）。

此外，`specs/002-demo-repertoire/spec.md` FR-012 要求「每個 demo 必須是單頁長捲動」，
與固定視窗操作台（平移畫布取代頁面捲動）冲突；咖啡 demo 竣工後釋出 dev port 5175，
可供本 demo 移交。

## 選項與決定

- **架構混搭**：選項 A 純節點畫布工作台（方案 1）／選項 B 純 Command 拓撲監控（方案 4）／
  **決定**：1＋4 權重 50/50，共用同一份前端狀態機。Workbench 供操作與推進，
  Command 只檢視與跳轉，不做第二套編輯介面。
- **連線互動**：選項 A 自由拉線新增/刪除連線／**決定**：固定接線＋節點可拖曳；
  連線端點由 world 座標推導，避開環路與重複連線驗證，工時可控且視覺始終一致。
- **Three.js 策略**：選項 A 首屏同步載入／**決定**：動態 `import('three')` 懶載入
  ＋ SVG 靜態備援。DOM 骨架與 `ready` postMessage 不等 Three.js；
  `prefers-reduced-motion` 與 WebGL 失敗完全不載 three chunk。
- **資料來源**：選項 A 打 mock API／**決定**：前端 deterministic 種子假資料
  （固定 seed RNG，312 候選 → 去重 116 → 評分 → 合規抑制 → 草稿 → 人工核准）。
  同一組參數永遠得到同一結果，可單元測試、可錄影重現；畫面固定標示
  `Fictional product demo — no real data is sent`。
- **UIUX 風格**：選項 A 深色指揮中心／選項 B AI 紫漸層／
  **決定**：方案 2 Blueprint 工程圖紙（亮紙 `#F8FAFC`＋圖紙藍 `#2563EB`，
  Command 反轉為 `--navy #0B1F4A` 藍圖底）。理由：與咖啡暖紙、建築暗混凝土
  一眼可分；亮底有利於 Three.js 落點／密度／鏡頭可讀性，且 SVG 備援（線條畫法）
  降級最無縫。因 `check-demo-isolation.mjs` 禁止 `var(--paper)`，demo token 命名為
  `--sheet`。
- **入場過場**：選項 A 假進度條／等全部載完才出現／
  **決定**：兩段式。第一段沿用父層 `DemoShell` 朱色 1px 載入環（不改）；
  第二段為 demo 內部 ≤600ms 藍圖描繪入場，DOM 首幀即送 `ready`，
  任意 click/keydown 立即跳終態，`prefers-reduced-motion` 與 `?preview=1` 略過。
- **FR-012 例外**：**決定**：在 `specs/002-demo-repertoire/spec.md` 補 SaaS 固定視窗
  操作台例外（以畫布平移取代頁面捲動），其餘四个 demo 維持長捲動敘事。
- **dev port**：**決定**：沿用咖啡 demo 竣工釋出的 5175（`strictPort: true`），
  比照 `architecture-studio → coffee-roastery` 的移交先例；
  不改 `decideLogs/06` 主站 5174/8789 的 `ports:source`。

## 影響

- 新建 `apps/demos/ai-outbound-workspace/`（獨立 Vite app，不進 pnpm workspace），
  由 `scripts/build-demos.mjs` 自動掃描建置至 `apps/web/public/demos/`（不手改產出）。
- `specs/023-ai-outbound-workspace/` 三階段文件、`specs/002-demo-repertoire/`
  新增 `ai-outbound-workspace/uiux-spec.md` 與 FR-012 例外註記。
- `content/projects/saas-dashboard.md` 改寫中英展示文案與 `demoSlug`，
  新增 3 秒卡片影片（`.cursor/rules/051` 轉檔配方）並掛 `cardVideo`。
- `apps/web` 的 Payload collection、REST endpoint、D1 migration 與 `DemoShell` 皆不改；
  本機 seed 依既有 045/046 紀律，不含任何 commit/push/正式站 seed/deploy。
