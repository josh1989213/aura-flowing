# Decision：建築事務所 demo 背景大樓場景（Architecture Tower Backdrop）

## 背景

architecture-studio demo 目前背景是純混凝土灰，缺乏視覺焦點。
使用者要求在背景加入一座「用幾何與粗曠線條蓋成的 3D 高樓」，
模擬光源與陰影，隨滾動光影位置改變（日出→日落），代表結構美學。

## 選項與決定

### 色調方案（使用者選）

背景已是混凝土，大樓不能再用混凝土，否則看不到。

- **方案 A（決定）：深色鋼材 + 酸性黑** — `#0F1218` 底、`#2A3340` 鋼材、`#FF6B35` 橙光
- 方案 B：暖米白石灰 + 銹鋼
- 方案 C：純黑鋼 + 暖琥珀玻璃

### 技術方案

- **方案 A（決定）：three.js 實體幾何 + 真 shadow map**（DirectionalLight + 正交陰影相機）
- 方案 B：解析式打光，無 shadow map
- 方案 C：純 shader raymarching（SDF）

### 幾何來源

- **全程式化**（決定）：`buildTower(THREE, params)` 以 `InstancedMesh` 產生樓板／格柵／核心，無外部模型檔
- 替代：Blender 建模匯出 glTF

### 造型

- **塔狀量體**（決定）：層層挑出的樓板 + 垂直格柵 + 退縮核心

### 構圖與相機

- 右側天際線，佔畫面右側約 35–45%，從頁底升起
- 太陽橫越畫面（左低空 → 正上方 → 右低空）
- 鏡頭緩慢橫移 + 太陽動（多一點 3D 視差）

### 效能取捨

- 陰影重算只在太陽角度變化 > 0.5° 或 resize 時
- 手機與 reduced-motion 顯示靜態構圖

> **2026-12-26 更新**：手機改用 3D 場景的決定見
> [`2026-12-26-mobile-tower-3d.md`](2026-12-26-mobile-tower-3d.md)；
> 本檔「手機與 reduced-motion 顯示靜態構圖」由該決定取代，
> 目前僅 `prefers-reduced-motion: reduce` 走靜態降級。

## 影響

- 新增 `apps/demos/architecture-studio/src/scene/` 目錄（sun.ts、tower.ts、TowerScene.tsx、TowerStatic.tsx、TowerBackdrop.tsx）
- 新增 `specs/017-architecture-tower-scene/`
- `tokens.css` 新增天空／scrim token
- `App.tsx` 移除不透明底色，文字區塊加 scrim
- demo package.json 加 `three`、`@types/three`、`vitest`