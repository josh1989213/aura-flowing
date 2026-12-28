# Decision：建築事務所 demo 分段日照進度、有限角度旋轉與影子運動學

## 背景

12/27「精選作品」改版把 `WorksSection` 從 3 張 200px 佔位卡換成 6 張 4:3 圖片＋概念抽屜，
手機 ≤640px 為 `1×6` 單欄，總頁長大幅增加。`TowerScene.tsx` 的
`p = window.scrollY / (scrollHeight - window.innerHeight)` 直接把 entire 捲動
映射到 0..1，造成後段集中在 `p ≈ 0.9–1.0` 的飽和尾巴（`elevation ≤ 25.6°`、
`warmth ≥ 0.82`、`dusk ≥ 0.92`），加上 `p=1` 的橘天與低仰角橘光把深色鋼材大樓
吞沒，手機又將鏡頭視差打 0.4 折且從未設定 `tower.rotation`，因而出現
「最後段落只剩橘光、大樓消失」與「手機到某段就不會再旋轉／光影不變」。

使用者補充要求：大樓旋轉與影子位移是**兩個會動的不同物件**，必須一起思考
時間、大樓角度與影子該如何移動的數學關係。

## 選項與決定

### 進度映射

- 選項 A：維持全頁 linear `p`，只調日落端點 color → 治標，後段仍擠在飽和尾巴。
- 選項 B（**決定**）：**可見段落等權重分段映射**。以主要區塊（Hero／Works／
  Process／Credentials／Contact）在視窗中的通過次序把捲動分成 5 個等權重區間
  （各 0.2），段內以該段自己可捲距離歸一化。手機 Works 再長也不會把後三段
  擠進 `p → 1`；`DaylightSpine` 共用同一 `sectionProgress` 純函式，避免漂移。
- 選項 C：固定秒數時間軸 → 捨棄，違反「捲動驅動、不 scroll-jacking」。

### 大樓旋轉

- 使用者已選「兩者都要」：**鏡頭隨捲動繞行 + 大樓本體有限角度單向旋轉**。
- 決定：`θ_T(p) = 12° · p`（有限、單向，由阻尼後的 `p` 驅動）；
  `cameraAt(p)` 由 `-1.5 → +1.5` 的水平視差擴充為有限繞行，手機取消 `0.4×`
  折減改 `0.8×`。不違反 `design-system/MASTER.md` 禁止裝飾性無限循環旋轉的紅線。

### 太陽、天空與大樓可見性下限

- 決定 `sunAt(p)` 改為：方位 `a(p) = -75° + 150°·p`、仰角
  `e(p) = 18° + 42°·sin(πp)`、距離 `r(p) = 30 + 10·p`；
  `warmth` 上限收斂至 `≤ 0.65`、`intensity ≥ 0.70`，`skyAt(1).dusk < 1`
  保留 noon 混合，避免整屏純橘；補低強度環境補光讓深色大樓暗面仍有輪廓。
- `sway` 不再加進太陽方位，改只微調光色／強度，避免影子來回擺動破壞數學關係。

### 大樓旋轉 × 影子位移的運動學（核心）

兩個物理量由同一個 `p` 決定，但互不冒充：

- 影子**方向與地面位移**由太陽向量 `S(p) = r(p)(cos e sin a, sin e, cos e cos a)` 決定，
  與大樓自轉角無關；塔頂 `V = (B_x, H, B_z)`（`H = 9.86 = 28×0.35 + 0.06`，
  `B` 為底座，桌機 `B_x=2.5`／手機 `B_x=0`）投影至地面 `y=0`：
  `G(p) = B - (H / S_y(p)) · (S_x(p), S_z(p))`
  影子方位 `a_shadow(p) = a(p) + 180°`，水平長度 `H / tan e(p)`。
- 大樓自轉 `θ_T(p)` 只改變表面受光朝向與影子**形狀**朝向（three.js shadow map
  投射旋轉後的 `InstancedMesh`，不需另算形狀）。
- 耦合：\(a_{shadow}(p) - \theta_T(p) = 105^\circ \to 243^\circ\) 單調不反轉，
  旋轉中的樓板邊緣與地面影子每一幀一致。
- 重烘條件擴充為「太陽角度或 `θ_T` 任一變化 > 0.5° 時
  `sun.shadow.needsUpdate = true`」，正交 shadow camera 覆蓋
  `G−B` 的掃動範圍（`x ∈ [-29.3, +29.3]`、`z ∈ [5.7, 7.9]`）與塔高 `H`。
- 數值驗證：`p = 0 / 0.25 / 0.5 / 0.75 / 1` →
  `e = 18° / 48° / 60° / 48° / 18°`、`a = -75° / -37.5° / 0° / 37.5° / 75°`、
  `G_x − B_x = -29.3 / -5.5 / 0 / 5.5 / 29.3`、`G_z = 7.9 / 7.1 / 5.7 / 7.1 / 7.9`，
  `S_y ≥ 9.3 > 0` 無除零。

## 影響

- `apps/demos/architecture-studio/src/scene/sun.ts`：新增 `sectionProgress`、
  `towerYaw`、`sunVector`、`shadowGroundPoint`；調整 `sunAt`／`skyAt`；
  `exposureAzimuth` 改用新 `sunAt` 方位端點。
- `apps/demos/architecture-studio/src/scene/TowerScene.tsx`：分段 `p`、
  `tower.rotation.y = towerYaw(p)`、補光、shadow camera 與重烘條件、手機鏡頭繞行。
- `apps/demos/architecture-studio/src/components/DaylightSpine.tsx` 與 `App.tsx`：
  共用 `sectionProgress` 與段落錨點。
- `apps/demos/architecture-studio/src/styles/tokens.css`：日落地平線飽和度微調。
- 同步 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`。
