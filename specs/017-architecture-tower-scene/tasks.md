# 任務：建築事務所大樓背景場景

**狀態**：待施工
**任務級距**：L3 Heavy
**建立日期**：2026-12-25
**對應規格**：[plan.md](./plan.md)

## 文件與決策

- [x] **T-001** `runs/decisions/2026-12-25-architecture-tower-background.md` 三段式決策已寫
- [x] **T-002** `specs/017-architecture-tower-scene/plan.md` 已寫
- [ ] **T-003** `specs/017-architecture-tower-scene/tasks.md` 施工清單

## 相依

- [ ] **T-010** demo `package.json` 加 `three`、`@types/three`、`vitest`
- [ ] **T-011** `pnpm install`（在 demo 目錄）
- [ ] **T-012** `pnpm typecheck` 通過（新增依賴後）

## 純函式（先 RED 再 GREEN）

- [ ] **T-020** `src/scene/sun.ts` — `sunAt(p)`、`skyAt(p)`、`cameraAt(p)`
- [ ] **T-021** `src/scene/sun.test.ts` — 邊界、clamp、對稱、單調
- [ ] **T-022** `pnpm test` 全綠（sun）

## 幾何

- [ ] **T-030** `src/scene/tower.ts` — `buildTower(THREE, params)`、`TOWER_PARAMS`、`towerBounds(params)`
- [ ] **T-031** `src/scene/tower.test.ts` — instance 數量、包圍盒
- [ ] **T-032** `pnpm test` 全綠（sun + tower）

## 渲染

- [ ] **T-040** `src/scene/TowerScene.tsx` — renderer、相機、燈光、shadow 條件重烘、scroll 阻尼、sway、dispose
- [ ] **T-041** `pnpm typecheck` 通過

## 降級

- [ ] **T-050** `src/scene/TowerStatic.tsx` — CSS 天空 + SVG 剪影
- [ ] **T-051** `src/scene/TowerBackdrop.tsx` — matchMedia 分流（reduced-motion / <768 → Static）
- [ ] **T-052** `pnpm typecheck` 通過

## 版面共存

- [ ] **T-060** `tokens.css` 加天空／scrim token
- [ ] **T-061** `App.tsx` 掛 TowerBackdrop，移不透明底色，加 scrim，卡片半透明底
- [ ] **T-062** `pnpm typecheck` 通過

## 文件同步

- [ ] **T-070** 更新 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md` 補背景大樓段
- [ ] **T-071** 勾 tasks.md
- [ ] **T-072** 寫 `runs/DEV/12-2026/25-dev.md`

## 驗證

- [ ] **T-080** `pnpm typecheck` exit 0
- [ ] **T-081** `pnpm test` 全綠
- [ ] **T-082** `pnpm build` exit 0，主 chunk 不含 three
- [ ] **T-083** `node scripts/check-demo-isolation.mjs` exit 0
- [ ] **T-084** `node scripts/check-all.mjs` 全過
- [ ] **T-085** p = 0 / 0.25 / 0.5 / 0.75 / 1 截圖驗證
- [ ] **T-086** reduced-motion 與 < 768 不載入 three.js