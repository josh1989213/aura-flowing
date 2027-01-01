# 任務：SignalDesk — AI 業務開發 Workflow 操作台 Demo

**狀態**：進行中
**對應計畫**：[plan.md](./plan.md)
**更新日期**：2027-01-01

> 每個任務必須**可獨立驗收**。做完就能確認對或不對。

---

## 階段一：前置

- [x] **T-001** 已讀 `AGENTS.md` 的紅線與事實來源索引
- [x] **T-002** 已讀 `design-system/MASTER.md` 與 `design-system/pages/demo.md` 相關章節
- [x] **T-003** 已寫 `runs/decisions/2027-01-01-ai-outbound-workspace.md` 與 `specs/002-demo-repertoire/spec.md` FR-012 例外
- [x] **T-004** 已確認本任務為 L3 Heavy，dev port 5175 由 coffee-roastery 移交

---

## 階段二：測試先行（scaffold）

- [ ] **T-010** 寫 `src/domain/camera.test.ts` failing test（RED：world↔screen、pan/zoom clamp、拖曳邊界）
- [ ] **T-011** 確認失敗原因是功能不存在，不是測試寫錯
- [ ] **T-012** 涵蓋座標換算、clamp 上下界、拖曳內容與容器尺寸邊界

---

## 階段三：實作骨架（scaffold）

- [ ] **T-020** 建立 Vite/React/TS 骨架、Blueprint `tokens.css`（`--sheet`）、`vite.config.ts` 5175 strictPort、`tsconfig.json` 排除 `*.test.*`
- [ ] **T-021** 實作 `camera.ts` 使 T-010 測試全綠（GREEN）
- [ ] **T-022** 實作 `SpaceStatic.tsx`（SVG 備援，端點由 world 座標推導）與 `MobileTabs.tsx`
- [ ] **T-023** 實作 `EntranceOverlay.tsx`（≤600ms 描繪入場、任意 click/keydown 跳終態、reduced-motion 與 `?preview=1` 略過）
- [ ] **T-024** `App.tsx` DOM 骨架首幀送 `postMessage({type:'ready'})`，不等 Three.js 與入場
- [ ] **T-025** `pnpm check:ports`、`pnpm check:demo-isolation`、`pnpm check:demo-tsconfig` exit 0

---

## 階段四：領域引擎（domain，TDD）

- [ ] **T-030** 寫 `accounts.ts` 固定 seed RNG（312 候選 → 去重 116，聚合計數先算）
- [ ] **T-031** 先寫 `scoring.test.ts`、`signals.test.ts`、`suppression.test.ts`、`drafts.test.ts`、`terminal.test.ts`（RED）
- [ ] **T-032** 實作 `src/domain/{scoring,signals,suppression,drafts,terminal}.ts`（GREEN）
- [ ] **T-033** 負向探針：改權重→名單變、改門檻→筆數變、退訂必排除、blocked 草稿不可核准、同參數 deterministic、log 行對應節點
- [ ] **T-034** demo 目錄 `npm test` 全綠

---

## 階段五：Workbench（可玩）

- [ ] **T-040** `NodeCard.tsx`＋`SideRail.tsx`：八主節點＋回饋線、拖曳更新 world 座標、連線端點自動跟隨
- [ ] **T-041** `Inspector.tsx`：三旋鈕（權重／門檻／語氣）＋證據＋分數拆解，綁共用狀態
- [ ] **T-042** `App.tsx` GSAP 單一主時間軸＋`ApprovalPanel.tsx`（核准／退回 v1→v2／略過皆真實改狀態）
- [ ] **T-043** `TerminalDrawer.tsx`：可收合、點行定位節點並飛鏡頭
- [ ] **T-044** 30 秒完整腳本可走完（改權重→重跑→核准→寄送狀態→CRM 同步）

---

## 階段六：Three.js 空間層與 Command（space）

- [ ] **T-050** `SpaceLayer.tsx` 動態 `import('three')`：雙層格線 shader、單一 BufferGeometry 連線、單一 InstancedMesh 資料包 ≤120、群聚與風險著色（亮底 normal blending）
- [ ] **T-051** Command 雙模式鏡頭切換（進 600ms／回 300ms）、點群聚 fly-to 回 Workbench 節點
- [ ] **T-052** 效能接線：`setPixelRatio(min(dpr,2))`、手機/preview 1.5、ResizeObserver＋rAF 節流、dt 鉗制、RAF 僅 dirty 跑、`document.hidden` 暫停、dispose
- [ ] **T-053** WebGL 失敗或 import 拒絕：`cancelled` 旗標防競態、無縫落 `SpaceStatic`；保留 SVG-only 回退旗標
- [ ] **T-054** kill WebGL 自動落 SVG；閒置無連續渲染；回報各 chunk gzip

---

## 階段七：降級與錄影（degrade）

- [ ] **T-060** `prefers-reduced-motion`：完全不 import three chunk、跳過入場、Run 點按逐格推進、終端一次顯示完成行
- [ ] **T-061** 375px 底部三頁籤 ≥44px、Command 三張狀態卡、無橫捲；鍵盤 Tab/方向鍵/Enter 走訪節點與核准，focus 可見
- [ ] **T-062** `?preview=1` 跳過入場直接 Run 自動循環；量測骨架首幀→ready <1.5s、入場任意輸入即達終態
- [ ] **T-063** 錄 3 秒卡片影片（`?preview=1` → ffmpeg H.264/yuv420p/faststart/-an/-t 3/-crf 30，依 `.cursor/rules/051`）並掛 `cardVideo`

---

## 階段八：整合與驗證（integrate）

- [ ] **T-070** 改寫 `content/projects/saas-dashboard.md`（`demoSlug`、`tech`、`designConcept`、中英 `interactions`、正文三段、deterministic simulation 如實揭露）
- [ ] **T-071** `node scripts/build-demos.mjs ai-outbound-workspace` 建置並複製到 `apps/web/public/demos/`
- [ ] **T-072** 本機 seed 同步（先 `.\scripts\dev-servers.cmd -Stop` → seed → `-Restart`，依 045/046；不含正式站 seed／commit／push／deploy）
- [ ] **T-073** 目視 `/works` 卡片影片與 `/demo/ai-outbound-workspace`（375／768／1024／1440）
- [ ] **T-074** 驗證：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm check`（11 gates）、demo 目錄 `npm test` / `npm run typecheck` / `npm run build`，逐條記錄 exit code
- [ ] **T-075** T-051 commit message 附驗證輸出（由使用者明確下達後才代為 commit；本任務不 commit）

---

## 驗收紀錄

| 項目 | 結果 | 備註 |
|---|---|---|
| typecheck | | |
| lint | | |
| test | | |
| contrast | | |
| tokens | | |
| rules | | |
| mcp | | |
| build | | |
| 人工驗收 | | |
