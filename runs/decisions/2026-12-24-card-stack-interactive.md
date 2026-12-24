# Decision：Card Stack 3D 靈感庫條目可玩化

## 背景

`card-stack-3d` 原本被寫成部落格文章（`content/posts/`），且標題是一句
文章式句子。搬到靈感庫後仍然有兩個問題：展牆 hover 時 demo 只播一次進場就
停，滑鼠移動沒有反應；文章頁右欄的 `compact` 舞台用 ScrollTrigger 跟著
sticky 欄位 scrub，訪客無法動手玩。另外專案裡沒有任何靈感庫專屬的規則或
技能，所以這類錯誤沒有 gate 能擋。

參考對象是上一則 `ring-to-ink`：demo 自己監聽 `pointermove` 驅動畫面，展牆與
舞台只負責掛載、預算與降級。

## 選項與決定

- 選項 A：保持自動播放，只在標題與文案上修正。
- 選項 B：展牆 hover 改為指標驅動，文章頁舞台改為指標／點擊／鍵盤互動，
  互動算式抽成純函式並補測試。
- 選項 C：把互動寫成獨立的 iframe 展示頁。

**決定**：選項 B。展牆保留 `PreviewContext` 的三道 gate 與 3 秒預算（使用者
確認要保留上限），只把 demo 內部的驅動從一次性 timeline 換成指標追隨；
文章頁舞台移除 sticky 欄位內的 ScrollTrigger，改為互動模式。選項 C 會失去
token、next-intl 與 `useReducedMotion()` 的共用。標題改為效果名稱
（`Card Stack 3D` / `卡片堆疊 3D`），並新增 `050` 規則與
`aura-inspiration-post` 技能。

## 影響

- `apps/web/components/inspiration/demos/CardStack3D.tsx`：三種模式
  （pinned / preview / interactive）。
- `apps/web/lib/motion/card-stack.ts`：新增 `progressFromPointer`、
  `advanceProgress` 與七個測試。
- `content/inspirations/card-stack-3d.md`：標題、摘要、caption。
- 文件：`design-system/pages/inspiration.md`、`DECISIONS.md`（UX-030）、
  `AGENTS.md`、`.cursor/rules/050-inspiration-authoring.mdc`、
  `.cursor/skills/aura-inspiration-post/SKILL.md`、
  `specs/016-inspiration-interactive-stage/`。
