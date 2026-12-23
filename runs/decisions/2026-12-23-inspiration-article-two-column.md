# Decision：靈感庫文章頁由方案 A 改為方案 B（兩欄 + 舞台高度上限）

## 背景

`/inspiration/[slug]` 第一版採方案 A（單欄閱讀欄 + 全寬暗色成果舞台）。
實際看到畫面後回報兩個問題：

1. 桌機原本的提案其實有兩欄版本（方案 B：左閱讀、右 sticky 舞台），當時未被選。
2. 跑版：舞台過大且右緣被裁切。

根因是 `DemoStage` 用 `left-1/2 w-screen -translate-x-1/2` 破出容器。
`100vw` 含垂直捲軸寬度，比可視區寬，因此產生水平溢出並裁掉右緣。
另外各 demo 是 `aspect-[16/10] w-full`，全寬時桌機高達約 900px，
單欄閱讀時舞台會把正文推得很遠。

## 選項與決定

- 選項 A（維持）：單欄、舞台全寬、只修溢出。
- 選項 B：兩欄，左正文、右 sticky 舞台。
- **決定：方案 B**，舞台高度上限固定 420px。

理由：

- sticky 舞台讓讀者在讀步驟說明時，成果一直看得到，符合「邊讀邊玩」的內容性質。
- 420px 與 iframe 模式既有高度一致，讓 inline / iframe 兩種模式視覺相同，
  也保證 sticky 欄不超過視窗高度（420px + 工具列 + caption 仍在安全範圍）。
- 手機（`<lg`）維持單欄，但把舞台移到正文之前：小螢幕空間有限，
  先看到成果再讀長文比讀完才看到更有用。

### 連帶的結構調整

- 舞台從正文中取出，由 `stagesFromContent()` 收集、在 `aside` 只掛載一次；
  `RichText` 以 `renderStages={false}` 略過 `demoStage`（`codeSample` 仍在正文）。
  這避免同一 demo 被掛載兩次，也避免重複消耗動畫預算。
- 移除 `w-screen` 破版，改用容器內寬度。
- `card-stack` demo 在 sticky 欄內不可再 `pin`（ScrollTrigger pin 與 sticky 衝突、
  也會撐破 420px），改以 `pinned={false}` 走 `scrub`，並在 compact 時把
  `min-h-[70vh]` 換成 `h-full`。

## 影響

- `apps/web/app/(frontend)/[locale]/(site)/inspiration/[slug]/page.tsx` 版面
- `apps/web/components/inspiration/DemoStage.tsx`、`demo-types.ts`、`demos/CardStack3D.tsx`
- `apps/web/components/blog/RichText.tsx`、`apps/web/lib/inspiration.ts`
- `design-system/pages/inspiration.md`（文章頁改記兩欄與 420px 上限）
- `specs/014-inspiration-library/tasks.md`
