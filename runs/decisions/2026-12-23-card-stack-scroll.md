# Decision：靈感庫 3D 卡片堆疊 demo 的落地方式

## 背景

使用者提供了一份來自 Gemini 的提示詞，要求做「3D 滾動卡片堆疊」示範：
原生 HTML + CSS + ES modules，GSAP ScrollTrigger 釘住 800%，Lenis 平滑滾動，
五張卡依序翻出。需求確認只放在靈感庫（`/inspiration/[slug]`）展示效果，
卡片內容為數字 + 朱印。

本專案的靈感庫成果舞台（`DemoStage`）支援兩種 demo 形式：
inline React 元件（`registry.ts`）與 sandbox iframe HTML 頁
（`public/inspiration-demos/`）。

## 選項與決定

| 選項 | 評估 |
|---|---|
| iframe HTML 頁 | 需把設計 token 複製成裸 hex（`ink-particles/index.html` 已如此），拿不到 `runKey` 重播與 reduced-motion 通知，也無法共用朱印元件 |
| inline React demo | 直接吃 Tailwind token、`useReducedMotion()`、`MOTION` 參數、`DemoStage` 的重播與降級 |

**決定**：做成 inline React demo，key 為 `card-stack`。

同時做三個調整：

1. **釘住距離 800% → 300%**。成果舞台嵌在文章閱讀欄，8 個視窗高等於挾持閱讀；
   300% 足夠走完 5 張卡的 4 段切換，仍可倒捲。
2. **不加 Lenis**。`scrub` 本身即阻尼追隨，再疊 Lenis 的 lerp 會變成雙重平滑，
   手感反而黏；也避免為單一 demo 新增全站依賴。
3. **朱印需先擴白名單**。`MASTER.md` 3.4 原本只有六處，編號朱印是第七種用途，
   因此先立 `UX-029` 再實作，並在 `check-visual-tokens.mjs` 加入對應 pattern。

## 影響

- `apps/web/lib/motion/card-stack.ts`（純函式，可單元測試）
- `apps/web/components/inspiration/demos/CardStack3D.tsx`
- `DEMO_KEYS` / `registry.ts` / `Inspirations.inlineKey` 三方同步
- `MASTER.md` 3.4、`DECISIONS.md` UX-029、`design-system/pages/inspiration.md`
- 若日後確定要 Lenis，另開決策並在 demo 自己的容器內實作，不動全站滾動
