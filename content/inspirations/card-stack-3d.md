---
title: 'Card Stack 3D'
zhTitle: 卡片堆疊 3D
slug: card-stack-3d
zhSlug: 卡片堆疊3D
excerpt: Five washi cards numbered 01–05 peel off a stack and the rest step up a slot. Drag the vertical scrollbar to peel and rewind. The hard part is not the transforms - it is how much of the page the pin is allowed to take.
zhExcerpt: 五張和紙色 01–05 卡從堆疊上剝離、其餘遞補一格。拖曳垂直捲軸 bar 抽卡與回卡。難的不是那些 transform，而是釘住被允許吃掉多少版面。
stack: [gsap, scrolltrigger, motion]
cover: card-stack-3d-cover.webp
ogImage: card-stack-3d-og.webp
coverAlt: Five receding indigo card outlines on washi, the front card stamped with a large vermilion 02 seal, a tilted 01 card leaving above with an indigo arrow.
publishedAt: 2026-12-23T10:00:00.000Z
sourcePath: apps/web/components/home/PrincipleCardStack.tsx
status: published
---

A 3D card stack looks like a transform problem and turns out to be a budgeting problem. Five washi cards sit on a stage; as the stack advances, the top one peels away with a tilt and a forward push while the rest step up a slot. The math is short. The real question is who gets to drive `progress`: the page, a timed preview, or a control the reader can hold.


## Where this effect lives

This stage is the interactive 2D reduction of the five service-principle cards on the homepage (`/`). The full pinned scroll sequence lives on the homepage; this page gives you the vertical bar so you can peel and rewind by hand. For more making-of notes, browse the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: card-stack
caption: Drag the vertical scrollbar on the right of the stage down to peel cards away, and up to bring them back. On the wall, hovering the cover peels the first two cards at a steady pace. Under reduced motion the stack simply rests.
code: |
  /** Pin distance: 8 screens would hijack the reading column (specs/015). */
  const PIN_DISTANCE = 3
  ...
  end: `+=${PIN_DISTANCE * 100}%`,
  scrub: 1,
```

## How to play it

On this page the stage behaves like a browser scrollbar: drag the indigo bar on the right down to peel cards one by one, and drag it back up to return them. Arrow keys, `PageUp` / `PageDown`, `Home` and `End` also move the bar when it has focus. On the wall, hovering the cover peels the first two cards at a steady pace over three seconds. Every mode drives the same segment math, so what you feel here is exactly what the wall shows.

## A scrollbar is a budget

A `ScrollTrigger` with `pin: true` freezes the stage while the page keeps scrolling underneath. That is a good trade on a landing page, where the section is the content. The first draft pinned for `+=800%` - eight viewport heights to peel five cards, on a 900px window that is 7200px where the text does not advance at all. The full-width pinned version still caps that at three screens:

```ts
/** Pin distance: 8 screens would hijack the reading column (specs/015). */
const PIN_DISTANCE = 3
```

Inside a reading column, pinning is the wrong trade. The stage sits in a sticky side column, so `DemoStage` passes `pinned={false}` and the demo does not create a `ScrollTrigger` pin at all - a pin inside a sticky container fights the sticky. It also should not chase the pointer: an early version mapped `clientX` straight into `progress`, so the moment the mouse crossed the edge the stack jumped to the third card and the first two were already half gone.

What replaced it is a browser metaphor the reader already knows: a 1px indigo track on the right edge with a draggable indigo thumb. Dragging down peels cards one by one; dragging up brings them back. A vertical coordinate becomes the same 0..1 progress the pinned version used:

```ts
export function progressFromVertical(y: number, height: number): number {
  if (height <= 0) return 0
  return Math.min(Math.max(y / height, 0), 1)
}
```

There is no spring-back on `pointerleave`. The thumb stays where you left it, like a real scrollbar. The same `draw(progress)` renders both directions, so forward and reverse are exact mirrors.

## Scrub is already smooth

The original prompt also asked for Lenis. The reasoning sounds right - smooth scrolling makes scrubbed animation feel better - but when `scrub` is a number, `ScrollTrigger` already interpolates the progress over time instead of snapping to raw scroll:

```ts
scrub: 1,
```

That `1` means "catch up over about a second". Lenis on top smooths the scroll position once, then scrub smooths the progress again. Two smoothings in series do not feel twice as smooth; they feel laggy, and they cost a dependency, a `requestAnimationFrame` loop, and a class of bugs where the two disagree about where the page is.

## Hover is a timed preview

The wall has no scrollbar and no room for one. Its preview used to read pointer x as progress too, which meant hovering a cover card skipped straight to a half-peeled stack. Now `preview` ignores pointer position entirely and runs a steady timeline over the three-second budget:

```ts
export function previewProgress(elapsed: number, budgetMs: number): number {
  if (budgetMs <= 0) return 0
  return Math.min(Math.max(elapsed / budgetMs, 0), 1) * PREVIEW_MAX_PROGRESS
}
```

`PREVIEW_MAX_PROGRESS` is `0.45` - four segments into a five-card stack means the first card is off and the second is lifting, while cards 03 to 05 are still clearly stacked behind it. At the end of the budget the frame holds. Every hover starts from zero, and the wall's single-preview arbiter still enforces its three gates (hover, visibility, tab focus). What you see on the wall is the opening beat of what you can scrub by hand on the article page.

## Keep the math testable

The transforms are where a 3D stack goes subtly wrong: a card that jumps a pixel at a segment boundary, a stack that inverts at progress 1, a single-card case that divides by zero. None of that shows up in a glance.

So the arithmetic lives in its own module, free of GSAP and the DOM:

```ts
export function getSegment(progress: number, count: number): Segment {
  const totalSegments = Math.max(count - 1, 1)
  const segmentSize = 1 / totalSegments
  const p = Math.min(Math.max(progress, 0), 1)
  const activeCardIndex = Math.min(Math.floor(p / segmentSize), totalSegments - 1)
  ...
}
```

`getSegment`, `stackTransform`, `waitingTransform`, `backOut`, `interpolate`, `progressFromVertical`, `previewProgress` and `advanceProgress` are covered by twenty-four cases: the boundaries at 0, 0.25, 0.5, 0.75 and 1, clamping past both ends, the single-card case, the track and preview mappings, and this hand-off assertion:

```ts
it('matches the resting stack at the hand-off point, so no card jumps', () => {
  // depth 1 at t=1 lands exactly where depth 0 rests.
  expect(waitingTransform(1, 1)).toEqual(stackTransform(0))
})
```

If that ever fails, a card visibly jumps at every segment boundary - and silently, because the jump lasts one frame.

## Reduced motion has a first-frame trap

Under `prefers-reduced-motion` the demo shows a static staircase: no pin, no tween. The first version still created a pin, for an ordering reason. The hook returns `false` on the very first render, before it reads the media query in an effect, so the effect ran once as `reduced === false` and built the pin. By the time the hook corrected itself, the pin existed.

Two changes fixed it. The media query now includes the motion preference, so the pin branch cannot match when motion is reduced:

```ts
mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
```

And the reduced branch returns before any `matchMedia` is created:

```ts
// Reduced motion: one static staircase, no tween, no listeners.
if (reduced) {
  rest()
  return
}
```

The check that catches this is not "does it look still" but "does the DOM contain a `pin-spacer`" - `ScrollTrigger` wraps a pinned element in one, so its presence is a yes/no answer to "did we pin".

## The seal is the seventh place

Each card carries a vermilion square seal with its number, centred on the card face. Vermilion is hard-limited on this site to seven places, and this is the seventh, documented as `UX-029`. The cover freezes the instant card 01 leaves and 02 is exposed; the stage starts from 01 and counts 01–05 in the same vocabulary. Washi on vermilion is about 2.8:1 - below the 4.5:1 text threshold - so it can only be a graphic marking:

```tsx
<span
  role="img"
  aria-label={`${i + 1} / ${CARD_NUMBERS.length}`}
  className="number-seal ... flex h-16 w-16 items-center justify-center bg-vermilion font-mono text-2xl text-washi"
>
```

`role="img"` with an `aria-label` means a screen reader announces "1 / 5" instead of a stray number, and keeps the colour out of the text-contrast budget it would fail.

## How this was checked

A headless browser drove the real page rather than only dumping the DOM. On the wall, hovering the card showed all five numbered cards, peeled card 01 at a steady pace and left 02–05 stepping up behind it. On the article page, the right-hand indigo scrollbar dragged from `0` to `65` and back to `0` with the cards following in both directions. Four widths (375, 768, 1024, 1440) had no horizontal overflow, and forced reduced motion showed the static five-card stack with no listeners.

The lesson is the same one the first card-stack article reached from another angle: an interactive effect has a shape you cannot see by scrolling through it once. Sample it, and assert on the state you care about - here, whether the first frame is intact and whether every drag can be undone.

<!--:zh-TW-->

3D 卡片堆疊看起來是 transform 問題，最後發現是預算問題。五張和紙色卡放在舞台上，隨著堆疊推進，最上面一張帶著傾角與前推被剝離，其餘往上遞補一格。數學很短；真正要決定的是誰有資格推進 `progress`：頁面捲動、定時預覽，還是一條訪客能握住的控制項。


## 這個效果做在哪裡

本頁舞台是首頁（`/`）五張服務理念卡的 2D 互動濃縮版。完整的釘住捲動序列在首頁，而這裡給你一條垂直 bar，可以自己抽卡、回卡。更多實作說明可參考[靈感庫](/inspiration)。

```demo
mode: inline
inlineKey: card-stack
caption: 拖曳舞台右側的靛藍捲軸 bar 往下，卡片會一張張抽走；往上拖，卡片一張張回來。展牆上 hover 封面會均速抽走前兩張。reduced motion 下卡堆只是靜靜疊著。
code: |
  /** Pin distance: 8 screens would hijack the reading column (specs/015). */
  const PIN_DISTANCE = 3
  ...
  end: `+=${PIN_DISTANCE * 100}%`,
  scrub: 1,
```

這個 demo 真正有意思的地方不是那些 transform，而是它被允許佔用多少版面。閱讀欄裡的一個釘住區段是一份預算，而把預算花壞，就是把一個好看的特效變成綁架。

## 怎麼玩

這一頁的舞台像瀏覽器捲軸：拖曳右側的靛藍 bar 往下，卡片一張張抽走；往上拖，卡片一張張回來。聚焦時也可用方向鍵、`PageUp` / `PageDown`、`Home` 與 `End` 移動 bar。展牆上 hover 封面會在三秒內均速抽走前兩張。

## 捲軸 bar 是一種預算

`ScrollTrigger` 的 `pin: true` 會把舞台凍在原地，頁面則繼續在底下捲動。在首頁那種「這一區就是內容」的地方，這是一筆好交易。第一版釘住 `+=800%` - 八個視窗高去剝五張卡，以 900px 的視窗算就是 7200px，文字完全不會前進；全寬的釘住版本最後把預算壓到三個視窗：

```ts
/** Pin distance: 8 screens would hijack the reading column (specs/015). */
const PIN_DISTANCE = 3
```

但放進閱讀欄就不是了。舞台在 sticky 側欄裡，`DemoStage` 傳的是 `pinned={false}`，所以這個 demo **根本不建立 `ScrollTrigger` 的 pin** —— sticky 容器裡再 pin 會互相打架。它也不該追著游標跑：早期的版本把 `clientX` 直接映射成 `progress`，滑鼠一越過邊界，卡堆就跳到第三張，前兩張早就飛走一半了。

取而代之的是訪客本來就熟悉的瀏覽器隱喻：右側一條 1px 靛藍軌道，配一塊可拖曳的靛藍拇指。往下拖一張張抽卡，往上拖一張張回來。垂直座標換算成和釘住版一樣的 0..1 進度：

```ts
export function progressFromVertical(y: number, height: number): number {
  if (height <= 0) return 0
  return Math.min(Math.max(y / height, 0), 1)
}
```

`pointerleave` 不回彈，拇指停在你放開的位置，就像真的捲軸。正反兩個方向共用同一個 `draw(progress)`，所以抽走與回來完全對稱。

## Hover 是定時預覽

展牆上沒有捲軸，也放不下捲軸。它的預覽從前也拿游標 x 當進度，結果一 hover 封面就跳到剝了一半的卡堆。現在 `preview` 完全不聽游標位置，而是在三秒預算內跑一條均速時間軸：

```ts
export function previewProgress(elapsed: number, budgetMs: number): number {
  if (budgetMs <= 0) return 0
  return Math.min(Math.max(elapsed / budgetMs, 0), 1) * PREVIEW_MAX_PROGRESS
}
```

`PREVIEW_MAX_PROGRESS` 是 `0.45` —— 五張卡四段進度裡走約 1.8 段：第一張已抽走、第二張正在抬起，03–05 仍清楚疊在後面。時間到就停在那格；每次重新 hover 從 0 開始。展牆的單一預覽仲裁仍舊把關三道 gate（hover、是否在視窗內、分頁是否可見）。你在展牆看到的是文章舞台開頭的那一拍，只不過在文章裡可以自己拖著來回玩。

## 把數學留在可測的地方

## scrub 本身就是平滑

原本的提示詞還要求加 Lenis。聽起來有道理 - 平滑捲動會讓 scrub 的動畫更順 - 但當 `scrub` 是數字時，`ScrollTrigger` 已經會隨時間把進度插值過去，而不是緊貼原始捲動位置：

```ts
scrub: 1,
```

那個 `1` 的意思是「用大約一秒追上」。在它之上再加 Lenis，等於捲動位置先被平滑一次，動畫進度又被平滑一次。兩層平滑疊起來不會變兩倍順，只會變遲滯，還多一個依賴、一個 `requestAnimationFrame` 迴圈，以及一整類「兩者對頁面位置意見不一致」的 bug。

## 把數學留在可測的地方

3D 卡堆最容易在細節出錯的就是 transform：區段邊界跳一像素、進度 1 時整個翻轉、單張卡除以零。這些都不會在看一眼時出現。

所以算式自成一模組，不碰 GSAP 也不碰 DOM：

```ts
export function getSegment(progress: number, count: number): Segment {
  const totalSegments = Math.max(count - 1, 1)
  const segmentSize = 1 / totalSegments
  const p = Math.min(Math.max(progress, 0), 1)
  const activeCardIndex = Math.min(Math.floor(p / segmentSize), totalSegments - 1)
  ...
}
```

二十四個案例涵蓋 0、0.25、0.5、0.75、1 的邊界、兩端 clamp、單張卡、垂直與預覽映射（軌道頂／底、越界 clamp、高度為零，以及預覽在 0／一半／預算到點／超時），以及下面這條交接斷言：

```ts
it('matches the resting stack at the hand-off point, so no card jumps', () => {
  // depth 1 at t=1 lands exactly where depth 0 rests.
  expect(waitingTransform(1, 1)).toEqual(stackTransform(0))
})
```

它哪天失敗了，就是每張卡在每個邊界跳一下 - 而且在瀏覽器裡是無聲的，因為那一跳只發生在一幀。

## reduced-motion 有一個第一幀陷阱

在 `prefers-reduced-motion` 下，demo 顯示靜態階梯：不釘住、不 tween。第一版仍然建立了 pin，原因是順序。hook 在第一次渲染時回傳 `false`，因為它還沒在 effect 裡讀到 media query，於是 effect 用 `reduced === false` 跑了一次並建立 pin。等 hook 自我修正時，pin 已經在了。

兩個改動解決它。media query 現在包含動態偏好本身：

```ts
mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
```

而 reduced 分支在任何 `matchMedia` 之前就回傳：

```ts
// Reduced motion: one static staircase, no tween, no listeners.
if (reduced) {
  rest()
  return
}
```

抓這個問題的檢查不是「看起來有沒有停住」，而是「DOM 裡有沒有 `pin-spacer`」- `ScrollTrigger` 會把釘住的元素包進一個，所以它的存在與否就是「我們到底有沒有釘住」的是非題。

## 朱印是第七處

每張卡正中央有一枚朱色方印，帶著它的編號。朱色在本站被硬性限制在七個地方，這是第七處，記為 `UX-029`。封面定格在 01 抽離、02 露出的那一瞬間；舞台則從 01 開始，比照封面數出 01–05。和紙色壓朱色約 2.8:1 - 低於文字的 4.5:1 - 所以只能當圖形標記：

```tsx
<span
  role="img"
  aria-label={`${i + 1} / ${CARD_NUMBERS.length}`}
  className="number-seal ... flex h-16 w-16 items-center justify-center bg-vermilion font-mono text-2xl text-washi"
>
```

`role="img"` 加上 `aria-label` 讓螢幕閱讀器唸出「1 / 5」，而不是一個孤零零的數字，也讓這個顏色不被算進它本來會不及格的文字對比預算。

## 怎麼確認的

一個 headless 瀏覽器實際操作了頁面，不只是倒出 DOM：展牆 hover 時五張編號卡全在，01 均速剝離、02–05 往上遞補；文章舞台右側的靛藍捲軸 bar 從 `0` 拖到 `65` 再拖回 `0`，卡片雙向跟著走。375、768、1024、1440 四種寬度都沒有水平溢出；強制 reduced motion 時顯示靜態五張卡堆疊、不建立 listeners。

這和第一篇卡堆文章是同一個教訓、不同的角度：互動效果有一個你親手玩一次才看得到的形狀。去取樣它，並斷言在你真正在意的狀態上 —— 這裡是「第一幀有沒有五張卡」以及「每一次拖曳能不能回得去」。
