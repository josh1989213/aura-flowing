# Plan：巴塞隆納河岸咖啡店 Demo（coffee-roastery）

**狀態**：實作中
**任務級距**：L3 Heavy（three.js／GSAP 動效自動升 L3）
**對應決策**：`runs/decisions/2026-12-29-coffee-riverside-demo.md`
**UIUX 規格**：`specs/002-demo-repertoire/coffee-roastery/uiux-spec.md`

## 一、技術選型

| 項目 | 選擇 | 理由 |
|---|---|---|
| 框架 | 獨立 Vite 6 + React 18 + TypeScript | 比照 `apps/demos/architecture-studio/`，`base: './'` 供 Workers Static Assets |
| 動效 | GSAP（物件式補間與 power2.out／power2.in） | 報紙 progress 由單一 `p` scrub，不建立衝突的 ScrollTrigger pin |
| 3D | three.js 動態 `import('three')` | 與 `TowerScene.tsx` 一致，reduced-motion 不載入 |
| 進度 | `[data-story-anchor]` 六段等權重 `p ∈ [0,1]` | 避免全頁 `scrollY / maxScroll` 在手機拉長段落壓縮 S3 |
| 測試 | Vitest + jsdom（純物理函式） | 3D 視覺不做 mock 斷言（AGENTS.md 7.3），改 Playwright 視覺回歸 |
| 埠號 | 5175（`strictPort: true`） | 由已落幕 `architecture-studio` 移交；不改主站 `ports:source` |

## 二、檔案異動清單

### 新增（文件）

- `runs/decisions/2026-12-29-coffee-riverside-demo.md`（三段式）
- `specs/002-demo-repertoire/coffee-roastery/uiux-spec.md`
- `specs/021-coffee-riverside-demo/plan.md`、`tasks.md`

### 新增（`apps/demos/coffee-roastery/`）

- `package.json`、`tsconfig.json`、`vite.config.ts`、`index.html`
- `src/styles/tokens.css`：U1 色票、報紙 `#E8DEC6`、木紋與 grain、固定浮層
- `src/i18n/index.ts`、`src/i18n/locales/{en,zh-TW,ja}.json`：S1–S6 三語、品牌設定、熱區提示
- `src/scene/progress.ts`：`createProgressSource()` 六段等權重
- `src/scene/cupPhysics.ts` + `cupPhysics.test.ts`：不規律手搖、阻尼 slosh、拉花 UV warp
- `src/scene/CoffeeCupScene.tsx`：動態 three.js 杯＋液體＋拉花＋蒸氣，完整 dispose
- `src/components/NewspaperStack.tsx` + `src/components/pages/Section*.tsx`：六頁報紙與 S1–S6 內容
- `src/components/CupAffordance.tsx`：固定熱區、2 次有限邀請、水平拖曳／輕點
- `src/components/CupStatic.tsx`：reduced-motion 靜態杯與拉花 WebP
- `src/App.tsx`、`src/main.tsx`

### 修改

- `specs/002-demo-repertoire/tasks.md`：勾掉 T-024
- `content/projects/coffee-brand.md`：回填 `demoSlug: coffee-roastery`、補 `cardVideo` 與 `cardPoster`
- `content/media/`：3 秒 16:10 hover 影片與 poster

### 不修改

- `decideLogs/06-local-dev-environment.md` 的 `<!-- ports:source -->`（主站 5174／8789 唯一機讀來源）
- `apps/web/public/demos/`（建置產出，由 `scripts/build-demos.mjs` 同步）
-  attached plan 檔本身

## 三、資料流

```
scroll → [data-story-anchor] 六段等權重 → damped p ∈ [0,1]
  ├─ NewspaperStack: u_i = clamp((p - i/6)*6, 0, 1) → 掀角 / 翻走 / 背面
  ├─ 時間軸刻度 + 段落文字進場（僅頁攤平）
  └─ CoffeeCupScene: p → 液面 0.92→0.30、蒸氣 α、β(p)
         ├─ cupTilt(t, events P1/P2/P3) + dragTilt
         ├─ sloshStep(state, dt, angularAccel)
         └─ latteWarp(uv, s, p, t) → UV 剪切 + 渦流
```

分層：`.story-column` z=2 → `.cup-stage` z=3（含熱區 CupAffordance）→ 固定 UI z=4。
`.cup-stage` 在手機只覆蓋底部 38–42svh，不擋上部報紙翻頁。

## 四、物理契約（`src/scene/cupPhysics.ts`）

1. `cupTilt(t, events)`：$\sum_{i=1}^{3}A_i\sin(2\pi f_i t+\phi_i)$，
   $f=0.37,0.61,1.13$ Hz、$A=0.35^\circ/0.25^\circ/0.15^\circ$，
   加 $P_j e^{-\lambda(t-t_j)}\sin(\omega(t-t_j))$（$\lambda=2.2$、$\omega=2\pi\cdot1.4$），
   clamp ±2.5°，2.5s 內收斂到 ≤0.3°。
2. `sloshStep(state, dt, angularAccel)`：$\ddot{s}+2\zeta\omega_0\dot{s}+\omega_0^2 s=-k\ddot{\theta}$，
   $\omega_0=2\pi\cdot1.1$、$\zeta=0.18$，semi-implicit Euler，`dt ≤ 1/30`；
   液面高度 $y(r,\varphi,t)=y_0(p)+s\,r\cos\varphi+a_2 J_1(kr)\cos(\omega_2 t)\cos\varphi$
   不穿杯壁／杯底，10,000 步無 NaN。
3. `latteWarp(uv, s, p, t)`：$uv' = uv + \alpha s(r\cos\varphi,r\sin\varphi)+\beta(p)\nabla\psi(uv,t)$，
   $\beta(p)$ 隨 $p$ 增大、UV clamp [0,1]，S3 清晰、S5 _softening、S6 被 crema 吞回。

## 五、段落分鏡

| 段／時間／p | 內容 | 動效 | 3D 狀態 |
|---|---|---|---|
| S1 15:30 `0–0.167` | 木桌、法桐葉影、河面光斑、主標「一個不用趕時間的下午」＋虛構宣告 | 標題 600ms 進場＋光斑橫移（2 元素） | 液面 0.92、拉花清晰、蒸氣 α 0.3 |
| S2 15:40 `0.167–0.333` | 木質菜單卡、Huila（可可／橙皮／烤杏仁）＋Guji（白花／柑橘／蜂蜜） | 卡片 500ms、hover 200ms（頁平整時） | 蒸氣 α→0.8 |
| S3 15:50 `0.333–0.500` | 杯落桌微距留白：「杯被放上木桌，香氣才真正散開」；首次攤平播 2 次邀請脈衝 | sticky 停留，無額外 pin | $P_1$ 落桌 → ±2.5° → slosh → 拉花推歪回正、蒸氣全開 |
| S4 16:00 `0.500–0.667` | `Esquerra del Riu` 左岸特調配方三列（豆／香氣／做法）＋1px 木色引線 | 三列逐行 600ms；hover／tap 200ms 暖黏土標記＋蒸氣 | 液面 ~0.80、拉花最清晰、蒸氣 α 0.9 |
| S5 16:30 `0.667–0.833` | 河風、法桐葉影：「風把咖啡香帶到河上」 | 2 片葉影 1 群組＋pointer 光斑（翻頁時停） | $P_2$＋$P_3$、液面 ~0.65、拉花軟化 |
| S6 17:00 `0.833–1.000` | crema 圈、斜陽拉長、「再坐一會兒」＋返回本站按鈕 | 蒸氣淡出 250ms、末行 500ms | 液面 ~0.30、蒸氣 α→0、杯晃 ≤0.3° |

## 六、實作順序與驗收

見 `tasks.md`。每步先有失敗測試再實作（TDD 適用於 cupPhysics 純函式）。

## 七、主站接線

`content/projects/coffee-brand.md` → `demoSlug: coffee-roastery`；停 dev servers →
`pnpm --filter web seed` → 重啟。錄 3 秒 16:10 hover 影片（H.264/yuv420p/faststart/-an/-t 3/-crf 30，
<500 KB）至 `content/media/` 並補 `cardVideo`。`scripts/build-demos.mjs` 自動掃到新目錄。

## 八、驗證與交付

- demo：`npx vitest run`、`npx tsc --noEmit`、`npm run build`（dev servers 停機時）
- 根：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`node scripts/check-all.mjs`
  （含 `check:ports`、`check:demo-isolation`、`check:demo-tsconfig`、`check:build-guard`、`check:release-authority`）
- 視覺：375／768／1024／1440px × `p=0/0.08/0.17/0.25/0.42/0.50/0.58/0.75/1`，
  含左下掀角中段與 `#E8DEC6` 背面；375px 輕點／水平拖曳 500ms 內 slosh 可感知、
  垂直捲動仍翻頁、2 次邀請脈衝播完即停、reduced-motion 靜態降級
- 交付：列出 `git status --short` 待送出清單，**不 commit／push／deploy**（`.cursor/rules/052`）
