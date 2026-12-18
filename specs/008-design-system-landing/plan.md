# 計畫：設計系統落地（P2）

**狀態**：已完成
**任務級距**：L3 Heavy
**建立日期**：2026-12-18
**對應規格**：無（L3 Heavy 只需 plan + tasks）
**工作期決策**：[`runs/decisions/2026-12-17-design-system.md`](../../runs/decisions/2026-12-17-design-system.md)

> 這份文件回答**怎麼做**。把 `design-system/MASTER.md` 的規格落成元件庫。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 元件樣式 | Tailwind utility + token 變數 | 與 smoke 頁一致；gate 掃 tsx inline style |
| variants | 手寫 object map（不引入 `cva`） | 只有三個元件，避免多一個 runtime 依賴 |
| Button | `href` 時輸出 `<a>`，否則 `<button>` | `<button>` 內包 `<a>` 是無效 HTML |
| 路由連結 | `next/link` | `@next/next/no-html-link-for-pages` 要求 |
| 測試 | Vitest + RTL + jsdom | AGENTS.md 7.1；UI 元件門檻 ≥ 70% |
| Lint | `eslint .`（flat config） | `next lint` 在 Next 15.4 已邊界化 |
| 字體 | `next/font/google`，CJK 不 preload | 只載入用到的 unicode-range 分塊 |

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/web/components/ui/Seal.tsx` | AF 朱印，縱排、`rotate(-3deg)`、偽元素刻邊、`size` 44/52 |
| `apps/web/components/ui/VerticalLabel.tsx` | 縦書き側標，index 用 `--indigo-300`，手機水平 |
| `apps/web/components/ui/Button.tsx` | 主/次 × 暗/淺底，`href` 時輸出錨點 |
| `apps/web/components/ui/index.ts` | 匯出 ui 元件 |
| `apps/web/components/layout/Nav.tsx` | 固定頂導覽列、Seal、主路由、WhatsApp CTA、手機選單 |
| `apps/web/components/ui/{Seal,VerticalLabel,Button}.test.tsx` | 元件測試 |
| `apps/web/components/layout/Nav.test.tsx` | 導覽測試 |
| `apps/web/vitest.config.ts` | jsdom、React plugin、`@/*` alias |
| `apps/web/vitest.setup.ts` | jest-dom + RTL cleanup |

### 修改

| 檔案 | 改什麼 |
|---|---|
| `apps/web/app/tokens.css` | `@theme inline` 補字體、間距階梯、z-index |
| `apps/web/app/(frontend)/globals.css` | 淺底切換、中文排版預設 |
| `apps/web/app/(frontend)/layout.tsx` | CJK 字體不 preload |
| `apps/web/app/(frontend)/page.tsx` | smoke 頁改用 Nav/Seal/VerticalLabel/Button |
| `apps/web/package.json` | `lint` → `eslint .`、`test:watch`、測試 devDeps |
| `apps/web/eslint.config.mjs` | 忽略建置產物與產生檔 |
| `scripts/check-contrast.mjs` | `collectFiles` 排除 `.next` / `.open-next` / `.wrangler` |

---

## 資料流

無資料層改動。元件皆為純展示元件：

```
page.tsx ─┬─ <Nav />                （Seal + next/link 導覽 + WhatsApp CTA）
          ├─ <VerticalLabel index text />
          ├─ <Button variant surface /> 或 <Button href />
          └─ <Seal size />
```

---

## 對既有文件的影響

- `design-system/MASTER.md`：不變（元件是既有規格的實作）。
- `design-system/DECISIONS.md`：未新增決策（刻邊用偽元素屬實作細節）。
- `runs/decisions/2026-12-17-design-system.md`：已寫。
- `decideLogs/`：不需改。

---

## 風險與緩解

| 風險 | 緩解 |
|---|---|
| CJK 子集不支援導致建置失敗 | 實測 `preload: false` + 省略 subsets，建置通過 |
| 朱色 gate 白名單誤判 Seal | class 含 `seal`，gate 以區塊脈絡比對通過 |
| `backdrop-filter` 越界 | 只在 Nav 使用，gate 放行 |
| 間距不在 8px 階梯 | 一律用 token 對應 utility，gate 0 違規 |

---

## 驗收關卡

- [x] `pnpm typecheck` exit 0
- [x] `pnpm lint` exit 0
- [x] `pnpm test` 4 files / 14 tests passed
- [x] `node scripts/check-all.mjs` all gates passed
- [x] `pnpm build` exit 0
- [x] token gate 負向探針（違規 exit 1、移除後 exit 0）
- [ ] 375 / 768 / 1024 / 1440 四寬度目視（需人工在瀏覽器驗收）
