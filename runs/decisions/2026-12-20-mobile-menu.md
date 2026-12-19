# Decision：行動版漢堡選單的定位與進場動效

## 背景

行動版漢堡選單開啟後，選單文字與頁面上的元素、文字重疊，看不清楚。

根因不是「沒有背景」——面板其實有 `bg-sumi-900`。真正的問題是
`Nav.tsx` 的 `<header>` 帶有 `backdrop-filter: blur(8px)`。
依 CSS Filter Effects 規格，`filter` / `backdrop-filter` 非 `none`
的元素會成為 `position: fixed` 後代的 **containing block**。
因此面板的 `fixed inset-0 top-16` 不是對視窗定位，而是對
只有 64px 高的 header 定位：面板被壓成一條，內容溢出到面板外，
底色也只剩 header 那一小塊，文字自然和頁面重疊。

## 選項與決定

- 選項 A：保留 `<details>`，把面板的 `fixed` 改成 `absolute` 並手算高度。
  - 可行但仍受 header 的高度限制，且 `<details>` 點連結不會收合、
    不會鎖捲動、沒有 `aria-expanded` / focus 管理。
- 選項 B：以 React state 控制開合，面板 `createPortal` 到 `document.body`。
  - 脫離 header 的 containing block，面板真正覆蓋視窗。
  - 可補齊無障礙與互動行為。
- 進場動效：純 CSS transition 或 GSAP。
  - 純 CSS 無法做 stagger，也無法在離場結束後才卸載面板。
  - GSAP 已有 `@gsap/react` 與 `MOTION` 參數，且專案規則要求動效歸類滲/流。

**決定**：選項 B + GSAP「滲」動效（`data-motion="permeate"`）。

## 影響

- `apps/web/components/layout/Nav.tsx` 由 `<details>` 改為 state + portal，
  並以 `useGSAP` 做進場 timeline、`gsap.to` 做離場。
- 新增行為：Esc 關閉、背景捲動鎖定、點連結即關閉、關閉後 focus 回到漢堡鈕。
- `design-system/MASTER.md` 7.3 節補上 containing block 的注意事項與動效規格。
- 動效本身不做單元測試（`041-tdd.mdc` 第三節），測試只覆蓋開合、
  portal 位置、連結後關閉、Esc + focus 還原；視覺以人工／P4 視覺回歸驗收。

## 後續調整（同日）

第一版進場（連結 `y: 16` 淡入、stagger 0.04）太快，看不出動效；面板也不透明。

- **半透明但不模糊**：`backdrop-filter` 只允許出現在導覽列與 demo 工具列，
  且設計系統禁止玻璃模糊。因此面板改成 `bg-sumi-900/85`，頁面只變暗透出，
  不修改例外、不動 gate。
- **遮罩上浮**：連結包在 `overflow-hidden` 內層，以 `yPercent: 100 → 0`
  上浮，比純位移淡入更容易辨識（字是從遮罩後「長出來」）。stagger 加大到
  0.06，整體約 0.7s，仍在上限內。`MOTION.stagger` 是全域參數，所以在呼叫處
  顯式覆寫，不改 `lib/motion/config.ts`，避免影響其他動效。
