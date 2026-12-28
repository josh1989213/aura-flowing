# 修正計畫（詳細分析版）：建築事務所 Demo 背景大樓／天空／光影／動畫時間／影子耦合

[Task Level: L3 Heavy]（動效／three.js 自動升 L3）

## 一、先回答使用者的問題：為什麼會這樣？

**不是「時間沒跟著段落長度走」——正好相反：時間完全跟著總頁長走，這才是問題。**

目前 `apps/demos/architecture-studio/src/scene/TowerScene.tsx:88-93` 沒有固定時長、也沒有段落索引：

```ts
const onScroll = () => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  targetP = Math.min(Math.max(window.scrollY / Math.max(maxScroll, 1), 0), 1)
}
```

`p` 是**全頁歸一化捲動進度**，每幀以 `p += (targetP - p) * 0.08`（`TowerScene.tsx:111`）阻尼，直接餵給 `sunAt(p)`／`skyAt(p)`／`cameraAt(p)`（`TowerScene.tsx:114-119`）。`DaylightSpine.tsx:44-48` 讀同一個 `p`。

### 問題 1：最後段落「只剩橘光、大樓不見」

`p → 1` 時，`apps/demos/architecture-studio/src/scene/sun.ts:51-77` 給出：

| `p` | 太陽仰角 | 方位 | 強度 | warmth | 天空 dawn/noon/dusk |
|---|---|---|---|---|---|
| 0.5 | 65° | 0° | 1.00 | 0.15 | 0.02 / 0.96 / 0.02 |
| 0.9 | 25.6° | +48° | 0.69 | 0.82 | 0.00 / 0.08 / 0.92 |
| 1.0 | 8° | +60° | 0.55 | 0.85 | 0.00 / 0.02 / 0.98 |

三件事同時在頁尾疊加，造成「橘光把大樓吞掉」：

1. **天空：`--sky-dusk-horizon: #e55a2b`、`--sky-dawn-horizon: #ff6b35`**（`src/styles/tokens.css:32-37`），`p=1` 時 `dusk ≈ 0.98`，整片背景是橘色（`.tower-backdrop::after` 以 opacity 覆蓋）。
2. **光色：太陽在 `p=1` 時 `warmth=0.85`、`intensity=0.55`**，`sun.color.setRGB(1, 1 - warmth*0.55, 1 - warmth*0.85)`（`TowerScene.tsx:130`）→ `rgb(1, 0.53, 0.28)` 橘光；加上 `hemi` 只有 0.35，深色鋼材大樓（`#2A3340`／`#1A1F28`／`#3A4555`，`src/scene/tower.ts:52,74,91`）在低仰角斜照下受光面極小、暗面更暗。
3. **幾何／相機：`p=1` 時太陽座標約 `(10.29, 1.67, 5.94)`（`r=12`），相機在 `(0, 4.9, 8)`、lookAt `(0.95, 3.92, 0)`**，大樓在 `x=2.5`。低仰角光從右前方掃過，大樓正面落入自陰影、與橘天近乎同明度 → 剪影消失、只剩橘色天空與光感。

另需注意：各 `<section>` 的背景 `rgba(44,44,44,0.55)`（`App.tsx:96,144`、`WorksSection.tsx:80`、`CredentialsSection.tsx:129`）只覆蓋各自區塊；捲到頁尾時固定 `.tower-backdrop` 的橘色完全露出。

### 問題 2：行動版「到某段落就不會再旋轉、光影不再變化」

兩個各自成立的原因，必須分開處理：

**A. 段落變長後，後段 `p` 被壓縮在最尾端（桌面也一樣，只是手機更明顯）**

12/27 的「精選作品」改版把原本 3 張 200px 佔位卡（`App.tsx` 舊版）換成 6 張 4:3 圖片＋概念抽屜的 `WorksSection.tsx`；手機 ≤640px 是 `1×6` 單欄（`uiux-spec.md:140`），手機總頁長暴增，但 `p` 仍除以**新的** `maxScroll`。結果：一旦捲過 Works 進入 Process／Credentials／Contact，`p` 已長期貼近 `0.9–1.0`。由上面表格可見 `p≥0.9` 時 `elevation ≤ 25.6°`、`warmth ≥ 0.82`、`dusk ≥ 0.92`，曲線全部進入飽和尾巴——肉眼看起來「光影不再變化、大樓不再轉」。

**B. 目前程式碼裡其實沒有「大樓旋轉」**

`tower.rotation` 從未被設定；`TowerScene.tsx:112-119` 只改變 `camera.position.x`、`camera.lookAt`、`sun.position`、`sun.color/intensity`。最容易被誤認成「旋轉」的是 `cameraAt(p)` 的水平視差（`sun.ts:77-79`，`-1.5 → +1.5`）加上 `TowerScene.tsx:117` 的 `cam.x * (mobile ? 0.12 : 0.3)` lookAt 偏移；手機版還把相機視差再乘 `0.4`（`TowerScene.tsx:117`），**幅度只剩桌機的 40%**。因此手機上到了後段：視差幅度小、太陽已到低仰角橘光飽和區、天空已成全橘，三者疊加就像「卡住不轉了」。

（另有設計紅線：`design-system/MASTER.md:44,56,387` 禁止裝飾性無限循環旋轉；因此「旋轉」實作爲**隨捲動單向、有限角度**的鏡頭繞行與大樓本體微轉，而非 rAF 無限自轉。）

### 根因總結

| 現象 | 根因 | 是否「時間沒跟段落長度」 |
|---|---|---|
| 尾段只剩橘光、大樓消失 | `p=1` 橘色天空＋低仰角橘光＋深色大樓暗面同明度，無底部下限／補光 | 否，是日落端點沒有大樓可見性約束 |
| 手機後段不再動 | `p` 綁死全頁總長，6 圖單欄拉長頁長使後段擠在 `0.9–1` 飽和區；手機視差又打 0.4 折 | **相反**：時間剛好等於段落長度，但被稀釋到尾端飽和 |

---

## 二、大樓旋轉 × 影子位移的數學耦合（補充需求）

**關鍵區分**：大樓自轉（`tower.rotation.y`）與影子在地面上的位移是**兩個不同的物理量**，但它們**共用同一個時間參數 `p`**，不能各自獨立取值，也不能先各自算好再硬湊。

### 2.1 三個獨立運動量

1. **大樓角度** `θ_T(p) = 12° · p`：有限、單向、只由阻尼後的 `p` 驅動，不隨時間無限循環。
2. **太陽位置向量** `S(p)`：以球座標定義
   - 方位角 `a(p) = -75° + 150°·p`
   - 仰角 `e(p) = 18° + 42°·sin(πp)`
   - 距離 `r(p) = 30 + 10·p`
   - `S(p) = r(p) · (cos e(p)·sin a(p), sin e(p), cos e(p)·cos a(p))`
3. **影子位移**：由 `S(p)` 決定，而非由 `θ_T(p)` 決定。

### 2.2 影子的投影公式

光線方向 `D(p) = -S(p)`。地面上 `y=0` 的一點 `G` 若是空間點 `V = (V_x, V_y, V_z)` 的投影，則

\[
G = V - \frac{V_y}{S_y(p)} S(p)
\]

對塔頂 `V = (B_x, H, B_z)`（`H = 9.86 = 28×0.35 + 0.06`，`B` 為大樓底座：桌機 `B_x=2.5`、手機 `B_x=0`）：

\[
G(p) = B - \frac{H}{S_y(p)} (S_x(p), S_z(p))
\]

因此

- 影子方位 `a_shadow(p) = a(p) + 180°`（與 `θ_T` 無關）
- 影子水平長度 `‖G(p) - B‖ = H / tan e(p)`：日出／日落最長（約 `30.3`）、正午最短（約 `5.7`）
- 大樓自轉只改變**大樓表面相對於光線的朝向**與**影子形狀的朝向**（three.js shadow map 會自動投射旋轉後的 `InstancedMesh`，不需另算形狀），**不會**讓地面影子的方位跟著轉

### 2.3 為什麼必須耦合，以及怎麼耦合

兩者共用同一個 `p` 後：

- `a_shadow(p)` 均勻掃過 `150°`（`105° → 255°`）
- `θ_T(p)` 同步轉過 `12°`（`0° → 12°`）
- 大樓表面感受到的**相對光／影方位** `a_shadow(p) - θ_T(p) = 105° → 243°`，**單調掃過、不反轉**

這保證了旋轉中的樓板邊緣與地面影子在每一幀都一致，不會出現「大樓轉了但影子沒跟著改」或「影子重置」的穿幫。

數值驗證（`G` 以底座 `B` 為原點）：

| `p` | `e` | `a` | `G_x − B_x` | `G_z` | `θ_T` | `a_shadow − θ_T` |
|---|---|---|---|---|---|---|
| 0 | 18° | -75° | -29.3 | 7.9 | 0° | 105° |
| 0.25 | 48° | -37.5° | -5.5 | 7.1 | 3° | 139.5° |
| 0.5 | 60° | 0° | 0 | 5.7 | 6° | 174° |
| 0.75 | 48° | +37.5° | +5.5 | 7.1 | 9° | 208.5° |
| 1 | 18° | +75° | +29.3 | 7.9 | 12° | 243° |

`S_y ≥ 9.3 > 0`，全程無除零／無奇點；`G_x` 嚴格單調由左至右，`‖G−B‖` 先縮後長，影子掃動連續。

### 2.4 兩個容易忽略的接線

1. **`sway` 必須從方位角移除**：目前 `sunAt(p, sway)` 把 `Math.sin(swayTime*0.6)*0.4` 加在 `azimuth` 上（`sun.ts:59`、`TowerScene.tsx:113`），會讓影子來回微幅擺動，破壞上面 «`a_shadow(p)` 只由 `p` 決定» 的數學關係。改成只微調光色／強度。
2. **shadow map 重烘與正交相機範圍**：
   - 重烘條件由「太陽角度變化 > 0.5°」擴充為「太陽角度或 `θ_T` 任一變化 > 0.5° 時 `sun.shadow.needsUpdate = true`」。
   - `sun.shadow.camera` 的正交範圍必須覆蓋 `G(p) − B` 的來回掃動（`x ∈ [-29.3, +29.3]`、`z ∈ [5.7, 7.9]`）以及大樓高度 `H = 9.86`，否則尾段影子會被裁掉或抖動。

---

## 三、已確認設計選擇

使用者選「**兩者都要**」：鏡頭隨捲動繞行 + 大樓本體有限角度單向旋轉（`0 → 12°`），皆為捲動驅動、有限角度、非裝飾性無限循環，符合 `design-system/MASTER.md` 禁止無限旋轉的紅線。

---

## 四、實作步驟（待使用者確認後執行）

1. **決策紀錄**：寫 `runs/decisions/2026-12-28-architecture-daylight-progress.md`（三段式：背景／選項與決定／影響），定案分段映射公式、有限旋轉角度與影子運動學。
2. **TDD（RED → GREEN）**：在 `apps/demos/architecture-studio/src/scene/sun.test.ts` 新增失敗測試，鎖住：
   - 各主要段落錨點的 `p` 增量皆 > 0（以可見段落等權重分配，不再被單欄 Works 拉長擠到尾端）
   - `sunAt(1).elevation`、`sunAt(1).intensity`、`sunAt(1).warmth` 滿足大樓可見性下限
   - `skyAt(1).dusk < 1`（不為全橘）
   - `cameraAt`、`towerYaw(p)` 在手機與桌機全程單調遞增，無停滯區
   - `sunVector(p)`／`shadowGroundPoint(p)`：`S_y > 0` 無除零、`G_x − B_x` 嚴格單調遞增、`‖G−B‖ = H / tan e(p)`、`a_shadow(p) − towerYaw(p)` 單調
3. **最小實作**：
   - `src/scene/sun.ts`：新增分段進度純函式、`towerYaw(p)`、`sunVector(p)`、`shadowGroundPoint(p)`；把 `sunAt` 改為 `e(p)=18°+42°sin(πp)`、`a(p)=-75°+150°p`、`r(p)=30+10p`（`sway` 不再改方位，只微調光色／強度）；提高 `intensity ≥ 0.70`、收斂 `warmth` 上限（約 0.55–0.65），並讓 `skyAt(1)` 保留 Color 混合避免全橘。
   - `src/scene/TowerScene.tsx`：改用分段 `p`、補低強度補光、套用 `tower.rotation.y = towerYaw(p)`、以 `sun.position.copy(S(p))` 單一來源計算影子、強化手機鏡頭繞行（取消 `0.4×` 折減或改 `0.8×`）、擴大 shadow camera 覆蓋 `G(p)`、重烘條件含 `θ_T`，保留 `renderer.dispose()` 與 `cancelAnimationFrame()`。
   - `src/components/DaylightSpine.tsx` 與 `src/App.tsx`：共用同一分段進度來源，提供段落錨點，避免兩處漂移。
   - `src/styles/tokens.css`：必要時調低 `--sky-dusk-horizon` 飽和度（同步 `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`）。
4. **文件同步**：`specs/002-demo-repertoire/architecture-studio/uiux-spec.md`、`runs/decisions/`、`runs/DEV/`。
5. **完工前驗證**（`.cursor/rules/042-verification.mdc`）：
   - demo：`npx vitest run`、`npx tsc --noEmit`、`npm run build`（production build 僅在 dev servers 已停時執行，受 `scripts/build-guard.mjs` 守衛）
   - 根：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`node scripts/check-all.mjs`（10 gates）
   - 視覺回歸：375px 與 1440px 在 `p = 0 / 0.25 / 0.5 / 0.75 / 1` 截圖，確認大樓全程可辨識、光影與旋轉連續、影子從左掃到右且無裁切
6. **交付**：列出 `git status --short` 待送出檔案清單與驗證輸出截錄；**不執行 commit／push／deploy**（`.cursor/rules/052-release-authority.mdc`），由使用者親自送出，push 後 Workers Builds 自動部署。
