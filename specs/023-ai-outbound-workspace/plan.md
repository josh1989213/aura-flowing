# 計畫：SignalDesk — AI 業務開發 Workflow 操作台 Demo

**狀態**：實作中
**任務級距**：L3 Heavy
**建立日期**：2027-01-01
**對應規格**：[spec.md](./spec.md)
**對應實施計畫**：`~/.cursor/plans/ai_outbound_workspace_demo_d76f8fcd.plan.md`

> 這份文件回答**怎麼做**。技術選型、檔案異動、資料流。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| App 骨架 | 獨立 Vite + React 18 + TypeScript（不進 pnpm workspace） | 比照 `coffee-roastery`，由 `scripts/build-demos.mjs` 自動 install/build/copy，互不干擾 |
| 埠號 | 5175，`strictPort: true` | 咖啡 demo 竣工釋出，比照既有移交先例；主站 5174/8789 不動 |
| 狀態 | 單一 React state + useRef 共用 world 座標／鏡頭／進度 | DOM 管操作、Three 只讀不寫，避免三層狀態分裂 |
| 編排 | GSAP 3.12.5 單一主時間軸 | Run 序列、第 7 節點暫停、鏡頭 fly-to 集中控管；離場 kill |
| 空間層 | three 0.187 動態 `import()`＋SVG 靜態備援 | DOM 骨架與 `ready` 不等 Three；reduced-motion／WebGL 失敗不載 chunk |
| 資料 | 固定 seed RNG 純函式引擎＋Vitest | deterministic 可重現、可單元測試、直接從 `content` 思路隔離頁面 |
| 視覺 | Blueprint 工程圖紙（`tokens.css` 唯一來源） | 與本站 token／字體隔離；`--sheet` 避開 `check-demo-isolation` 的 `--paper` 正則 |

> 技術選型已於 `runs/decisions/2027-01-01-ai-outbound-workspace.md` 落檔。

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/demos/ai-outbound-workspace/package.json` | React 18、GSAP、three、Vitest、RTL 與 scripts |
| `apps/demos/ai-outbound-workspace/vite.config.ts` | `base: './'`、`port: 5175`、`strictPort: true`、jsdom test |
| `apps/demos/ai-outbound-workspace/tsconfig.json` / `tsconfig.node.json` / `index.html` | production tsc 排除 `*.test.*` |
| `src/styles/tokens.css` | §2.1 Blueprint 色票、字體、格線佔位、零圓角無陰影 |
| `src/data/accounts.ts` | deterministic 312→116 帳戶資料集與聚合計數 |
| `src/domain/{camera,scoring,signals,suppression,drafts,terminal}.ts` | 純函式引擎（全部可測） |
| `src/domain/*.test.ts` | TDD 紅綠測試與負向探針 |
| `src/scene/{SpaceLayer,SpaceStatic}.tsx` | Three.js 懶載格線/連線/資料包/群聚；SVG 備援 |
| `src/components/{TopBar,SideRail,NodeCard,Inspector,TerminalDrawer,ApprovalPanel,CommandOverview,MobileTabs,EntranceOverlay}.tsx` | 操作台元件 |
| `src/App.tsx` | 雙模式骨架、狀態機、GSAP 主時間軸、`?preview=1`、ready postMessage |
| `runs/decisions/2027-01-01-ai-outbound-workspace.md` | 三段式工作期決策 |
| `specs/023-ai-outbound-workspace/{spec,plan,tasks}.md` | L3 Heavy 三階段文件 |
| `specs/002-demo-repertoire/ai-outbound-workspace/uiux-spec.md` | Blueprint 設計系統單一真實來源 |

### 修改

| 檔案 | 改什麼 | 影響範圍 |
|---|---|---|
| `specs/002-demo-repertoire/spec.md` | 補 FR-012 SaaS 固定視窗操作台例外 | 文件與 gate 對照；其餘四 demo 不變 |
| `content/projects/saas-dashboard.md` | `demoSlug`、中英展示文案、正文三段、`cardVideo` | `/works` 與 `/works/[slug]` 展示 |

### 刪除

| 檔案 | 為什麼 |
|---|---|
| 無 | — |

---

## 資料流

```
固定 seed RNG ──► accounts.ts (312 候選 → 去重 116)
                       │
訪客三旋鈕（權重 / 門檻 / 語氣）──► scoring / signals ──► suppression ──► drafts
                       │                                     │
                       ├──► terminal.ts (log 投影) ◄─────────┘
                       ▼
共用狀態機（world 座標・pan/zoom・Run 進度・核准狀態）
       ├──► DOM（React 操作與文字）
       ├──► GSAP 單一主時間軸（Run 序列・暫停核准・fly-to）
       └──► Three.js 空間層（只讀，normal blending）
              └─ reduced-motion / WebGL 失敗 ──► SVG SpaceStatic
```

DOM 骨架首幀 → `postMessage({type:'ready'})` → 父層 250ms 淡入；
Three.js chunk 背景懶載，就緒後 300ms opacity 淡入交接；不入串行等待。

---

## 實作順序

1. **文件**：Decision Log、spec/plan/tasks、002 UIUX 與 FR-012 例外，跑 `check:rules/pages/ports`
2. **鏡頭與骨架**：camera TDD（RED→GREEN）、SVG 備援、≤600ms 入場可跳、手機三頁籤、`ready` postMessage
3. **領域引擎**：accounts、scoring、signals、suppression、drafts、terminal 全 TDD＋負向探針
4. **Workbench**：拖曳節點、三旋鈕 Inspector、GSAP Run 時間軸與核准面板、終端點行定位
5. **Three.js＋Command**：懶載空間層、雙模式鏡頭 uniform 反轉、dirty-only RAF、dispose、WebGL 降級
6. **降級與錄影**：reduced-motion、375px/鍵盤、效能量測、`?preview=1` 3 秒卡片影片
7. **整合**：`saas-dashboard.md`、`build-demos`、本機 seed 同步、四寬度目視、11 gates 驗證

> 每一步都有可獨立驗收的退出條件（見 `tasks.md`）。

---

## 設計系統對應

| UI 元素 | 對應 token／來源 |
|---|---|
| 畫布／面板底 | `--sheet: #F8FAFC`（`--paper` 會觸發 demo 隔離 gate） |
| 主文字／標題 | `--ink: #0F172A`（17.06:1）／`--ink-soft: #334155`（9.90:1） |
| 註解／時間戳 | `--muted: #64748B`（4.55:1，≥12px） |
| 連線／格線／Run 按鈕 | `--blueprint: #2563EB`（4.94:1；白字 5.17:1） |
| 節點編號／版本戳記 | `--blueprint-deep: #1E3A8A`（9.90:1） |
| 次要連線／資料包 | `--cyan: #0891B2`（非文字） |
| 待核准標記 | `--amber: #D97706`（非文字標記，狀態文字用 `--ink`＋圖示） |
| Command 藍圖底 | `--navy: #0B1F4A`（白字 15.33:1、`#60A5FA` 6.31:1） |
| 標題／數字／終端 | Space Grotesk／Inter／Fira Code（Google Fonts，與本站字體隔離） |
| 形狀／分層 | 零圓角、無 box-shadow、1px 線、focus 用 `outline` |

---

## 測試計畫

| 層 | 測什麼 | 工具 |
|---|---|---|
| 單元 | `camera` 座標換算/clamp、`scoring`、`signals`、`suppression`、`drafts`、`terminal`；負向探針 | Vitest |
| 元件 | 入場即時跳終態、核准三動作、終端點行定位、手機三頁籤 | Vitest + RTL |
| 視覺 | Blueprint token 合規與 demo 隔離 | `check:demo-isolation` / `check:demo-tsconfig` / `check:contrast` |
| 規則 | 規則索引、頁面規格、埠號、建置守衛、送出授權 | `pnpm check`（11 gates） |
| 動效／three.js | 不做單元測試；以四寬度目視、`ready` 量測、chunk gzip、kill WebGL 與 reduced-motion 人工驗收 | 視覺回歸＋人工驗收 |

---

## 風險與緩解

| 風險 | 影響 | 緩解 |
|---|---|---|
| 三層座標對齊工時 | 最高 | 先以 SVG 備援驗證座標系，Three 共用同一份狀態；卡住時啟用 SVG-only 旗標 |
| bundle 超 500KB | 效能不達標 | Three chunk 獨立量測；先降資料包上限與格線層數，不放寬預算 |
| 被看成「假 SaaS」 | 專業感受損 | 圖框誠實標示、每個結論附證據與分數拆解、文案如實寫 deterministic simulation |
| FR-012 衝突 | 規格矛盾 | Decision Log 與 002 例外註記明記，其餘四 demo 維持長捲動 |

---

## 驗收關卡

- [ ] demo 目錄 `npm test`、`npm run typecheck`、`npm run build` 全綠
- [ ] `pnpm typecheck`、`pnpm lint`、`pnpm test` exit 0
- [ ] `pnpm check`（11 gates）全綠
- [ ] `pnpm check:ports`（5175 移交，階段二與完工各一次）
- [ ] 入場 ≤600ms、任意輸入跳終態、首幀 → ready <1.5s
- [ ] reduced-motion 不載 three chunk；kill WebGL 落 SVG；閒置停渲染
- [ ] 375／768／1024／1440 四寬度目視無橫捲
- [ ] 對應文件（002、saas-dashboard.md、Decision Log）已同步更新
