---
title: Scroll-driven motion that stays at 60fps
zhTitle: 維持 60fps 的滾動動效
slug: scroll-driven-motion
zhSlug: 滾動動效
excerpt: Why ScrollTrigger beats scroll listeners, and how to keep the animation budget under control.
zhExcerpt: 為什麼 ScrollTrigger 勝過 scroll 事件監聽，以及如何控制動效預算。
category: notes
tags: [gsap, performance]
cover: scroll-driven-motion-cover.webp
ogImage: scroll-driven-motion-og.webp
coverAlt: Long horizontal indigo ink streaks on washi paper, a vermilion AF seal at the lower left.
publishedAt: 2026-12-18T10:00:00.000Z
sourcePath: apps/web/components/motion/MotionProvider.tsx
status: published
---

A scroll listener that reads layout on every event and writes `top`/`left` will always lose. The browser has to recalculate style and layout for every frame you touch, and the work happens on the main thread.


## Where this effect lives

This is the site-wide motion foundation, not a single demo: it registers GSAP + ScrollTrigger, caps concurrent animations at two per viewport, and disables motion under `prefers-reduced-motion`. You feel it on every scroll-driven section of the homepage (`/`) and on the service-principle cards. Want to know how it is made? Browse the [inspiration library](/inspiration).

The fix is not a faster listener. It is to stop listening for cheap reads and let the animation library batch them.

## Read once, write on transform

- Cache the geometry you need (`getBoundingClientRect`) when the layout changes, not per event
- Only animate `transform` and `opacity`, which the compositor can handle without layout
- Keep at most two animated elements per viewport

## Let ScrollTrigger do the scheduling

ScrollTrigger already coalesces scroll events into a single update per frame, and it knows when a section is off-screen. Pinning and scrubbing then become declarative instead of hand-rolled math. [The 1px line article](/blog/process-line-draw) is a worked example of `scrub` with damping.

> Measure before you optimize. A scroll listener that writes layout properties will always lose to one that only touches transform.

<!--:zh-TW-->

一個在每個事件裡讀 layout、再寫 `top`/`left` 的 scroll 監聽器一定會輸。您每碰一次，瀏覽器就得重算 style 與 layout，而且全在主執行緒上。


## 這個效果做在哪裡

這是全站共用的動效基礎，不是單一展示：它註冊 GSAP + ScrollTrigger、把每個視窗的動畫上限壓在兩個，並在 `prefers-reduced-motion` 下停用。首頁（`/`）每個隨捲動推進的區塊與服務理念卡牌都跑在它上面。想知道怎麼做？可以參考[靈感庫](/inspiration)。

解法不是寫更快的監聽器，而是把便宜的讀取省下來，交給動效函式庫批次處理。

## 只讀一次，只寫 transform

- 在 layout 變化時（而不是每個事件）快取需要的幾何資訊（`getBoundingClientRect`）
- 只動 `transform` 與 `opacity`，合成器可以處理，不觸發 layout
- 每個視窗最多兩個動畫元素

## 交給 ScrollTrigger 排程

ScrollTrigger 已經把 scroll 事件合併成每幀一次更新，而且知道區段何時離開畫面。釘住與 scrub 因此變成宣告式，而不用手算。[1px 線那篇](/zh-TW/blog/合作流程的線) 是 `scrub` 加阻尼的實例。

> 先量測再優化。會寫 layout 屬性的 scroll 監聽器，永遠輸給只碰 transform 的那個。
