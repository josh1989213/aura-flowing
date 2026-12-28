---
title: Why the daylight stopped moving on mobile
zhTitle: 等權重日照進度：手機上太陽為什麼不動了
slug: section-weighted-daylight
zhSlug: 等權重日照進度
excerpt: The tower's sun followed total scroll height, not the five sections. Six tall mobile cards stretched maxScroll until the last two sections sat in the saturated tail of a sine curve. We rebuilt progress from section anchors.
zhExcerpt: 大樓的太陽原本跟著總捲動高度，而不是五個段落走。手機上六張拉長的單欄卡片把 maxScroll 撑大，最後兩段擠進正弦曲線的飽和尾端。我們改用段落錨點重建進度。
category: process
tags: [three.js, motion, performance]
cover: section-weighted-daylight-cover.webp
ogImage: section-weighted-daylight-og.webp
coverAlt: Five indigo section ticks 01 to 05 with a dotted sun arc and progressive diagonal shadows on washi, a vermilion AF seal at the lower right.
publishedAt: 2026-12-28T10:00:00.000Z
sourceProject: architecture-studio
sourcePath: apps/demos/architecture-studio/src/scene/sun.ts
status: published
---

TL;DR: The daylight animation was driven by `scrollY / (scrollHeight - innerHeight)`, so growing one section on mobile stole motion from the last two. Equal-weight progress across `[data-daylight-anchor]` boundaries gives each of the five sections exactly 0.2 of the sun's path, on every viewport.

The architecture studio demo has five `<section>` blocks. As you scroll through them, the sun climbs from 18° at dawn to 60° at noon and back to 18° at dusk, while a 28-floor tower casts a shadow across the ground. On desktop the motion looked right. On a 375px phone the last two sections looked frozen: the sky had already settled into late afternoon before the reader reached the fourth card.

## Where this effect lives

This bug and fix come from the [Architecture Studio](/works/architecture-studio) showcase — open [the full interactive demo](/demo/architecture-studio) and scroll through its five sections on both desktop and a narrow phone to feel the difference. This article records the mobile measurement and the trade-off behind that implementation; if you want to know how it's made, see [the section-weighted daylight note](/inspiration/section-weighted-daylight) and the [inspiration library](/inspiration).

## Why did the sun stop moving near the bottom of the page?

The root cause was the progress source, not the lighting. `p = scrollY / (scrollHeight - innerHeight)` measures the whole document as one ruler. Every section's share of the animation is therefore proportional to its pixel height divided by total scrollable height.

On a 1024px desktop the five sections were roughly balanced, so each got close to 0.2. On a 375px phone, single-column cards and taller line-height for Chinese text made section 03 much taller than the others. That single section pushed `maxScroll` up, so sections 04 and 05 occupied only a thin slice of `p` near 1 — where `sin(πp)` is already flattening toward zero. The sun barely moved, even though the reader was still scrolling through real content.

```ts
// Old: one global ruler. A taller section compresses every later section.
const p = scrollY / (scrollHeight - window.innerHeight)
const elevation = 18 + 42 * Math.sin(Math.PI * p)
```

## What does "equal-weight section progress" mean?

It means each section boundary owns a fixed slice of progress, regardless of how many pixels tall that section happens to be. With five visible sections, the anchors at `[0, y1, y2, y3, y4, maxScroll]` split `p` into five equal 0.2 bands. Inside a band, progress interpolates linearly from its start anchor to its end anchor.

| Anchor | Desktop y | Mobile y | Assigned progress |
|---|---|---|---|
| Section 01 start | 0 | 0 | 0.0 |
| Section 02 start | 620 | 600 | 0.2 |
| Section 03 start | 1420 | 1400 | 0.4 |
| Section 04 start | 2220 | 2200 | 0.6 |
| Section 05 start | 3020 | 3000 | 0.8 |
| End of document | 3800 | 7200 | 1.0 |

Notice the last row: on mobile the final span is 4200px instead of 780px, yet it still receives the same 0.2 of progress. That is the whole point. The shared pure progress function behind this is explained in [the section-weighted daylight note](/inspiration/section-weighted-daylight):

```ts
export function sectionBand(scrollY: number, maxScroll: number, anchors: number[]) {
  const points = [...anchors, Math.max(maxScroll, 1)]
  const weight = 1 / (points.length - 1)
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i], stop = points[i + 1]
    if (scrollY <= stop || i === points.length - 2) {
      const t = Math.min(Math.max((scrollY - start) / Math.max(stop - start, 1), 0), 1)
      return { progress: i * weight + t * weight, band: i, bandProgress: t }
    }
  }
  return { progress: 1, band: points.length - 2, bandProgress: 1 }
}
```

## How do we wire it without two sources of truth?

`createProgressSource()` registers every `[data-daylight-anchor]` element on mount, recomputes their `offsetTop` values on resize and font load, and exposes one `getProgress()` used by the sun, tower yaw and shadow camera. Both scroll and the demo's vertical `DaylightBar` write into the same 0..1 value. There is no second copy of the sun equation in the component layer — the inspiration demos share the same pure progress source. If you want to know how it is made, start with [the inspiration library](/inspiration).

## When should you not use section-weighted progress?

Do not use it for a continuous canvas or a single full-screen scene with no section semantics: dividing an arbitrary height into bands adds jumps where none existed, and your readers have no visual section boundaries to justify them. It also needs a resize pass after web fonts settle; anchoring to `offsetTop` before fonts load produces anchors that drift by a few dozen pixels.

## What to play with next

The [Section-Weighted Daylight](/inspiration/section-weighted-daylight) inspiration entry has the draggable vertical scrollbar and the exact `sectionBand` code shown on stage. For the shadow geometry that this progress drives, read [Rotating the tower without breaking its shadow](/blog/tower-yaw-shadow-sweep); for the dusk lighting floor, read [How we kept the tower visible at dusk](/blog/dusk-tower-visibility).

<!--:zh-TW-->

TL;DR：日照動畫原本用 `scrollY / (scrollHeight - innerHeight)` 計算，所以拉高手機上的任何一段，都會偷走後面兩段的太陽位移。改成以 `[data-daylight-anchor]` 段落邊界等權重分配進度後，五個段落各自穩定拿到 0.2 的日照路徑，不論視窗多高。

建築事務所 demo 有五個 `<section>`。往下捲時，太陽從 18° 升到正午 60° 再降回 18°，28 層大樓的影子跟著掃過地面。桌機看起來很順；換到 375px 手機，最後兩段像凍住了一樣：讀者還在捲第四張卡，天空卻已經進入傍晚。

## 這個效果做在哪裡

這顆 bug 與修正來自 [Architecture Studio 作品](/works/architecture-studio)——打開[完整可玩 Demo](/demo/architecture-studio)，在桌機與窄螢幕手機各捲一次五個段落，就能親自比較差異。本文記錄的是這份實作在手機實測時量到的問題與取捨；想知道怎麼做，可以參考[等權重日照靈感條目](/inspiration/等權重日照)與[靈感庫](/inspiration)。

## 為什麼太陽在頁面底部就不動了？

根因是進度來源，不是燈光。`p = scrollY / (scrollHeight - innerHeight)` 把整份文件當成一把尺，每一段分到的動畫比例，等於它自己的像素高度除以總可捲高度。

桌機 1024px 時五段差不多高，每段接近 0.2。手機 375px 單欄排版加上中文 1.85 行高，讓第三段特別高，把 `maxScroll` 撑大，第四、五段只剩 `p` 靠近 1 的一小段——而 `sin(πp)` 在這裡正好趨平。讀者明明還在捲有內容的段落，太陽卻幾乎沒動。

```ts
// 舊寫法：一把全域的尺。拉高任一段，就會壓縮後面所有段落。
const p = scrollY / (scrollHeight - window.innerHeight)
const elevation = 18 + 42 * Math.sin(Math.PI * p)
```

## 什麼叫「段落等權重進度」？

每個段落邊界固定持有同一份進度，與該段有幾個像素無關。五個段落時，`[0, y1, y2, y3, y4, maxScroll]` 把 `p` 切成五個各 0.2 的區間，區間內再線性插值。

| 錨點 | 桌機 y | 手機 y | 分配進度 |
|---|---|---|---|
| 第 01 段起點 | 0 | 0 | 0.0 |
| 第 02 段起點 | 620 | 600 | 0.2 |
| 第 03 段起點 | 1420 | 1400 | 0.4 |
| 第 04 段起點 | 2220 | 2200 | 0.6 |
| 第 05 段起點 | 3020 | 3000 | 0.8 |
| 文件結尾 | 3800 | 7200 | 1.0 |

看最後一列：手機的最後一段有 4200px，桌機只有 780px，但它們照樣各自拿到 0.2。這就是全部的重點。對應的純函式說明在[等權重日照靈感條目](/inspiration/等權重日照)：

```ts
export function sectionBand(scrollY: number, maxScroll: number, anchors: number[]) {
  const points = [...anchors, Math.max(maxScroll, 1)]
  const weight = 1 / (points.length - 1)
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i], stop = points[i + 1]
    if (scrollY <= stop || i === points.length - 2) {
      const t = Math.min(Math.max((scrollY - start) / Math.max(stop - start, 1), 0), 1)
      return { progress: i * weight + t * weight, band: i, bandProgress: t }
    }
  }
  return { progress: 1, band: points.length - 2, bandProgress: 1 }
}
```

## 怎麼接線才不會有兩個真相來源？

`createProgressSource()` 在 mount 時收集所有 `[data-daylight-anchor]`，在 resize 與字型載入後重算 `offsetTop`，對外只暴露一個 `getProgress()` 給太陽、塔體微轉與陰影相機使用。頁面捲動與靈感庫舞台的垂直 `DaylightBar` 都寫進同一個 0..1 數值；元件層不再複寫一份太陽方程式，靈感庫舞台共用同一份進度來源。想知道怎麼做，可以從[靈感庫](/inspiration)開始。

## 什麼時候不要用段落等權重？

如果你的畫面是連續的單一場景、沒有真正的段落語意，就不要把高度硬切區間——那只會在沒有視覺依據的地方製造跳動。另外，網頁字型載入後要重跑一次錨點量測；在字型就位前讀 `offsetTop`，錨點會飄移幾十像素。

## 下一步玩什麼

[等權重日照](/inspiration/section-weighted-daylight) 靈感庫條目有可拖曳的垂直捲軸 bar 與舞台上的 `sectionBand` 關鍵算式。想看這條進度如何 driven 影子，讀[塔體微轉與影子同步](/blog/tower-yaw-shadow-sweep)；想看暮色可見性下限，讀[暮色大樓可見性](/blog/dusk-tower-visibility)。
