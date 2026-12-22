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
