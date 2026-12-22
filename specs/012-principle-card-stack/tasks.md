# 任務：服務理念改為堆疊卡牌

對應計畫：[`plan.md`](plan.md)。每項可獨立驗收，依序完成。

## 1. 決策與規格

- [x] 寫 `runs/decisions/2026-12-22-principle-card-stack.md`（三段式，含例外範圍與理由）
- [x] 建立 `specs/012-principle-card-stack/plan.md` 與本檔

## 2. 卡牌元件

- [ ] 新增 `apps/web/components/home/PrincipleCardStack.tsx`
  - [ ] 型別 `Card = { index: string; word: string; quality: string; detail: string }`
  - [ ] 桌機分支：`ScrollTrigger` 以 01 段落為 trigger，`pin: true`、`scrub: MOTION.scrub`、
        `anticipatePin: 1`、`end: '+=' + 2 * innerHeight`
  - [ ] 五段時間軸：每張卡 `rotateY/rotateX` 60–75 度、`scale` 到 0.85、
        `opacity` 淡出，最後落到堆疊底層
  - [ ] 堆疊：同一 grid 格、`order` 控制層級、`translateY(8px * depth)`、`scale(1 - 0.01 * depth)`
  - [ ] 以翻開方向的邊為鉸鏈（右翻 → 以左邊為 `transformOrigin`，讓右邊先縮）
  - [ ] 手機分支：橫向 snap 容器 + `IntersectionObserver` 過場
  - [ ] reduced-motion：不建立 tween；清單以 `motion-reduce:` 顯示
  - [ ] 清理：`mm.revert()`、時間軸 `kill()`

## 3. 接線

- [ ] `DesignPrinciple.tsx` 保持 server component，取 `getTranslations('home')`，
      組出五張卡資料並渲染標題＋lead＋`PrincipleCardStack`
- [ ] `page.tsx` 01 段落移除 `data-motion="permeate"` 與 `<h2>`（改由 DesignPrinciple 輸出）
- [ ] 刪除 `PrincipleFocus.tsx`

## 4. 文件同步

- [ ] `design-system/pages/home.md`：服務理念段改為卡牌描述與動效注意
- [ ] `design-system/MASTER.md` 6.2：更新服務理念一列；6.3 標註釘住例外
- [ ] `design-system/DECISIONS.md`：新增 `UX-027`

## 5. 驗證

- [ ] `pnpm typecheck` exit 0
- [ ] `pnpm lint` exit 0
- [ ] `pnpm test` 全綠
- [ ] `pnpm check` 六個 gate 全過
- [ ] 375 / 768：橫向滑動、不釘住
- [ ] 1024 / 1440：釘住 + 翻卡、倒捲可逆
- [ ] reduced-motion：無 tween、五張全部可見
- [ ] 視覺回歸紀錄寫入 `runs/DEV/12-2026/22-dev.md`
- [ ] `pnpm --filter web build` 與 `build:worker` exit 0
- [ ] 部署到 Cloudflare Workers 並驗證正式站
