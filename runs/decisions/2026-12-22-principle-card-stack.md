# Decision：服務理念改為堆疊卡牌（含釘住捲動例外）

## 背景

首頁 01 區「服務理念」原本是五列靜態清單，前一個動效（`PrincipleFocus` 的漢字
`0.55→1` 提亮）觀看幾乎無感。使用者要求改成「五張卡堆疊、隨捲動一張張翻開、
翻完才看下一段」，並在 brainstorming 中逐項確認參數，最後明確選擇以
**最佳 UX 體感**為最高優先，而不是最大戲劇效果。

這會同時動到版面結構與動效模組，依 AGENTS.md 0.3 自動升 L3。

## 選項與決定

### 捲動控制

- 選項 A：不釘住，卡片進視窗時各自翻開（完全合規）
- **決定：選項 B：釘住段落 + `scrub` 翻卡**，約兩個視窗高，可倒捲

理由：只有釘住才能保證「翻完五張才看下一段」。代價是放寬 `UX-018`。

### 例外範圍（紅線）

`design-system/DECISIONS.md` UX-018、`AGENTS.md` 4.2、`MASTER.md` 6.3 皆寫
「禁止 scroll-jacking，只允許被動視差」。

- **例外僅限**：首頁 01 段落、≥ 1024px
- 手機（< 1024px）不釘住，改為橫向 snap 滑動
- reduced-motion 不釘住
- 記錄為 `UX-027`，並在 `MASTER.md` 6.3 標註

### 為什麼這組參數是較好的 UX

- 3D 幅度 **60–75 度**（不是 110），無 Z 軸位移，只縮到 0.85：降低動暈。
- 短釘住 + `scrub`：快速捲動時動畫自然追上，不耐煩的人可直接通過。
- 可倒捲：使用者保有方向控制。
- 手機不釘住：觸控慣性與 pin 交錯最容易頓挫。
- 透明卡面 + 1px 邊框：不遮住背景 three.js 墨暈。
- reduced-motion 完整退回清單。

### 其他決定

| 項目 | 決定 | 理由 |
|---|---|---|
| 翻卡方向 | 墨 左上、藍 右、流 右下、間 左、滲 右上 | 使用者要求多樣但固定，可重現 |
| 文字 | 隨卡一起翻 | 一體感，少一組 tween |
| 卡片高度 | 固定 `lg:h-[22rem]` | 翻卡時版面不跳動 |
| 堆疊層級 | grid 同格 + `order` | 避免任意 `z-index` 被 token gate 擋下 |

### 01 段落移除 `data-motion="permeate"`

`useMotion` 以 WAAPI `fill: 'both'` 進場，動畫結束後仍留下 `transform`，
使段落成為 `position: fixed` 子元素的 containing block，釘住會失效。
段落動效因此全部交給卡牌元件。

## 影響

- 新增 `apps/web/components/home/PrincipleCardStack.tsx`；刪除 `PrincipleFocus.tsx`。
- `DesignPrinciple.tsx` 改為輸出標題、lead 與卡牌；`page.tsx` 01 段落僅保留 section 外框。
- `design-system/pages/home.md`、`MASTER.md` 6.2/6.3、`DECISIONS.md`（UX-027）同步更新。
- 不改 message 文案、`MOTION` 常數、朱色白名單與色彩 token。
- 驗證：typecheck / lint / test / check gates；四寬度目視；reduced-motion；倒捲；鍵盤。

## 追加（2026-12-22，第二次修正）

實測發現兩個問題，使用者選擇 1A（框與字分層）+ 2A（緊湊編輯式）加 B 的縱線：

1. **字疊在一起**：原本 `stackStyle` 降低整張卡的 `opacity`（1 / 0.88 / … / 0.52），
   透明卡面下五層文字全部可讀、互相重疊。
   改為**邊框常駐、內容分層**：外框永遠 `opacity: 1`（下一張的邊緣可見），
   只有 depth 0 的文字 `opacity: 1`；翻卡時間軸對文字做 0.2s 交叉淡入，
   與 3D 翻轉同步。卡面仍全透明，背後的墨暈在空白處完整可見。
2. **排版空洞、視覺分散**：固定 `22rem` 高、`content-start`、3/4/5 三欄各自起頭。
   改為緊湊編輯式：卡高由內容決定、垂直置中、漢字放大到 56px、
   `quality` 升為 mono 小標、`detail` 為正文（46ch），中間加一條 1px 縱線
   串起左右，只在 `md` 以上顯示。手機滑動卡沿用同一內容層級，不放縱線。

## 追加（2026-12-22，第三次修正）

回饋：快速捲動時卡片被翻得太快、來不及讀；最後一張翻完後留下空白。
使用者選擇 A（snap）+ B（hold）+ 最後一張停留。

- **Snap**：ScrollTrigger 加 `snap: { snapTo: 1 / 卡片數 }`，
  快速甩動一定停在整數卡位，不會停在半翻。
- **Hold**：翻轉 `duration` 由 1 改為 0.5，後半段是靜止的停留期；
  文字淡出／淡入延後到 `i + 0.85` / `i + 0.95`，讀者有完整的一段時間。
- **最後一張停留**：只翻前四張（`slice(0, -1)`），最後一張「滲」停在最上層、
  文字保持可讀，尾段加一個極緩的 `scale 1 → 1.02` idle。


