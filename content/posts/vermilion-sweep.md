---
title: The vermilion sweep
zhTitle: 朱色光掃
slug: vermilion-sweep
zhSlug: 朱色光掃
excerpt: One 20% light, two layers, and why the seal colour belongs on the moment a button is seen.
zhExcerpt: 一道 20% 的光、兩層漸層，以及為什麼印章的顏色該用在按鈕被看見的那一瞬間。
category: process
tags: [gsap, motion, design]
cover: vermilion-sweep-cover.webp
ogImage: vermilion-sweep-og.webp
coverAlt: A dark panel framed in indigo on washi, a two-layer vermilion band crossing it at 105 degrees, a vermilion AF seal at the lower right.
publishedAt: 2026-12-20T10:00:00.000Z
sourcePath: apps/web/components/ui/ProjectCard.tsx
status: published
---

Cards on this site have swept a vermilion light across their thumbnails since early on. It was always a hover detail, never a rule. When the blog cards and the home CTA got their own animated buttons, the question was whether that same light belonged on them too - and the answer turned out to be yes, but only under conditions strict enough to be worth writing down.


## Where this effect lives

Hover any card on [/works](/works) to see the vermilion sweep across its thumbnail; the same restrained treatment appears on the blog cards. This article records the conditions that keep the sweep within the design system's vermilion whitelist. Want to know how it is made? Browse the [inspiration library](/inspiration).

## Why a light sweep at all

The card sweep was never decoration for its own sake. It marks the one moment a card changes state - the instant the pointer says "this one" - with a colour that appears nowhere else at rest. The design system already treats vermilion as an exception: it is the seal colour, and a seal is not part of the page, it is stamped on it. A light that crosses and disappears reads the same way. It does not colour the button; it visits it.

So the sweep is not "add a glow". It is the existing exception language, applied to one more event: a button being seen.

## The constraint that shapes everything

Vermilion is capped. The design system allows it in a short, enumerated list of places and asks that its total area stay under 3% of any screen. A full-button vermilion fill would blow that budget instantly. A permanent tint would too.

The sweep survives because it is transient and thin: a band at 20% peak opacity that is gone within a third of a second. For most of its life it covers a small fraction of the button, and then it covers none. Area, not just colour, is what the rule is protecting - a light that passes satisfies it in a way a fill never could.

There is a second, harder rule: vermilion is not allowed on an indigo ground. The sweep's core is vermilion over an indigo fill, which is exactly the forbidden pair on paper. It is allowed here only because the light is decorative, aria-hidden, and never carries text - a documented exception rather than a loophole. The contrast rules exist so text stays readable; a light with no text in it cannot make anything less readable. [The scroll article](/blog/scroll-driven-motion) covers the transform-only rule the sweep also obeys.

## Two layers instead of one

The first version was a single band at 20%. It was correct and nearly invisible. On a dark button, a 20% warm band over indigo is a subtle shift, not an event.

The obvious fix - raise the opacity - was not available. 20% is the documented peak for this light, and raising it would mean rewriting the whitelist to say something less true. Instead the same peak was spent twice: a narrow core at 20% sitting inside a wide halo at 10%.

```css
.action-hover-sweep {
  background:
    linear-gradient(105deg, transparent 38%, color-mix(in srgb, var(--vermilion) 20%, transparent) 50%, transparent 62%),
    linear-gradient(105deg, transparent 18%, color-mix(in srgb, var(--vermilion) 10%, transparent) 50%, transparent 82%);
  transform: translateX(-100%);
}
```

The peak is unchanged; the area that reads as "warm" is much larger. A bright edge inside a soft one is how light actually falls, so it also looks more like light and less like a moving rectangle.

## Slower without getting longer

The second complaint was speed: 300ms felt like a blink. The micro-interaction budget caps hover feedback at 300ms, so the duration could not grow.

What changed was the easing, from a linear-ish default to `power1.out`. Most of the travel happens early and the tail decelerates, so the eye has time to register the band at the far edge before it fades. Perceived duration went up while the measured duration stayed at the cap. That is the general trick with a fixed budget: spend it on a curve, not on more milliseconds.

The fade is separate from the travel. The band crosses to 100% and only then fades to zero over 120ms, so it never appears to stop halfway.

## The bug that taught the most

For a while the light stopped dead in the centre of the button. The CSS parked it at `translateX(-100%)`; GSAP parsed that matrix into a pixel value, `x: -154px`. The animation then asked for `xPercent` from -100 to 100 on top of that pixel offset, so it ended at `-154px + 100%` - the centre, not the right edge.

The fix is one line: clear `x` once before animating, so only the percentage remains.

```tsx
if (light) gsap.set(light, { x: 0, xPercent: -100, opacity: 1 })
```

The lesson is not about GSAP specifically. It is that `transform` is not one property - a matrix is a sum of terms, and mixing a CSS-authored one with a JS-authored one silently adds them. When an element "stops in the middle", the first question is always what the starting transform actually was, not what the animation asked for.

## What stays still

Under `prefers-reduced-motion: reduce` no tween is created at all. The button renders in its final state, the light never appears, and there is nothing to tear down. Hover handlers are also bound only under `(hover: hover)`, so a touch device never keeps a stuck hover state after a tap.

Both rules are the same idea: the effect is allowed to be absent, and the component is written so its absence is a valid state rather than a broken one.

## The cost of the whitelist

Adding a sixth vermilion place meant editing three documents that must agree - the visual spec, the decision log, and the token gate that enforces them - and then proving the gate still bites. A gate that has only ever been run on compliant code is not known to work; it is known not to have complained.

The probe was a deliberately unnamed vermilion gradient: the gate failed with a scope violation and a non-zero exit, and renaming the class back made it pass. That two-minute check is what turns "the whitelist is enforced" from a claim into a fact.

A light sweep is a small thing. It needed a colour exception with a reason, an opacity budget spent on shape instead of intensity, an easing curve instead of more time, a transform bug that only a matrix explains, and a negative test before the rule could be trusted. None of that is visible in the final 300ms - which is the point.

<!--:zh-TW-->

本站的卡片從很早以前就會在縮圖上掃過一道朱色光。它一直是 hover 的小細節，不是規則。當部落格卡片與首頁 CTA 有了自己的動效按鈕，問題就是：同一道光該不該也放上去？答案是該，但條件嚴格到值得寫下來。


## 這個效果做在哪裡

到 [/works](/works) 懸停任一張作品卡，就能看到朱色光掃過縮圖；部落格卡片也用了同一套克制處理。本文記錄的是讓這道光不越過設計系統朱色白名單的條件。想知道怎麼做？可以參考[靈感庫](/inspiration)。

## 為什麼是光掃

卡片上的光掃從來不是為裝飾而裝飾。它標記卡片改變狀態的那一瞬——游標說「就是這張」的那一刻——用的是一個靜止時全站不存在的顏色。設計系統本來就把朱色當成例外：它是印章的顏色，而印章不屬於頁面，是蓋在頁面上的。一道掠過就消失的光讀起來一樣：它不把按鈕染色，只是拜訪它一次。

所以光掃不是「加個光暈」，而是既有的例外語彙，多用在一件事上：按鈕被看見。

## 決定一切的限制

朱色是有上限的。設計系統只允許它出現在一份列舉出來的短清單裡，並要求它在任何畫面上的總面積低於 3%。整顆按鈕填朱色會瞬間超支，常駐的淡朱色也一樣。

光掃能存活，是因為它短暫而細薄：峰值 20% 的光帶，三分之一秒內就消失。它存在的大部分時間只覆蓋按鈕的一小部分，然後覆蓋零。這條規則保護的是面積，不只是顏色——一道經過的光滿足了它，而填色永遠做不到。

還有第二條更硬的規則：朱色不可壓藍底。光掃的核心正是朱色疊在靛藍填色上，紙面上就是被禁的組合。它之所以被允許，只因為這道光純屬裝飾、aria-hidden、且從不承載文字——這是有紀錄的例外，不是漏洞。對比規則存在的目的是讓文字保持可讀；一道沒有文字的光，不可能讓任何東西變得更難讀。[滾動動效那篇](/zh-TW/blog/滾動動效) 講了光掃同樣遵守的「只動 transform」規則。

## 兩層，不是一層

第一版是單層 20% 光帶。它正確，但幾乎看不見。在暗色按鈕上，20% 的暖色帶壓在靛藍上只是細微的偏移，不算事件。

最直覺的修法——提高透明度——不能用。20% 是這道光有紀錄的峰值，提高它等於要改寫白名單成一句比較不真的話。於是把同一個峰值花兩次：20% 的窄核心，坐在 10% 的寬光暈裡。

```css
.action-hover-sweep {
  background:
    linear-gradient(105deg, transparent 38%, color-mix(in srgb, var(--vermilion) 20%, transparent) 50%, transparent 62%),
    linear-gradient(105deg, transparent 18%, color-mix(in srgb, var(--vermilion) 10%, transparent) 50%, transparent 82%);
  transform: translateX(-100%);
}
```

峰值沒變，讀起來「暖」的面積大得多。亮邊落在柔邊裡，正是光實際落下的樣子，所以它看起來也更像光、不像一個移動的矩形。

## 變慢，但不變長

第二個抱怨是速度：300ms 像眨一下眼。微互動預算把 hover 回饋上限訂在 300ms，所以時長不能再長。

變的是 easing，從接近線性的預設改成 `power1.out`。大部分位移發生在前段，尾巴減速，於是眼睛有時間在光帶抵達遠端時看清它、再讓它淡出。感知時長變長，實測時長仍在上限。面對固定預算的一般技巧就是這樣：把它花在曲線上，而不是更多毫秒。

淡出與位移是分開的。光帶先走到 100%，之後才花 120ms 淡到零，所以它永遠不會看起來停在中途。

## 教最多的一隻 bug

有一陣子光停在按鈕正中央。CSS 把它停在 `translateX(-100%)`，GSAP 把這個矩陣解析成像素值 `x: -154px`。接著動畫在這個像素偏移之上要求 `xPercent` 從 -100 到 100，於是終點是 `-154px + 100%`——正中間，不是右緣。

修正只有一行：動畫前先清掉 `x`，只留百分比。

```tsx
if (light) gsap.set(light, { x: 0, xPercent: -100, opacity: 1 })
```

教訓不專屬於 GSAP。教訓是 `transform` 不是單一屬性——矩陣是多項之和，把 CSS 寫的一項與 JS 寫的一項混在一起，它們會默默相加。當元素「停在中間」，第一個問題永遠是：起始的 transform 實際是什麼，而不是動畫要求了什麼。

## 不動的部分

在 `prefers-reduced-motion: reduce` 下，完全不會建立 tween。按鈕以最終狀態呈現，光從不出現，也沒有東西需要拆。hover 監聽也只綁在 `(hover: hover)` 之下，所以觸控裝置點擊後不會留下卡住的 hover 狀態。

兩條規則其實是同一個想法：這個效果被允許不存在，而元件被寫成「不存在」是一個合法狀態，不是壞掉的狀態。

## 白名單的代價

新增第六處朱色，代表要改三份必須彼此一致的文件——視覺規格、決策紀錄、以及執行它們的 token gate——然後證明 gate 還會咬人。一個只在合規程式碼上跑過的 gate，不能說它能用，只能說它還沒抱怨過。

探針是一段故意沒取名的朱色漸層：gate 以 scope 違規與非零 exit 失敗，把 class 名字改回來就通過。那兩分鐘的檢查，才把「白名單有被執行」從一句宣稱變成事實。

一道光掃是小事。它需要一個有理由的顏色例外、一份花在形狀而非強度上的透明度預算、一條取代時間的 easing 曲線、一隻只有矩陣能解釋的 transform bug，以及在信任規則前的一次負向測試。這些在最後那 300ms 裡全都看不見——而那正是重點。
