# Decision：服務理念區的「隨讀漢字提亮」動效

## 背景

首頁 02 區「服務理念」的五列清單目前是純靜態表格（1px 分隔線 +
mono 編號 + 漢字 + quality/detail）。使用者回饋「視覺跟互動上很枯燥」，
要求提出三個加 GSAP 效果的方案。這觸及動效模組，依 AGENTS.md 0.3 自動升 L3，
先走 brainstorming，確認設計後才施工。

既有動效的事實：`<section data-motion="permeate">` 已由 `MotionProvider` 的
`useMotion` 做一次整段淡入，所以任何新效果都是**第二段**，必須遵守
「每視窗 ≤ 2 個動畫元素」與「只動 transform/opacity / 滲或流 / reduced-motion 降到底」。

## 選項與決定

三個初始方案（由使用者選）：

- 方案 A：逐字滲入（五列 stagger 浮現）
- 方案 B：墨線牽引（左側 1px 線由上而下生長）
- **方案 C：隨讀聚焦（每一列捲到時單獨提亮）— 決定**

方案 C 的三次收斂（皆由使用者選）：

1. 干擾程度：**降低干擾的浮現**（該列 0.35→1 + 8px，其餘列不淡出），
   不選「其餘列降到 0.4」。
2. 觸發方式：**兩段式**（整段先進場，讀者往下滑時目前讀的列再微微提亮一次），
   不選單純 section once 或單純逐列進場。
3. 提亮目標：**只提亮漢字與 mono 編號**，quality/detail 維持完整可讀。
4. 0.35 會讓漢字「先亮後暗再亮」，因此調整為「強化版」：
   第二段從 **0.55→1**，不是 0.35→1，避免可讀性倒退。

額外決定（因使用者追問手機/平板）：

- **< 1024px（手機與平板）不做第二段提亮**：每列漢字只在進入視窗時做一次
  `opacity 0→1` + `y 8px→0`，`once: true`。理由是小視窗一次只見 1–2 列，
  兩段會叠成抖動，也可能踩到「每視窗 ≤ 2 動畫元素」。桌面才是兩段式。
- reduced-motion 在所有寬度直接 final state（opacity 1、y 0），不建立 tween。

**決定**：採用上述收斂結果；詳細參數與檔案異動見
`specs/011-principle-focus-motion/plan.md`。

## 影響

- 新增 `apps/web/components/home/PrincipleFocus.tsx`（client wrapper）；
  `DesignPrinciple.tsx` 仍是 server component，只把左側漢字/編號包進 wrapper。
- `design-system/pages/home.md` 與 `MASTER.md` 6.2 同步新動效描述，
  包含 < 1024px 的單次浮現降級。
- 不改動 message 文案、`page.tsx` 的 `data-motion` 宣告、`MOTION` 常數、
  朱色白名單與色彩 token。
- 驗證：typecheck / lint / test / check gates 全綠；375 / 768 / 1024 / 1440
  四寬度目視；reduced-motion 降級；build 與部署由使用者確認後執行。
