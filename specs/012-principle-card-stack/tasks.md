# 任務：服務理念改為堆疊卡牌

對應計畫：[`plan.md`](plan.md)。每項可獨立驗收，依序完成。

## 1. 決策與規格

- [x] 寫 `runs/decisions/2026-12-22-principle-card-stack.md`（三段式，含例外範圍與理由）
- [x] 建立 `specs/012-principle-card-stack/plan.md` 與本檔

## 2. 卡牌元件

- [x] 新增 `apps/web/components/home/PrincipleCardStack.tsx`
  - [x] 型別 `Card = { index: string; word: string; quality: string; detail: string }`
  - [x] 桌機分支：`ScrollTrigger` 以 01 段落為 trigger，`pin: true`、`scrub: MOTION.scrub`、
        `anticipatePin: 1`、`end: '+=' + 2 * innerHeight`
  - [x] 五段時間軸：每張卡 `rotateY/rotateX` 60–75 度、`scale` 到 0.85，
        最後落到堆疊底層
  - [x] 堆疊：同一 grid 格、`order` 控制層級、`translateY(8px * depth)`、`scale(1 - 0.01 * depth)`
  - [x] 以離開方向的邊為鉸鏈（右翻 → 左邊為 `transformOrigin`，右邊先縮）
  - [x] 手機分支：橫向 snap 容器 + `IntersectionObserver` 過場
  - [x] reduced-motion：不建立 tween；清單以 `motion-reduce:` 顯示
  - [x] 清理：`mm.revert()`、時間軸 `kill()`

## 2b. 可讀性修正（2026-12-22 第二次）

- [x] 文字分層：整張卡的 `opacity` 改為「邊框常駐、內容依 depth 切換」
- [x] 翻卡時間軸加上文字的 0.2s 交叉淡入
- [x] 桌機卡片改為緊湊編輯式：卡高由內容決定、垂直置中、
      `quality` 小標 + `detail` 正文
- [x] 加入 1px 縱線串起漢字與文字（`md` 以上）
- [x] 手機滑動卡套用同樣的內容層級（不放縱線）

## 3. 接線

- [x] `DesignPrinciple.tsx` 保持 server component，取 `getTranslations('home')`，
      組出五張卡資料並渲染標題＋lead＋`PrincipleCardStack`
- [x] `page.tsx` 01 段落移除 `data-motion="permeate"` 與 `<h2>`（改由 DesignPrinciple 輸出）
- [x] 刪除 `PrincipleFocus.tsx`

## 4. 文件同步

- [x] `design-system/pages/home.md`：服務理念段改為卡牌描述與動效注意
- [x] `design-system/MASTER.md` 6.2：更新服務理念一列；6.3 標註釘住例外
- [x] `design-system/DECISIONS.md`：新增 `UX-027`

## 5. 驗證

- [x] `pnpm typecheck` exit 0
- [x] `pnpm lint` exit 0
- [x] `pnpm test` 全綠（128 tests / 22 files）
- [x] `pnpm check` 六個 gate 全過
- [x] 375：沒有 pin，滑動容器 `snap-x`、五張卡存在
- [x] 1440：釘住 + 翻卡、倒捲可逆（CDP 實測 transform 序列）
- [x] reduced-motion：無 pin、無 tween、五張全部可見
- [x] 375 / 1440 第二次修正後的可讀性與墨可見度實測（只一張文字可讀）
- [x] 視覺回歸紀錄寫入 `runs/DEV/12-2026/22-dev.md`
- [ ] `pnpm --filter web build` 與 `build:worker` exit 0
- [x] 部署到 Cloudflare Workers 並驗證正式站

## 6. Snap + hold + 最後一張停留（第三次修正）

- [x] 最後一張不翻走：迴圈改 `slice(0, -1)`，尾段加停留與 idle
- [x] 每張卡翻轉改 0.5，文字淡出淡入延後到 hold 尾端
- [x] ScrollTrigger 加 `snap` 吸附
- [x] 同步 `MASTER.md` 6.2、`home.md`、decision log
- [x] typecheck／lint／test／check 與 CDP 實測（快捲、snap、尾端停留）
- [ ] 提交、推送並部署

## 7. 手機翻卡光掃（第四次修正）

- [x] `globals.css` 新增 `.card-flip-sweep`（105deg、峰值 20%、靜態 xPercent -100）
- [x] 滑動卡加 `[data-swipe-sweep]`，`IntersectionObserver` 進入時重播、離開時重設
- [x] 朱色白名單：`MASTER.md` 3.4 第 2 項、token gate pattern、`runs/decisions/2026-12-22-mobile-card-sweep.md`
- [x] typecheck／lint／test／check 與 375／1440 CDP 實測、負向探針
- [x] 部署並驗證正式站（HEAD 乾淨建置部署，光掃上線且首頁 200）
