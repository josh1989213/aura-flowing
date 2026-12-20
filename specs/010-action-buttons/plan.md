# 計畫：文章「閱讀」與首頁「所有作品」按鈕

**級距**：L3 Heavy（動效改動自動升級）
**對應決策**：[`runs/decisions/2026-12-20-action-buttons.md`](../../runs/decisions/2026-12-20-action-buttons.md)
**狀態**：已完成

## 目標

- `/blog` 每篇文章卡片右下角一顆「閱讀」按鈕（A 墨線生長，滲）。
- 首頁作品網格下方一顆「所有作品」按鈕（B 藍底掃入，流），
  右上角的「看全部 →」小連結保留。

## 動效規格

| 方案 | 動詞 | 進場 | hover / focus | 離場 |
|---|---|---|---|---|
| `underline` | 滲 | 淡入 + 上浮 8px，stagger 最多 4 個一輪 | 底線 `scaleX 0→1` 200ms、箭頭 +4px | 150ms |
| `sweep` | 流 | 淡入 + 上浮 12px | 靛藍色塊掃滿 250ms、箭頭 +6px | 150ms |

只動 `transform` / `opacity`；hover 只在 `(hover: hover)` 綁定；
`prefers-reduced-motion: reduce` 時不建立任何 tween。

## 檔案異動

| 檔案 | 動作 |
|---|---|
| `apps/web/components/ui/MotionAction.tsx` | 新增：可複用動效按鈕元件 |
| `apps/web/components/ui/MotionAction.test.tsx` | 新增：渲染、aria-label、裝飾層測試 |
| `apps/web/lib/motion/config.ts` | 新增 `MOTION.action` 參數 |
| `apps/web/lib/motion/config.test.ts` | 新增 150–300ms 範圍與離場更短的斷言 |
| `apps/web/app/(frontend)/[locale]/(site)/blog/page.tsx` | `WideCard` / `CompactCard` 加「閱讀」按鈕 |
| `apps/web/app/(frontend)/[locale]/(site)/page.tsx` | 作品網格下方加「所有作品」按鈕 |
| `apps/web/messages/en.json`、`zh-TW.json` | `blog.read`、`home.worksAllButton` |
| `design-system/pages/blog.md`、`home.md` | 同步按鈕與動效說明 |
| `runs/decisions/2026-12-20-action-buttons.md` | 新增三段式決策 |

## 動畫預算

按鈕以 `data-motion-action` 自我標記，**不用** `data-motion`，
避免被頁面層 `useMotion` 重複接手。進場以文件順序的索引做小 stagger
（每個按鈕各自一個 tween，但同屏只有少數幾個可見），
hover 屬微互動，不計入進場預算。
