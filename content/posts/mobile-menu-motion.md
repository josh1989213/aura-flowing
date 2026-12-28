---
title: The menu that bleeds out of a mask
zhTitle: 從遮罩裡滲出來的選單
slug: mobile-menu-motion
zhSlug: 行動選單的墨與遮罩
excerpt: One backdrop-filter bug, one verb, and a stagger you can actually see.
zhExcerpt: 一個 backdrop-filter 的 bug、一個動詞，還有一段看得見的 stagger。
category: notes
tags: [gsap, css, motion]
cover: mobile-menu-motion-cover.webp
ogImage: mobile-menu-motion-og.webp
coverAlt: Ragged indigo ink strokes forming a hamburger menu on washi paper, a vermilion AF seal at the lower right.
publishedAt: 2026-12-20T21:00:00.000Z
sourcePath: apps/web/components/layout/Nav.tsx
status: published
---

The mobile menu looked broken before any animation existed. Text sat on top of the page, half of it unreadable, as if the panel had no background at all. It had one. That was the clue that the problem was not styling.


## Where this effect lives

The mobile menu and its ink-mask transition live in the site header across every page. Open the site at a narrow width (375px) and tap the menu button to watch the same panel described here. Want to know how it is made? Browse the [inspiration library](/inspiration).

## It was never a motion problem

The panel was `fixed inset-0 top-16` with a solid ink background. It should have covered the screen below the nav bar. Instead it was a thin strip, and its content spilled out over the page.

The header above it carries a blur:

```tsx
<header style={{ backdropFilter: 'blur(8px)' }}>
```

Per the CSS Filter Effects spec, an element with a non-`none` `filter` or `backdrop-filter` becomes the **containing block** for `position: fixed` descendants. The panel was not fixed to the viewport. It was fixed to a 64px-tall header.

The fix is structural, not visual: render the panel through a portal, outside the blurred element.

```tsx
createPortal(<div role="dialog" ... />, document.body)
```

Only after that did the panel actually cover the screen and the text become readable.

## Pick the verb before the tween

This site allows exactly two motion verbs. Every animation has to declare one.

| | permeate (滲) | current (流) |
|---|---|---|
| Meaning | ink soaking into paper: no direction, density first | water past a stone: direction and inertia |
| Used for | text masks, fades, card sweeps | parallax, magnetic cursor, page transitions |

A menu opening is not water moving. Nothing is being dragged or scrubbed. It is ink arriving on a surface, so the menu is `permeate`, declared on the panel as `data-motion="permeate"`.

Naming the verb first removes most of the choices. No scroll-driven reveal, no elastic bounce. Fade and rise, density leading.

## Why the mask makes it visible

The first version animated each link with a 16px shift and a fade. It was technically correct and visually invisible: 16px over 0.6s reads as "it appeared", not as motion.

The second version wraps each label in an overflow-hidden frame and animates the label inside it by percentage:

```tsx
<span className="block overflow-hidden">
  <span data-menu-item className="block">01 Work</span>
</span>
```

```ts
gsap.timeline()
  .fromTo(panel, { opacity: 0 }, { opacity: 1, duration: MOTION.enter, ease: 'expo.out' })
  .fromTo(items, { yPercent: 100 }, {
    yPercent: 0,
    duration: MOTION.enter,
    ease: 'expo.out',
    stagger: 0.06,
  }, '-=0.4')
```

`yPercent: 100` moves the label by its own height, so it starts exactly below the mask's edge and rises into view. The text is revealed rather than nudged. The same effect that powers editorial headline reveals, at menu scale.

The stagger went from `0.04` to `0.06`. Small change, large perceptual difference: at 0.04 the four links read as one block; at 0.06 each one lands separately, which is what makes the sequence legible.

## The constants are the design

The timing is not tuned by eye. It comes from the motion spec:

```ts
enter: 0.6,   // 400-700ms
exit: 0.25,   // 200-300ms, always faster than enter
shift: 16,    // 8-24px
stagger: 0.04,
```

The exit rule is the one people skip: closing is always faster than opening. A slow exit feels unresponsive, because by the time you press close you have already decided. The panel fades out in 0.25s with `power1.in`, while the entrance takes 0.6s with `expo.out`. Fast out, slow in.

Only `opacity` and `transform` are animated. Nothing moves the layout. [The scroll article](/blog/scroll-driven-motion) is the long version of why that matters.

## Translucent, but not blurred

The obvious next request was a frosted-glass background: dim the page, blur it, float the menu on top.

The page is dimmed (`bg-sumi-900/85`) but not blurred. `backdrop-filter` is permitted in exactly two places: the navigation bar and the demo toolbar, both floating layers. A menu is a third layer, and the design system says no. Depth here comes from lightness, not from glass. The page still shows through, just darker, and that is enough to read the menu.

## Degrading is the same language, one act fewer

Under `prefers-reduced-motion: reduce` the timeline never runs. The panel is simply there.

That is not a compromise path bolted on afterwards. The mask reveal, the fade, the stagger, the exit: all of it is decoration on top of one thing, a panel that covers the screen and can be closed three ways (link, Escape, trigger). Reduced motion keeps that one thing and drops the decoration. One fallback, not two.

<!--:zh-TW-->

行動選單在還沒有任何動畫之前就看起來壞掉了。文字疊在頁面上，一半讀不到，像是面板根本沒有背景。它有。這正是線索：問題不在樣式。


## 這個效果做在哪裡

行動選單與墨色遮罩轉場在全站每一頁的導覽列都有它。把網站寬度縮到 375px、點選選單按鈕，就能親自操作本文提到的同一個面板。想知道怎麼做？可以參考[靈感庫](/inspiration)。

## 這從來不是動效問題

面板是 `fixed inset-0 top-16`，有實心的墨色背景。它應該蓋住導覽列以下的整個畫面，實際上卻是一條細長條，內容溢出到頁面上。

上面的 header 帶著模糊：

```tsx
<header style={{ backdropFilter: 'blur(8px)' }}>
```

依 CSS Filter Effects 規格，`filter` 或 `backdrop-filter` 非 `none` 的元素會成為 `position: fixed` 後代的 **containing block**。面板不是固定在視窗上，而是固定在一個 64px 高的 header 上。

修法是結構性的，不是視覺性的：用 portal 把面板渲染到模糊元素之外。

```tsx
createPortal(<div role="dialog" ... />, document.body)
```

之後面板才真的蓋住畫面，文字才變得可讀。

## 先選動詞，再寫 tween

這個網站只允許兩個動詞，每個動效都必須宣告其中一個。

| | 滲 permeate | 流 current |
|---|---|---|
| 語意 | 墨滴進紙：無方向，濃度先起 | 水流過石：有方向、有慣性 |
| 用在 | 文字遮罩、淡入、卡片掃光 | 視差、磁吸游標、頁面轉場 |

選單開啟不是水在移動。沒有任何東西被拖曳或 scrub。它是墨落到一個表面上，所以選單是 `permeate`，在面板上宣告為 `data-motion="permeate"`。

先命名動詞就刪掉了大半選項：沒有捲動觸發、沒有彈性回彈。只有淡入與上浮，濃度先行。

## 遮罩才是看得見的原因

第一版用 16px 位移加淡入。技術上正確，視覺上卻看不見：16px 在 0.6 秒內讀起來是「它出現了」，不是「它在動」。

第二版把每個標籤包進 `overflow-hidden` 的外框，用百分比動內層：

```tsx
<span className="block overflow-hidden">
  <span data-menu-item className="block">01 Work</span>
</span>
```

```ts
gsap.timeline()
  .fromTo(panel, { opacity: 0 }, { opacity: 1, duration: MOTION.enter, ease: 'expo.out' })
  .fromTo(items, { yPercent: 100 }, {
    yPercent: 0,
    duration: MOTION.enter,
    ease: 'expo.out',
    stagger: 0.06,
  }, '-=0.4')
```

`yPercent: 100` 以標籤自身的高度位移，所以它剛好從遮罩下緣之外開始，往上進場。字是被「揭示」，不是被推一下。同一招也用在雜誌標題的揭幕，只是縮到選單的尺度。

stagger 從 `0.04` 改成 `0.06`。小改動，大的感知差異：0.04 時四個連結像一個整塊，0.06 時每一個分別落下，序列才看得出來。

## 常數就是設計

時間不是憑眼睛調的，來自動效規格：

```ts
enter: 0.6,   // 400-700ms
exit: 0.25,   // 200-300ms，永遠比進場快
shift: 16,    // 8-24px
stagger: 0.04,
```

最容易漏的是離場規則：關閉永遠比開啟快。慢的離場感覺遲鈍，因為按下關閉時您已經決定了。面板以 `power1.in` 在 0.25 秒淡出，進場則用 `expo.out` 花 0.6 秒。快出，慢進。

只動 `opacity` 與 `transform`，版面完全不重排。[滾動動效那篇](/zh-TW/blog/滾動動效) 是這件事的長版解釋。

## 半透明，但不模糊

下一個很自然的需求是毛玻璃：把頁面壓暗、模糊，選單浮在上面。

頁面壓暗了（`bg-sumi-900/85`），但沒有模糊。`backdrop-filter` 只允許出現在兩個地方：導覽列與 demo 工具列，兩者都是浮層。選單是第三層，設計系統說不行。這裡的深度來自明度差，不是玻璃。頁面還是透得出來，只是更暗，而這已經足夠讀選單。

## 降級是同一種語言，少一幕

`prefers-reduced-motion: reduce` 時 timeline 根本不執行，面板就直接在那裡。

這不是事後補上的妥協路徑。遮罩揭示、淡入、stagger、離場，全部都是裝飾，底下的一件東西是：一個蓋住畫面的面板，可以用三種方式關閉（連結、Escape、觸發鈕）。reduced motion 保留那件事，只拿掉裝飾。一條降級路徑，不是兩條。
