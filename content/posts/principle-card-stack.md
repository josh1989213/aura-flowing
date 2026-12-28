---
title: A card stack that took three passes to get right
zhTitle: 三次修正才定案的卡牌堆疊
slug: principle-card-stack
zhSlug: 服務理念卡牌
excerpt: Five cards flip over a pinned ink scene. The first version was unreadable, the second was empty, the third was too fast. Each fix came from measuring, not looking.
zhExcerpt: 五張卡在釘住的墨景上翻開。第一版讀不了，第二版很空，第三版太快。每次修正都是量測推翻直覺。
category: process
tags: [gsap, scrolltrigger, motion]
cover: principle-card-stack-cover.webp
ogImage: principle-card-stack-og.webp
coverAlt: Offset indigo card outlines stacked on washi paper, the top card ruled and a vermilion AF seal at the lower right.
publishedAt: 2026-12-22T11:00:00.000Z
sourcePath: apps/web/components/home/PrincipleCardStack.tsx
status: published
---

The 01 section on the home page has five characters - ink, indigo, flow, space, seep - and each one has a paragraph behind it. The brief was to turn all ten into a stack of cards that flips open as you scroll, so the section reads as one story instead of a wall of text.

It took three passes. The first version had the structure right and was unreadable. The second was readable and looked empty. The third was readable, full, and too fast to read. What made the difference each time was measuring the rendered page instead of trusting what the code seemed to say.


## Where this effect lives

The card stack is the 01 service-principle section on the homepage (`/`). You can also peel the same five cards by hand on [the Card Stack 3D inspiration entry](/inspiration/card-stack-3d). This article records the three measurement passes that shaped the live component; if you want to know how it is made, start with that inspiration note or the [inspiration library](/inspiration).

## Why pin and scrub

A pinned section trades one thing for another: you give up the reader's free scrolling for a fixed stage, and in return the animation can run at the reader's pace. The alternative - a discrete trigger per card - turns the section into a slideshow, and a slideshow on a scroll gesture feels broken, because a small wheel movement can skip a whole card.

So the stack uses `ScrollTrigger` with `pin: true` and a scrubbed timeline. Two viewport heights of scroll drive five flips, and scrolling back reverses every tween for free. This is the one place on the site where pinning is allowed, documented as `UX-027` in the design decisions, and it is skipped entirely below 1024px and under `prefers-reduced-motion`.

## Pass one: the frames and the words

The first version lowered each card's `opacity` by depth - 1, 0.88, 0.76, and so on - to suggest a stack receding into the page. It looked fine in isolation. With real copy it was a mess: five paragraphs at five opacities, all overlapping, none of them legible.

The fix was to stop treating the card as one thing. A card is a frame and a body:

- The frame keeps `opacity: 1` at every depth. Its 1px border is what makes the stack visible - you see the next card's edge behind this one.
- The body is a separate layer, and only depth 0 is at `opacity: 1`. Everything below is `0`.

The card backgrounds stay fully transparent, which matters because there is a three.js ink scene behind the stack. Any fill would hide it; with only hairlines and text, the ink flows through the empty parts of every card.

The text handoff sits on the same timeline as the flip, so the outgoing copy fades over 0.2s as the card turns and the next one fades in behind it.

## Pass two: the layout was mostly margins

With one readable card the emptiness became obvious. A fixed 22rem card, content aligned to the top, three columns each starting their own paragraph - the right column was short and the rest was air.

The compact version changes three things:

- The card's height comes from its content, and the row is vertically centred.
- The character gets its own column at 56px, with the index above it in mono.
- A 1px vertical rule separates the character from the copy, which is now a `quality` label over a `detail` paragraph capped at 46 characters.

That rule is doing more than decoration. It gives the eye a spine to follow from the single large glyph to the small text, and it makes the card read as one composed page rather than four blocks that happen to share a border.

## Pass three: fast scroll skipped the reading

The last problem was pacing. Five flips spread over two viewport heights gives each card roughly 360px of scroll. A single flick moves 3000px. At that speed a card's copy is on screen for a tenth of a second.

Two changes fixed it.

**Hold.** Each card's slot is mostly still: the flip only occupies the last third, and the card sits face up and readable for the rest. The copy fades just before the flip begins, not during it.

```ts
tl.to(card, { ...FLIP[i], scale: 0.85, duration: 0.35, ease: 'power1.inOut' }, i + 0.65)
tl.to(content, { opacity: 0, duration: 0.15, ease: 'power1.out' }, i + 0.6)
```

**Snap.** The timeline snaps to a set of progress points, so a fast flick always lands on a card face instead of halfway through a rotation.

The first snap implementation had a subtle bug worth writing down: the snap points were evenly spaced, which put them exactly where a flip starts. A flick would settle on a card rotated 70 degrees, mid-turn, its text already faded. The rendered matrix gave it away - a `matrix3d` where a settled card should be a plain 2D `matrix`. The snap points now target the middle of each hold instead.

## The last card stays

Even with the pacing fixed, the tail of the section was wasted. After the fifth flip every card had been pushed back to the bottom of the stack with its text hidden, and the remaining scroll showed nothing but empty frames.

Now only the first four cards flip. The fifth - seep - is pulled to depth 0, full size, and stays there until the pin releases, breathing by two percent. The section ends on a card instead of on nothing, and the last word is the one left on screen.

## How this was checked

Not by eye alone. A headless Chrome session drove the page over the DevTools protocol, scrolled to fixed offsets, and read `getComputedStyle` for each card's opacity and transform matrix. That is how both the half-flip snap and the empty gap between crossfades were caught - neither is obvious in a quick look, and both are plain in the numbers.

Reduced motion skips all of it: `gsap.matchMedia` never creates the timeline, and the cards fall back to a plain list where all five are readable.

> The lesson is not "test your animations". It is that a scrubbed timeline has a shape you cannot see by scrolling once. You have to sample it.

<!--:zh-TW-->

首頁 01 區有五個字 - 墨、藍、流、間、滲 - 每個字後面都有一段話。要做到的是把這十樣東西變成一疊隨捲動翻開的卡牌，讓整區讀起來是一個故事，而不是一面文字牆。

一共修了三次。第一版結構對了、但讀不了；第二版能讀了、但很空；第三版能讀、內容也滿了，卻快到讀不完。每次真正讓事情往前走的，都是去量測實際渲染出來的頁面，而不是相信程式碼看起來的樣子。


## 這個效果做在哪裡

卡牌堆疊是首頁（`/`）01 服務理念區塊。你也可以在[卡片堆疊 3D 靈感條目](/inspiration/卡片堆疊3D)手動抽這五張卡。本文記錄的是塑造這個上線元件的三次量測修正；想知道怎麼做，可以從該靈感條目或[靈感庫](/inspiration)開始。

## 為什麼用釘住加 scrub

釘住的區段是一種交換：你交出訪客自由捲動的權利，換到一個固定的舞台，而動畫可以跟著訪客的節奏跑。另一種做法是每張卡一個離散觸發點，那會讓整區變成簡報；而在捲動手勢上做簡報會讓人覺得壞掉了，因為輕輕一滾就可能跳過一整張卡。

所以卡堆用 `ScrollTrigger` 的 `pin: true` 搭配 scrub 時間軸。兩個視窗高的捲動距離推動五次翻卡，往回捲時每一個 tween 都會自動反向。這裡是全站唯一允許釘住的地方，在設計決策裡記為 `UX-027`，而且 1024px 以下與 `prefers-reduced-motion` 下完全不啟用。

## 第一輪：框和字是兩件事

第一版用 depth 降低整張卡的 `opacity` - 1、0.88、0.76 依此類推 - 想做出「往頁面深處退」的堆疊感。單獨看沒問題。放進真實文案就一團亂：五段文字、五種透明度，全部疊在一起，沒有一段讀得清楚。

修法是停止把卡片當成一個東西。一張卡其實是「框」加「內容」：

- 框在任何 depth 都維持 `opacity: 1`。那條 1px 邊框才是堆疊感的來源 - 你看得到這一張後面的下一張的邊緣。
- 內容是獨立的一層，只有 depth 0 是 `opacity: 1`，其餘都是 `0`。

卡面維持完全透明，因為卡堆後面有一個 three.js 的墨場景。任何填色都會把它遮掉；只留細線與文字，墨就能從每張卡的空白處流過去。

文字的交接跟翻轉放在同一條時間軸上，所以舊的字在 0.2 秒內淡出、下一張接著淡入。

## 第二輪：版面大半是留白

只剩一張可讀時，空洞就明顯了。固定 22rem 高、內容靠上對齊、三欄各自起頭 - 右欄很短，其餘都是空氣。

緊湊版改了三個地方：

- 卡高由內容決定，整列垂直置中。
- 漢字獨立一欄、56px，編號在上方以等寬字呈現。
- 一條 1px 縱線把漢字與文字隔開，文字改成 `quality` 小標加上最多 46 字的 `detail` 正文。

那條線不只是裝飾。它給眼睛一根脊椎，從一個大字帶到小字，也讓卡片讀起來是一頁編排過的版面，而不是四個剛好共用邊框的區塊。

## 第三輪：快速捲動會跳過閱讀

最後是節奏。五次翻卡攤在兩個視窗高上，每張卡大約只有 360px 的捲動距離。一次甩動就是 3000px，在那種速度下，一段文字出現在畫面上只有十分之一秒。

兩個改動解決了它。

**停留。** 每張卡的時間段大部分是靜止的：翻轉只佔最後三分之一，其餘時間卡片正面朝上、可以閱讀。文字在翻轉開始前淡出，而不是在翻轉途中。

**吸附。** 時間軸會吸附到一組進度點，所以快速甩動一定停在某張卡的正面，而不是停在旋轉一半的位置。

第一次做吸附時有個值得記下來的 bug：吸附點平均分布，剛好落在每次翻轉的起點上。結果甩動後會停在一張轉了 70 度的卡上，文字卻已經淡掉。是渲染出來的 transform matrix 揭穿的 - 停穩的卡應該是純 2D 的 `matrix`，當時卻是 `matrix3d`。現在吸附點對準每一段停留期的中段。

## 最後一張留下

就算節奏修好了，區段尾端還是浪費的。第五張翻完之後，每張卡都被推回堆疊底、文字全隱藏，剩下的捲動只剩空框線。

現在只翻前四張。第五張「滲」被拉回 depth 0、全尺寸，停在原地直到釘住結束，並以 2% 的幅度緩慢呼吸。整區結束在一張卡上，而不是什麼都沒有，而且留在畫面上的是最後一個字。

## 怎麼確認的

不是只靠眼睛。用 headless Chrome 透過 DevTools 協定操作頁面，捲到固定位置，再讀每張卡的 `opacity` 與 transform matrix。半翻的吸附點和交叉淡入之間的空檔都是這樣抓到的 - 兩者用肉眼看都不明顯，在數字裡卻一目了然。

reduced-motion 下這一切都不成立：`gsap.matchMedia` 根本不會建立時間軸，卡片退回一般清單，五張全部可讀。

> 教訓不是「測試你的動畫」，而是：scrub 過的時間軸有一個你捲一次看不到的形狀。你必須去取樣它。
