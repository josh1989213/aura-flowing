# Decision：P4 動效系統採分層漸進（D 方案）

## 背景

P4 要做「動起來」。`design-system/MASTER.md` 第六節已定義兩種動詞
（滲 / 流）、參數範圍、每視窗 ≤ 2 動畫、reduced-motion 降到底等硬規則。
問題是怎麼把這些規則拆成可實作、可驗收的層次，而不是一次改全站。

## 選項與決定

- 選項 A：純 CSS（transition + IntersectionObserver）。
- 選項 B：GSAP + ScrollTrigger 全站統一層。
- 選項 C：B 加上 Hero three.js。
- **決定**：選項 D，分層漸進。
  1. CSS 微互動（hover、focus、卡片掃光）
  2. `useMotion`（GSAP + ScrollTrigger，依 `data-motion` 宣告）
  3. Hero three.js 墨暈場景，單獨動態載入

理由：每一層可獨立交付與驗收；「每視窗 ≤ 2 動畫」比較容易稽核；
Hero 場景是最貴的一層，可以後補而不卡住前兩層。

其他配套決定：

- **不引入 SplitText**：它是 GSAP Club 外掛。Hero 標題改用逐行 span + `clip-path`。
- **磁吸只在桌機**：`gsap.matchMedia()` 的 `(min-width: 768px)` 才建立，行動端刪除。
- **three.js 只在桌機且非 reduced-motion 載入**：否則顯示靜態墨暈 SVG。
- **參數集中**：`lib/motion/config.ts` 是 MASTER 6.1 的程式化鏡像，
  避免各元件各自寫 0.6 / 0.25。

## 影響

- `apps/web` 首次加入 `gsap` 與 `three` 兩個 runtime 依賴。
- `(site)/layout.tsx` 多一個 client provider；SSG 頁面本身不變。
- 動效不做單元測試，驗證依賴截圖與人工驗收（AGENTS.md 7.3）；
  只有參數與純函式有測試。
- 頁面轉場跨所有路由，標記為 optional，前三層完成後再評估。
