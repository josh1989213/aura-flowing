---
title: 'Dual-Damping Scroll Progress'
zhTitle: 雙阻尼捲動進度
slug: dual-damping-progress
zhSlug: 雙阻尼捲動進度
excerpt: One target progress feeds a fast 0.07 mid clock and a slow 0.035 far clock; drag the vertical rail to watch two damped curves and parallax bands settle at different times.
zhExcerpt: 同一個目標進度餵給 0.07 的中景快時鐘與 0.035 的遠景慢時鐘；拖右側垂直軌，看兩條阻尼曲線與視差帶先後到位。
stack: [gsap, motion, performance]
cover: dual-damping-progress-cover.webp
ogImage: dual-damping-progress-og.webp
coverAlt: A dotted vertical target line with a fast indigo response curve and a lagging pale indigo curve on washi paper, five horizontal section ticks and a vermilion AF seal at the lower right.
publishedAt: 2027-01-02T12:30:00.000Z
sourceProject: coffee-brand
sourcePath: apps/web/lib/motion/dual-damping-progress.ts
status: published
---

TL;DR: Feed one scroll target into two exponential dampers — `0.07` for mid, `0.035` for far — and let their difference create depth. Drag the rail below to scrub the target; the fast curve and the far band arrive first, the slow one trails.

## Where this effect lives

This stage is a 2D concentration of the scroll choreography in [Coffee Brand](/works/coffee-brand); the full three.js cup, SVG riverbank and ten riverside moments live in [the playable demo](/demo/coffee-roastery). For the full making-of — why one scroll ruler felt stiff, how CSS variables avoid per-frame React commits, and when to switch to equal-weight anchors — read [One Scroll Variable, Four Slow Clocks](/blog/dual-damping-scroll-progress) or browse the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: dual-damping-progress
caption: Drag the indigo rail on the right down to advance the target progress, up to rewind, or focus it and use arrow keys, PageUp, PageDown, Home and End. Watch the fast MID curve and the slow FAR curve settle at different times; the two parallax bands below show the same lag.
code: |
  export const MID_DAMPING = 0.07
  export const FAR_DAMPING = 0.035
  export const COMMIT_THRESHOLD = 0.004
  export const CONVERGE_EPSILON = 0.0004
  export function stepDamped(target: number, current: number, damping = MID_DAMPING) {
    const next = current + (target - current) * damping
    return Math.abs(target - next) < CONVERGE_EPSILON ? target : next
  }
```

## How to play it

Grab the indigo rail on the right and drag down to raise the raw target from 0 to 1, or drag up to rewind. You can also focus the rail with Tab and press ArrowDown / ArrowUp (0.1 steps), PageDown / PageUp (0.5), Home or End. The dashed white vertical line is where your scroll wants everything to be; the indigo `MID 0.07` curve chases it quickly, while the dark `FAR 0.035` curve lags behind. The two horizontal bands below translate with those same two values so the depth reads even without reading the graph. On the wall, hovering this entry plays a deterministic three-second sweep; under reduced motion the stage draws one resting frame and starts no timer.

## How does one target become two clocks?

Each frame steps both values toward the same clamped target:

```ts
const next = current + (goal - current) * damping
return Math.abs(goal - next) < 0.0004 ? goal : next
```

`0.07` closes 7% of the remaining distance per 60fps frame; `0.035` closes half that. Neither overshoots, and both snap to the target once the error falls below `0.0004`, so the animation stops cleanly instead of creeping forever. Because the step is a pure function of `(target, current)`, reversing the rail retraces the same lag in reverse.

## When should a React commit happen?

Only when a damped value moves by `0.004` or more, or at either endpoint. Everything in between is drawn straight onto the canvas; the article's stage does not re-render React on every animation frame. That is the same quantization rule used to gate `setP` and CSS custom properties on the riverside demo.

## When should you not use dual damping?

Skip it when section heights change dynamically during reading — use anchor-based equal-weight progress instead — or when delayed feedback would be mistaken for lag in a form or dashboard. Under `prefers-reduced-motion: reduce`, pin both values to `0` and show a static frame.

<!--:zh-TW-->

TL;DR: 把同一個捲動目標餵進兩個指數阻尼器——中景 `0.07`、遠景 `0.035`——讓兩者落差自己生出深度。拖下方的軌來改目標，快曲線與中景帶先到，慢曲線與遠景帶落後跟上。

## 這個效果做在哪裡

本頁舞台是 [Coffee Brand](/works/coffee-brand) 捲動編排的 2D 濃縮版；完整 three.js 杯子、SVG 河岸與十段河岸時刻在[可玩 demo](/demo/coffee-roastery)裡。完整製作紀錄——為什麼單一捲動尺顯得僵硬、CSS 變數怎麼避開逐幀 React commit，以及何時該改用錨點等權重進度——見[〈一條捲動變數，四個慢時鐘〉](/blog/雙遲滯捲動進度)，或逛[靈感庫](/inspiration)。

```demo
mode: inline
inlineKey: dual-damping-progress
caption: 往下拖右側靛藍軌提高目標進度，往上拖回退；也可以用 Tab 聚焦後按上下方向鍵、PageUp、PageDown、Home 與 End。看快的 MID 曲線與慢的 FAR 曲線先後到位，下方兩條視差帶呈現相同延遲。
code: |
  export const MID_DAMPING = 0.07
  export const FAR_DAMPING = 0.035
  export const COMMIT_THRESHOLD = 0.004
  export const CONVERGE_EPSILON = 0.0004
  export function stepDamped(target: number, current: number, damping = MID_DAMPING) {
    const next = current + (target - current) * damping
    return Math.abs(target - next) < CONVERGE_EPSILON ? target : next
  }
```

## 怎麼玩

抓住右側靛藍軌往下拖，把原始目標從 0 拉到 1；往上拖則倒退。也可以按 Tab 聚焦軌道後用 ArrowDown / ArrowUp（0.1 步進）、PageDown / PageUp（0.5）、Home 或 End。白色虛線是捲動想抵達的位置；靛藍 `MID 0.07` 曲線很快追上，深色 `FAR 0.035` 曲線落後。下方兩條水平帶用同樣兩個數值平移，不讀公式也能看出景深。展牆上 hover 這張卡片會播 3 秒決定性掃描；reduced motion 下只畫一幀靜止構圖，不建立計時器。

## 一個目標怎麼變成兩個時鐘？

每一幀把兩個值往同一個 clamp 後的目標推一步：

```ts
const next = current + (goal - current) * damping
return Math.abs(goal - next) < 0.0004 ? goal : next
```

`0.07` 每 60fps 幀消除剩餘距離的 7%，`0.035` 只有一半。兩者都不會越過目標，誤差低於 `0.0004` 時直接吸附，動畫乾淨停住而不是無限逼近。因為每一步都是 `(target, current)` 的純函式，倒著拉軌會原路重演同一個落後節奏。

## 什麼時候才該提交 React？

只在任一阻尼值移動達 `0.004`、或抵達兩端點時才提交。其餘中間幀直接畫在 canvas 上，文章舞台不會每一幀重繪 React。這正是河岸 demo 用來閘住 `setP` 與 CSS 自訂屬性的同一條量化規則。

## 什麼時候不要用雙阻尼？

閱讀途中段落高度會動態變化時別用，應改用錨點等權重進度；表單或儀表板裡，延遲回饋會被誤以為卡頓，也應避開。`prefers-reduced-motion: reduce` 時把兩個值釘在 `0`，只顯示靜態一幀。
