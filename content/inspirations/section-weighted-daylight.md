---
title: 'Section-Weighted Daylight'
zhTitle: 等權重日照
slug: section-weighted-daylight
zhSlug: 等權重日照
excerpt: Five section ticks, one dotted sun arc and a shadow that keeps moving on the last mobile section. Drag the vertical browser bar to move the sun by section instead of by total page height.
zhExcerpt: 五道段落刻度、一條點狀太陽弧，影子在手機最後一段仍持續移動。拖曳右側垂直捲軸 bar，讓太陽照段落走，而不是照總頁高走。
stack: [three.js, motion]
cover: section-weighted-daylight-cover.webp
ogImage: section-weighted-daylight-og.webp
coverAlt: Five indigo section ticks 01 to 05 with a dotted sun arc and progressive diagonal shadows on washi, a vermilion AF seal at the lower right.
publishedAt: 2026-12-28T10:15:00.000Z
sourceProject: architecture-studio
sourcePath: apps/web/lib/motion/daylight-cluster.ts
status: published
---

The same sun as the architecture studio demo, driven by section anchors instead of `scrollHeight`. Five equal-weight bands keep the last section alive even when mobile cards grow taller.

## Where this effect lives

This stage is a 2D concentration of the same `p` and the same constants used by the [Architecture Studio](/works/architecture-studio) showcase. The full 3D tower, real shadow projection and five scrolling sections are in [the playable demo](/demo/architecture-studio); the shared pure math is explained right here on this page and in the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: daylight-sections
caption: Drag the indigo vertical scrollbar on the right of the stage down to advance through sections 01–05 and up to rewind, or focus the bar and use Arrow Up/Down, PageUp/PageDown, Home and End. On the wall, hovering the cover advances at a steady pace through the first two sections.
code: |
  const ANCHORS = [0, 600, 1400, 2200, 3000]
  const weight = 1 / 5
  const p = band * weight + bandProgress * weight
  const elevation = 18 + 42 * Math.sin(Math.PI * p)
```

## How to play it

Drag the indigo bar on the right edge down to move through the five ticks from `01` to `05`, and drag it back up to rewind; the sun and the ground shadow follow both directions exactly. The bar has no spring-back on pointer release, just like a browser scrollbar. Click it or focus the stage and press `ArrowDown`, `ArrowUp`, `PageDown`, `PageUp`, `Home` or `End` to step by one section or jump to either end. On the inspiration wall, hovering the cover runs a steady three-second preview from `0` to `0.45` — the first two sections — without reading pointer position.

## What are you looking at

The horizontal rules marked `01`–`05` are the `[data-daylight-anchor]` boundaries. Each one owns exactly `0.2` of the timeline. The dotted arc is `e(p) = 18° + 42° sin(πp)`, the same elevation curve used by the real tower scene; the rectangle at the bottom is the tower and the indigo band beside it is the ground shadow, whose length is inversely proportional to `sin(e)`.

The key line is the weight split. A taller section changes only its own local interpolation speed, never the share given to later sections:

```ts
export function sectionBand(scrollY: number, maxScroll: number, anchors: number[]): SectionBand {
  const points = [...anchors, Math.max(maxScroll, 1)]
  const segments = points.length - 1
  const weight = 1 / segments
  const y = Math.min(Math.max(scrollY, points[0]), points[points.length - 1])
  for (let i = 0; i < segments; i++) {
    const start = points[i], stop = points[i + 1]
    if (y <= stop || i === segments - 1) {
      const bandProgress = Math.min(Math.max((y - start) / Math.max(stop - start, 1), 0), 1)
      return { progress: i * weight + bandProgress * weight, band: i, bandProgress }
    }
  }
  return { progress: 1, band: segments - 1, bandProgress: 1 }
}
```

`sectionBand` clamps out-of-range scroll, handles fewer than two anchors without dividing by zero, and gives every boundary the same `0.2` when five sections are present.

## FAQ

### Why did the sun freeze on the last mobile section?
The legacy formula `scrollY / (scrollHeight - innerHeight)` dilutes the last section on tall mobile single-column layouts. Equal-weight `[data-daylight-anchor]` bands give every section 0.2 of the solar timeline.

### Does dragging the bar differ from scrolling the page?
No. Both write the same section-weighted `p` into `sectionBand`, so dragging down advances sections 01–05 and dragging up rewinds them with the same values and no spring-back.

### What happens under reduced motion?
The bar enters its `reduced` mode: no rAF preview, no pointer damping, and a static sun/shadow frame remains readable with keyboard stepping intact.

## When not to use it

Skip section weighting for a continuous, full-bleed scene with no section boundaries. If there is no visual anchor to justify a `0.2` boundary, the band split introduces jumps where a single smooth ruler was the honest choice.

## Development journey

For the mobile measurement that exposed the bug, the resize/font-load anchor pass, and the trade-offs, read [Why the daylight stopped moving on mobile](/blog/section-weighted-daylight). The next link in the cluster is [Tower Yaw × Shadow Sweep](/inspiration/tower-yaw-shadow-sweep), which uses this same `p` to drive a rotating tower and its ground shadow.

<!--:zh-TW-->

同一顆太陽，改由段落錨點驅動而不是 `scrollHeight`。五個等權重區間讓手機卡片變高時，最後一段依然有光在走。

## 這個效果做在哪裡

本頁舞台是 [Architecture Studio 作品](/works/architecture-studio) 同一條 `p` 與同一組常數的 2D 濃縮版；完整 3D 塔景、真實陰影投影與五段捲動在[可玩 Demo](/demo/architecture-studio)裡。兩邊共用的純算式就在本頁說明，也可從[靈感庫](/inspiration)延伸。

```demo
mode: inline
inlineKey: daylight-sections
caption: 拖曳舞台右側靛藍垂直捲軸 bar 往下走過 01–05 刻度、往上回捲；或聚焦 bar 後用上下方向鍵、PageUp/PageDown、Home/End 操作。在展牆上，hover 封面會以均速走過前兩段。
code: |
  const ANCHORS = [0, 600, 1400, 2200, 3000]
  const weight = 1 / 5
  const p = band * weight + bandProgress * weight
  const elevation = 18 + 42 * Math.sin(Math.PI * p)
```

## 怎麼玩

拖曳右緣靛藍 bar 往下，依序走過 `01` 到 `05` 五道刻度，往上拖則原路回捲；太陽與地面影子雙向完全一致。放開游標時 bar 不會彈回，和瀏覽器捲軸一樣。點選或聚焦 bar 後，可用 `ArrowDown`／`ArrowUp` 逐段移動，或用 `PageDown`／`PageUp`／`Home`／`End` 跳到一半與兩端。展牆上 hover 封面會從 `0` 均速走到 `0.45`（前兩段），不讀游標位置。

## 你看到的是什麼

標了 `01`–`05` 的五條橫線就是 `[data-daylight-anchor]` 邊界，每一條固定持有 `0.2` 的進度。點狀弧線是 `e(p) = 18° + 42° sin(πp)`，和真實塔景同一條仰角曲線；底部矩形是塔體，旁邊靛藍帶是地面影子，長度與 `sin(e)` 成反比。

關鍵在那一行權重分配：某段拉高只改變它自己的區域內插速度，不會擠壓後面段落的份額：

```ts
export function sectionBand(scrollY: number, maxScroll: number, anchors: number[]): SectionBand {
  const points = [...anchors, Math.max(maxScroll, 1)]
  const segments = points.length - 1
  const weight = 1 / segments
  const y = Math.min(Math.max(scrollY, points[0]), points[points.length - 1])
  for (let i = 0; i < segments; i++) {
    const start = points[i], stop = points[i + 1]
    if (y <= stop || i === segments - 1) {
      const bandProgress = Math.min(Math.max((y - start) / Math.max(stop - start, 1), 0), 1)
      return { progress: i * weight + bandProgress * weight, band: i, bandProgress }
    }
  }
  return { progress: 1, band: segments - 1, bandProgress: 1 }
}
```

`sectionBand` 會 clamp 越界捲動、在少於兩個錨點時不除零，五段時讓每個邊界拿到相同的 `0.2`。

## 常見問題

### 為什麼手機最後一段太陽會凍住？
舊進度是 `scrollY / (scrollHeight - innerHeight)`。單欄排版把 `maxScroll` 撑大，最後幾段落在 `sin(πp)` 的平緩尾端。等權重錨點讓每段不看像素高度、固定分到 `0.2`。

### 拖 bar 和捲頁面有差別嗎？
沒有差別。拖曳與捲動都寫進同一個 `sectionBand` 進度 `p`，往下走過 01–05、往上原路回捲，數值一致且放開游標不彈回。

### reduced motion 下會怎樣？
bar 進入 `reduced` 模式：不跑 rAF 預覽、不做阻尼，靜態太陽與影子畫面仍可讀，鍵盤步進也保留。

## 什麼時候不要用

沒有段落邊界的連續滿版場景不適合段落等權重。若畫面上沒有可對應 `0.2` 邊界的視覺錨點，硬切區間只會製造跳動，單一平滑尺反而更誠實。

## 開發歷程

手機實測、resize／字型載入重算錨點與取捨，見[等權重日照進度](/blog/section-weighted-daylight)。集群的下一則是[塔體微轉影子掃動](/inspiration/tower-yaw-shadow-sweep)，用同一條 `p` 驅動塔體微轉與地面影子。
