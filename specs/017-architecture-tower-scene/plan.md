# 計畫：建築事務所大樓背景場景（Architecture Tower Backdrop）

**狀態**：待施工
**任務級距**：L3 Heavy（動效、three.js，依 AGENTS.md 0.3 自動升級）
**建立日期**：2026-12-25
**對應規格**：[`specs/002-demo-repertoire/spec.md`](../002-demo-repertoire/spec.md)

> 這份文件回答怎麼做。技術選型、檔案異動、資料流。

---

## 技術選型

| 面向 | 選擇 | 理由 |
|---|---|---|
| 渲染 | three（與 apps/web 同版 ^0.187.0） | 既有依賴，動態 import 不進主 bundle |
| 陰影 | PCFSoftShadowMap + 正交陰影相機 | 真 shadow map，條件重烘 |
| 動畫 | 純 rAF + scroll listener | 本場景無 timeline，不用 GSAP |
| 幾何 | InstancedMesh 三種構件，程式化 | 無外部模型檔 |
| 測試 | vitest（demo 新增） | 測 sun.ts / tower.ts 純函式 |

---

## 檔案異動清單

### 新增

| 檔案 | 內容 |
|---|---|
| `apps/demos/architecture-studio/src/scene/sun.ts` | 太陽位置、天空色、相機位置純函式 |
| `apps/demos/architecture-studio/src/scene/sun.test.ts` | 邊界、clamp、對稱、單調測試 |
| `apps/demos/architecture-studio/src/scene/tower.ts` | 參數化幾何 buildTower + TOWER_PARAMS |
| `apps/demos/architecture-studio/src/scene/tower.test.ts` | instance 數量、包圍盒測試 |
| `apps/demos/architecture-studio/src/scene/TowerScene.tsx` | client 元件，renderer + 燈光 + shadow + dispose |
| `apps/demos/architecture-studio/src/scene/TowerStatic.tsx` | CSS 天空 + SVG 剪影降級 |
| `apps/demos/architecture-studio/src/scene/TowerBackdrop.tsx` | matchMedia 分流外層 |
| `specs/017-architecture-tower-scene/tasks.md` | 施工清單 |

### 修改

| 檔案 | 改什麼 |
|---|---|
| `apps/demos/architecture-studio/package.json` | 加 three、@types/three、vitest |
| `apps/demos/architecture-studio/src/styles/tokens.css` | 天空／scrim token |
| `apps/demos/architecture-studio/src/App.tsx` | 掛 TowerBackdrop，移不透明底色，加 scrim |
| `specs/002-demo-repertoire/architecture-studio/uiux-spec.md` | 補背景大樓段 |

---

## 資料流

```mermaid
flowchart TD
  Scroll[window.scrollY] --> P["p (0..1, damped)"]
  P --> Sun[sunAt p]
  P --> Sky[skyAt p]
  P --> Cam[cameraAt p]
  Sun --> Light[DirectionalLight]
  Light --> Shadow{"delta > 0.5deg?"}
  Shadow -->|yes| Bake[needsUpdate=true]
  Shadow -->|no| Skip[keep]
  Reduced{"reduced-motion"} -->|yes| Static[TowerStatic]
  Reduced -->|no| Scene[TowerScene]
  Mobile{"width < 768"} -.->|"fov 56 / pixelRatio 1.5 / centered tower"| Scene
```

---

## 實作順序

1. 文件先行（本檔 + tasks.md + 決策紀錄）
2. 相依（package.json + install）
3. 純函式先 RED 再 GREEN（sun.ts + sun.test.ts）
4. 幾何（tower.ts + tower.test.ts）
5. 渲染（TowerScene.tsx）
6. 降級（TowerStatic + TowerBackdrop）
7. 版面共存（tokens.css + App.tsx）
8. 文件同步（uiux-spec.md + tasks.md + DEV 日誌）
9. 驗證

---

## 驗收關卡

- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm test` 全綠
- [ ] `pnpm build` exit 0
- [ ] `node scripts/check-demo-isolation.mjs` exit 0
- [ ] `node scripts/check-all.mjs` 全過
- [ ] p = 0 / 0.25 / 0.5 / 0.75 / 1 截圖驗證
- [ ] reduced-motion 與 < 768 不載入 three.js