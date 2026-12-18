# Decision：P2 設計系統落地

## 背景

P1 完成了可跑的骨架（Next.js + Payload + D1/R2 + Workers runtime），
但設計系統只停留在文件與 `tokens.css`：沒有 `components/`，Tailwind theme
只對應了顏色，`next lint` 未接線，vitest 沒有任何測試。
P2 要把 `MASTER.md` 的規格變成可重用的元件庫，P3 才能直接拼頁面。

開工前確認了兩個決策點：

- 首頁第 06 區 CTA 背景：維持白底反轉（`--ink-100` 底、`--sumi-900` 字），
  依 `design-system/pages/home.md` 既有規格，不改。
- P2 範圍：核心基礎（token/theme、字體、Seal/VerticalLabel/Button/Nav、
  測試與 lint 接線）。i18n middleware 與語系切換器留到後續規格。

## 選項與決定

- **元件樣式**：Tailwind utility + token 變數，而非 CSS module。
  - **決定**：utility。與 smoke 頁一致，且 `check-visual-tokens` 會掃 tsx inline style。
- **variants**：手寫 object map，不引入 `cva`。
  - **決定**：手寫。只有三個元件，避免多一個 runtime 依賴。
- **Button 的錨點形態**：`href` 時輸出 `<a>`，否則 `<button>`。
  - **決定**：同一元件雙形態。`<button>` 內包 `<a>` 是無效 HTML，Nav 的 CTA 需要連結。
  - Nav 內改用 `next/link`（`@next/next/no-html-link-for-pages` 要求）。
- **字體**：續用 `next/font/google`，但 CJK 子集不 preload。
  - **決定**：省略 `subsets`、設 `preload: false`。Noto Serif/Sans JP 的 CJK
    以大量 unicode-range 分塊提供，preload 會全抓；不 preload 讓瀏覽器只取用到的塊。
- **lint**：`next lint` → `eslint .`（flat config），並忽略建置產物與產生檔。
  - **決定**：`eslint .`。`next lint` 在 Next 15.4 已邊界化。
- **對比 gate 掃描範圍**：排除 `.next` / `.open-next` / `.wrangler`。
  - **決定**：排除。編譯後的 CSS 會把不相關的 utility（hover 背景與
    focus outline）併在同一區塊，產生原始碼從未寫過的配對。

## 影響

- 新增 `apps/web/components/{ui,layout}/`、`vitest.config.ts`、`vitest.setup.ts`。
- `tokens.css` 的 `@theme inline` 現在也對應字體、間距階梯與 z-index token。
- `globals.css` 加上淺底切換（`[data-surface]`）與中文排版預設。
- Nav 的捲動顯示、頁面轉場、磁吸游標等動效留到 P4（需 GSAP）。
- `check-contrast.mjs` 的 `collectFiles` 改了排除清單，與 `check-visual-tokens.mjs` 一致。
