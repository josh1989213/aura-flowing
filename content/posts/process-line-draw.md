---
title: Drawing a 1px line
zhTitle: 畫一條 1px 的線
slug: process-line-draw
zhSlug: 合作流程的線
excerpt: A scrubbed stroke, a parallax budget spent exactly, and the one non-transform animation on the site.
zhExcerpt: 一條被捲動拉出的線、剛好用完的動效預算，以及全站唯一不是 transform 的動畫。
category: process
tags: [gsap, scrolltrigger, motion]
cover: process-line-draw-cover.webp
ogImage: process-line-draw-og.webp
coverAlt: An indigo spine drawn halfway down washi, tick marks and four numbered nodes, the lower two faint, a vermilion AF seal.
publishedAt: 2026-12-21T10:00:00.000Z
sourcePath: apps/web/components/home/ProcessLine.tsx
status: published
---

The process section on the homepage is four steps and a line. The steps are text; the line is one pixel wide and one viewport tall, and it draws itself as you scroll. It is the smallest animation on the site and the most constrained one, which is exactly why it is worth writing down.


## Where this effect lives

Scroll down to the collaboration-process section on the homepage (`/`) to see the 1px line draw itself, driven by the site's shared ScrollTrigger setup. Want to know how it is made? Browse the [inspiration library](/inspiration).

## Decide the verb first

The design system splits every motion into two verbs: 滲 (permeate) - ink soaking into paper, opacity leading displacement - and 流 (current) - water past a stone, directional, inertial, able to be dragged or pushed by scrolling.

A line that grows with the scroll position is a current. That single classification decides almost everything else: it may use `scrub`, it may be damped, and it belongs to the scroll budget rather than the entrance budget.

```tsx
<ol data-motion="current" className="relative mt-12 border-l border-sumi-600 pl-8 md:pl-12">
```

## Why stroke-dashoffset

The usual rule here is that only `transform` and `opacity` may be animated. `stroke-dashoffset` is neither - it is a paint property, and paint properties can force the browser to redo work that transforms skip.

It is allowed anyway, for one documented exception: drawing a line. There is no transform that turns a stroke into a partial stroke, and faking it with a scaled mask would animate a clip against a static line, which looks like a wipe rather than a pen. The exception is bounded - it only runs while the section is on screen, and the line is 1px wide, so the paint area is a single column of pixels.

```tsx
gsap.set(line, { strokeDasharray: length, strokeDashoffset: length })
```

Dash the stroke into one segment as long as the line, then push the dash entirely out of view. Reducing the offset to zero slides the dash back in. That is the whole trick.

## Measure the line

You cannot dash a line without knowing how long it is:

```tsx
const length = (line as unknown as SVGGeometryElement).getTotalLength?.() ?? 100
```

`getTotalLength` is the browser's own measurement, so it stays correct if the section grows or the layout changes. The `?? 100` fallback exists because the call is optional in older engines; a slightly wrong dash length still draws, it just stops a little early or late.

## Choose the window

```tsx
scrollTrigger: {
  trigger: line,
  start: 'top 80%',
  end: 'bottom 40%',
  scrub: MOTION.scrub,
}
```

`top 80%` means: begin when the top of the line reaches 80% of the viewport height - just as it enters from the bottom. `bottom 40%` ends it when the bottom of the line has passed 40% - roughly when the section is centred and about to leave. The line finishes while you can still see it, not after it is gone.

`scrub` ties progress to scroll position instead of playing on a timer. Scroll back up and the line un-draws. The spec says `scrub: true`; the implementation uses `scrub: 0.6`, which is the same thing with 0.6 seconds of catch-up damping. The difference is that a hard-scrubbed line snaps to the wheel, while a damped one settles - it reads as ink following the scroll rather than as a progress bar.

## Two animations, one viewport

The section already had one animation: the `<ol>` itself is marked `data-motion="current"` and drifts with a parallax of up to 120px. The line is the second. The rule is at most two animated elements per viewport, so this section is exactly at budget - no third effect can be added without removing one. [The seal article](/blog/ink-ring-to-seal) explains the same budget from the shader side.

The parallax is applied by the shared `useMotion` hook, which filters to the outermost declared element:
```ts
const outermost = (selector: string) =>
  gsap.utils.toArray<HTMLElement>(selector, el).filter((item) => {
    const ancestor = item.parentElement?.closest('[data-motion]')
    return !ancestor || !el.contains(ancestor)
  })
```

Without that filter, a card inside an animated section would animate twice - once on its own and once as part of its parent's transform - and silently spend the viewport budget on a nested element nobody asked to move.

## Reduced motion needs no second design

```tsx
const line = ref.current
if (!line || reduced) return
```

The whole effect returns early. Nothing is created, so nothing needs to be torn down, and what remains is the line's underlying `border-l border-sumi-600` - a full, static rule. The section does not lose its structure, only its drawing.

Reduced motion is not a special case here; it is the initial state. The SVG line is only extra ink on top of a border that already exists, which is why the fallback is one line of code instead of a second component.

Cleanup is `mm.revert()`, which restores every property GSAP wrote - dash array, dash offset, transforms - so a route change or a resize cannot leave a half-drawn line behind.

## It draws on phones too

The hero's three.js scene is gated at 768px: below that, no WebGL, a static SVG instead, for reasons of chunk size, GPU heat and battery.

This line is not gated, and the contrast is the point. The hero costs a WebGL context, a shader compile and a render loop; the line costs one paint property on a 1px column. One is a background nobody asked to interact with; the other is a 60-line component that communicates where you are in the process. The same motion rules apply to both, but they land on opposite sides because the cost is not comparable.

## What does not move

The tick marks next to each step are static spans - `h-px w-6 bg-indigo-300` - and the `01`–`04` numbers are plain text. Only the spine animates.

That is deliberate: if the ticks travelled with the line, every step would read as sliding into place, and the section would compete with the card grid below it. A single moving element gives the section a direction without giving it a performance.

## The wrap-up

A 1px line is a good test of whether a motion system is actually a system. It needed a verb, an exception with a reason, a budget check against a sibling animation, a reduced-motion path that was already the default, and a measurement it could not hardcode. None of those decisions are visible, and all of them are in the source.

<!--:zh-TW-->

首頁的合作流程區塊是四段文字加一條線。文字是靜的，線只有 1px 寬、一個視窗高，會隨著捲動自己畫出來。它是全站最小的動畫，也是限制最多的動畫，正因如此值得寫下來。


## 這個效果做在哪裡

在首頁（`/`）往下捲到合作流程區塊，就能看到這條 1px 線隨捲動畫出，由全站共用的 ScrollTrigger 驅動。想知道怎麼做？可以參考[靈感庫](/inspiration)。

## 先決定動詞

設計系統把每個動效歸成兩個動詞：滲（墨滲進紙，透明度先行、位移後到）與流（水流過石頭，有方向、有慣性，可以被捲動推進或拖曳）。

一條跟著捲動位置長出來的線，是「流」。這個分類幾乎決定了後面所有事：可以用 `scrub`、可以做阻尼，而且它算在捲動預算裡，不是進場預算。

```tsx
<ol data-motion="current" className="relative mt-12 border-l border-sumi-600 pl-8 md:pl-12">
```

## 為什麼是 stroke-dashoffset

這裡的常規是：只能動 `transform` 與 `opacity`。`stroke-dashoffset` 兩者都不是，它是 paint 屬性，而 paint 屬性可能逼瀏覽器重做 transform 能跳過的工作。

它仍被允許，理由是一個有紀錄的例外：畫線。沒有任何 transform 能把筆畫變成半條筆畫；用縮放的遮罩假裝，會變成「擦除」而不是「落筆」。這個例外有邊界：只在區塊進視窗時執行，線也只有 1px 寬，塗抹面積就是一列像素。

```tsx
gsap.set(line, { strokeDasharray: length, strokeDashoffset: length })
```

把筆畫切成一段與線等長的虛線，再把虛線整段推到視窗外。把 offset 降回零，虛線就滑回來。全部技巧就是這個。

## 先量線

不知道線多長，就沒辦法切虛線：

```tsx
const length = (line as unknown as SVGGeometryElement).getTotalLength?.() ?? 100
```

`getTotalLength` 是瀏覽器自己的量測，區塊變高或版面改變時仍正確。`?? 100` 是給較舊引擎的後備；長度略錯仍會畫，只是提早或晚一點收尾。

## 選好窗口

```tsx
scrollTrigger: {
  trigger: line,
  start: 'top 80%',
  end: 'bottom 40%',
  scrub: MOTION.scrub,
}
```

`top 80%` 的意思是：線的頂端到達視窗 80% 高時開始，也就是剛從底部進入時。`bottom 40%` 在線的底端通過 40% 時結束，大約是區塊居中、即將離開的時刻。線在您還看得到它的時候畫完，而不是等它消失之後。

`scrub` 把進度綁在捲動位置上，不用計時器播放。往回捲，線就退回去。規格寫的是 `scrub: true`，實作是 `scrub: 0.6`，也就是同樣的行為加上 0.6 秒的追趕阻尼。差別在於硬 scrub 會緊貼滾輪跳動，有阻尼則會沉澱下來，讀起來像墨跟著捲動，而不是一條進度條。

## 一個視窗，兩個動畫

這個區塊原本就有一個動畫：`<ol>` 標了 `data-motion="current"`，做最多 120px 的視差。線是第二個。規則是每個視窗最多兩個動畫元素，所以這裡剛好用完預算，要再加第三個效果就得先拿掉一個。[朱印那篇](/zh-TW/blog/同心圓到朱印) 從 shader 的角度講同一份預算。

視差由共用的 `useMotion` hook 套用，它只保留最外層的宣告元素：
```ts
const outermost = (selector: string) =>
  gsap.utils.toArray<HTMLElement>(selector, el).filter((item) => {
    const ancestor = item.parentElement?.closest('[data-motion]')
    return !ancestor || !el.contains(ancestor)
  })
```

沒有這個過濾，動畫區塊裡的卡片會動兩次：一次自己、一次跟著父層的 transform，於是沒人要求要動的巢狀元素，默默把視窗預算花掉。

## reduced motion 不需要第二套設計

```tsx
const line = ref.current
if (!line || reduced) return
```

整個 effect 直接 return。什麼都沒建立，就沒東西需要拆，留下的只有線底下的 `border-l border-sumi-600`：一條完整、靜止的規則線。區塊不會失去結構，只失去繪製。

reduced motion 在這裡不是特例，而是初始狀態。SVG 線只是疊在既有的邊框上的額外一層墨，所以降級是一行程式碼，不是第二個元件。

清理是 `mm.revert()`，它會還原 GSAP 寫過的所有屬性：dash array、dash offset、transform。所以路由切換或視窗改變，都不會留下一條畫到一半的線。

## 手機也會畫

Hero 的 three.js 場景以 768px 為門檻：以下不載入 WebGL，改顯示靜態 SVG，理由是 chunk 大小、GPU 發熱與耗電。

這條線沒有門檻，而對比正是重點。Hero 的成本是一個 WebGL context、一次 shader 編譯與持續的 render loop；線的成本是 1px 欄位上的一個 paint 屬性。一個是沒人要求互動的背景，一個是 60 行的元件，負責告訴您流程走到哪裡。同一套動效規則套用在兩者上，但落在相反的兩邊，因為成本根本不能相比。

## 不動的部分

每一步旁邊的刻度是靜態 span：`h-px w-6 bg-indigo-300`；`01`–`04` 編號也只是文字。只有那條脊在動。

這是刻意的：如果刻度跟著線跑，每一步都會讀成「滑進來」，整個區塊就會去跟下方的卡片網格搶戲。只有一個動的元素，區塊有方向感，卻不會變成表演。

## 收尾

一條 1px 的線，是檢驗一套動效系統究竟是不是「系統」的好題目。它需要一個動詞、一個有理由的例外、一次對鄰居動畫的預算檢查、一條本來就是預設的 reduced-motion 路徑，以及一個不能寫死的量測值。這些決定都看不見，但全都留在原始碼裡。
