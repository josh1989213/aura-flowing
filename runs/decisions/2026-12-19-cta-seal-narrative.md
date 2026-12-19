# Decision：CTA 墨團聚合成朱印

## 背景

首頁第 06 區原本是白底反轉區塊（`bg-ink-100`）。墨的 canvas 是全視窗 fixed
背景層，白底會把它完全遮住，CTA 變成墨在頁面上的視覺終點。
P4 的 InkScene 已有持續飄移的墨，但沒有「聚合到某個 DOM 錨點」的能力。
任務級距 L3 Heavy（動效模組 + Hero shader + 版面改動），
計畫見 `cta-seal-narrative`（`.cursor/plans/`）。

## 選項與決定

### 1. CTA 背景

- 選項 A：維持白底，墨在 CTA 前淡出。
- 選項 B：去掉背景，透出 `--sumi-900`，墨延續到 CTA。
- **決定**：選項 B。墨能在 CTA 收束成章，白底則讓敘事中斷；
  文字改用暗底配色（`ink-100` / `ink-300` / `indigo-300`），對比全部達 AA 以上。

### 2. 墨聚合的實作

- 選項 A：在 DOM 上另做一個 GSAP 動畫，與 shader 各自為政。
- 選項 B：shader 加 `uConverge` / `uSealCenter` / `uSealSize` / `uSeal`，
  所有拖尾取樣點用 `mix(c, uSealCenter, conv)` 收向章的位置，距離場由圓形
  （`length`）過渡到方形（Chebyshev），顏色由墨藍轉朱。
- **決定**：選項 B。墨的「本體」在 shader 裡，只有同一個場才能做出
  「尾巴收攏、形狀變方、顏色轉朱」的連續過渡；DOM 章只負責最後的實體與點擊。

### 3. 章的角色

- 選項 A：章只是裝飾，WhatsApp 仍由按鈕負責。
- 選項 B：章是唯一入口，移除按鈕。
- **決定**：章可點擊，**同時保留** WhatsApp 按鈕（使用者選擇）。
  章是敘事與品牌印記，按鈕是可預期的 CTA；兩者都指向同一個 wa.me 連結。

### 4. 手機（768px 以下）

three.js 不載入，只有靜態 SVG 墨。章以單一實例放在標題右側
（grid `1fr auto`），用 CSS/WAAPI 蓋印進場（scale 1.6 → 1、rotate -14deg → -3deg）。
桌機同一顆章移到右欄第 9 欄起，作為墨聚合的錨點；不做兩個章。

### 5. 動畫預算

CTA 視窗內：段落 `data-motion="permeate"` 進場 + 章蓋印 = 2 個，符合
「每視窗最多 2 個動畫元素」。墨 canvas 是全幅背景層，與 Hero 相同，
視為持續的環境層而非第三個動畫元素。

### 6. 章與墨的重疊（後續調整）

章移到 WhatsApp 按鈕上方（所有寬度一致），墨聚在章的周圍：

- 距離場維持圓形（移除 Chebyshev 方形），聚合時用 fbm 讓邊緣不平整；
- 六段取樣各保留偏移與半徑差異，不會疊成單一實心圓；
- 聚合 alpha 上限由 0.9 降到 0.38，墨是淡的；
- 墨半徑為章的 1.7 倍（`SEAL_SPILL`），朱色從章的四邊溢出。

章是實色 DOM 元素、在 canvas 之上，所以視覺上就是「章蓋下去，朱色擠出來」。

### 7. 蓋章序列（聚合、停留、蓋下）

- 聚合進度改由章中心的 rect 驅動（畫面底部 1.0 vh → 0.6 vh），到頂後固定在 1：
  墨停在章上，不再隨 CTA 區塊飄走，也不會「變淡後消失」。
- `fray`、`soft` 改為與半徑同尺度（原本大於收斂後的半徑，把墨的中心吃掉），
  alpha 上限 0.38 → 0.5。
- `InkScene` 在 `uConverge ≥ 0.95` 時發一次 `ink:seal-converged`；
  `SealStamp` 收到才播放蓋章動畫（scale 1.6 → 1、rotate -14 → -3、帶回彈）。
  手機等沒有 shader 的情況，章進入畫面 1200ms 後 fallback 直接蓋下。

### 8. 朱墨對位到朱印

- 根因不是視窗寬高：章的位置換算成 `p` 座標，但墨的距離場在 `q = p + warp` 上計算，
  而 `fbm` 值域 `[0, 1)` 恆為正，墨因此永遠偏在章的左下方，且偏移隨時間漂移。
- shader 改為把章的位置也推過同一個 warp（`sealQ`），拖尾收向 `sealQ + jitter`。
- canvas host 加 `data-ink-layer`；`SealStamp` 只在沒有該層時用 1200ms fallback，
  有 shader 時等 `ink:seal-converged`（5s 保險），章不再搶先蓋下。

## 影響

- 朱色白名單由 3 處變 4 處（MASTER 3.4、5.4(b) 已同步）。
- `Seal` 仍是不可互動的印記；新增 `SealStamp` 包成可點擊連結。
- `home.md` 第 06 區規格改寫；`InkScene` 多了 CTA 收斂，捲回上方會恢復飄移。
- 新增 `lib/motion/converge.ts`（純函式，可單元測試）與 `home.sealLink` 字串。
