# Plan：咖啡杯獨白重寫（coffee-roastery）

**狀態**：待實作（特寫五項修復見 `runs/decisions/2027-01-01-coffee-visual-fixes.md`）
**任務級距**：L3 Heavy（three.js／shader 動效自動升 L3）
**對應決策**：`runs/decisions/2027-01-01-coffee-cup-only.md`
**UIUX 依據**：`specs/002-demo-repertoire/coffee-roastery/uiux-spec.md`（U1 Nature Distilled 色票與字體）
**實作總計畫**：`C:\Users\user\.cursor\plans\咖啡杯獨白重寫_3bc49bc8.plan.md`

## 一、目標與定位

清空 2026-12-29 版失敗的 2D 河岸與報紙層，只保留可互動的 3D 咖啡杯，
以「美景、咖啡、來了之後時間停止」為行銷主軸，節奏定調「緩慢、優雅、清閒」：

- **A 骨架《冷掉之前》**：9–10 段短詩、15:30→17:00，見底、拉花消散、蒸氣淡去。
- **B 高潮《杯中的河畔倒影》**：拉花在特寫時 morph 成橋＋天際線＋欄杆，
  不用真實河景照片或影片。
- **C-lite《擋風》**：指標＝河風、拖曳＝護杯、點按＝喚香但不逆轉結局。
- **UI/UX 定案（1+2 混合）**：方案一米紙留白＋Motion 2 效能骨架
  ＋方案二完整到店資訊實心紙卡；零 blur、零陰影、零圓角、不新增字體。

## 二、技術選型

| 項目 | 選擇 | 理由 |
|---|---|---|
| 框架 | 維持獨立 Vite 6 + React 18 + TypeScript | `base: './'` 供 Workers Static Assets，不改 `ports:source` |
| 進度 | 總滾動距離 `p ∈ [0,1]`＋阻尼常數 0.06–0.08 | 600–800svh 長軌道製造慢節奏；拖曳不經阻尼 |
| 3D | 維持 three.js 動態 `import('three')` | reduced-motion 不載入；`CupStatic` 首幀占位 |
| 倒影 | `LATTE_FRAGMENT` 2D SDF + `uCity` uniform | 零新增貼圖/模型，低成本；`cityReflectionAmount(p)` 為純函式 |
| 文案 | `src/i18n/locales/{en,zh-TW,es}.json` | 日語改西語，`segments` 與 `visit` 取代舊 `sections` |
| 測試 | Vitest + jsdom 純函式 | 3D 視覺不做 mock 斷言，改四寬度人工視覺回歸 |

## 三、檔案異動

### 新增
- `src/components/StoryOverlay.tsx`：9–10 段短詩與時間標籤、`visit` 資訊紙卡
- `src/components/VisitMap.tsx`（或 StoryOverlay 內子元件）：抽象 SVG 地圖 ≤30KB
- `src/i18n/locales/es.json`
- `src/scene/cityReflection.ts`（或併入 `cupPhysics.ts`）：`cityReflectionAmount(p)`、
  `windShield(dragDeg)` 純函式與測試

### 修改
- `src/App.tsx`：移除 river-backdrop/NewspaperStack/時間軸，接入 StoryOverlay
- `src/styles/tokens.css`：刪 2D 河景與報紙 CSS，改米紙標本舞台與資訊紙卡
- `src/scene/progress.ts`：改極簡總滾動距來源
- `src/scene/cupPhysics.ts`：加入 `cityReflectionAmount`、`windShield`
- `src/scene/CoffeeCupScene.tsx`：刪木桌/杯墊/木紋載入，改 ShadowMaterial 接影，
  加 SDF 城市倒影與 shield oul
- `src/scene/cameraPose.ts`：拉寬 closeup 進退邊界、校準 mobile/desktop 姿態
- `src/i18n/index.ts`、`src/i18n/locales/{en,zh-TW}.json`：ja→es、新 keys
- `package.json`：無引用則移除 `gsap`

### 刪除
- `src/components/NewspaperStack.tsx`、`NewspaperStack.test.ts`
- `src/assets/wood-color.webp`、`wood-bump.png`
- `scripts/bake-wood-textures.mjs`
- `src/i18n/locales/ja.json`

## 四、資料流

```mermaid
flowchart TD
    Scroll["長滾動軌道 600-800svh"] --> Progress["阻尼 p 0→1（0.06-0.08）"]
    Progress --> Overlay["StoryOverlay<br/>時間 + 短詩 / visit 紙卡"]
    Progress --> Physics["cupPhysics<br/>液位 / β / cityReflectionAmount"]
    Pointer["指標 / 拖曳 / 點按"] --> Shield["windShield"]
    Physics --> Scene["CoffeeCupScene<br/>SDF 城市倒影 + 蒸氣"]
    Shield --> Scene
```

## 五、驗收

1. 純函式 RED→GREEN：`cityReflectionAmount`、`windShield`、新 `progress`、
   `cameraPose`；`cupPhysics.test.ts`、`CupAffordance.test.tsx` 維持綠。
2. `npm run typecheck`、`npm run test`、`npm run build`（demo 目錄，CI 隔離）。
3. `pnpm check:demo-isolation`、`pnpm check:demo-tsconfig`、`pnpm check:tokens`、
   `pnpm check:release-authority`，必要時全套 `pnpm check`。
4. reduced-motion 不載入 three.js、只顯示 `CupStatic` 與靜態 visit 卡。
5. 375/768/1024/1440 四寬度視覺回歸：杯耳不裁切、文字不遮杯、
   資訊卡可讀、無外部地圖請求、假電話無 `tel:` 連結。
6. 未經使用者明確下達不 commit/push，不執行 deploy（`.cursor/rules/052`）。
