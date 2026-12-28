---
title: From concentric rings to a vermilion seal
zhTitle: 從同心圓到朱印：一團墨的誕生
slug: ink-ring-to-seal
zhSlug: 同心圓到朱印
excerpt: One distance field, three acts - rings, a wandering ink blot, a stamped seal.
zhExcerpt: 同一個距離場，三段演出：圓環、飄移的墨、蓋下的朱印。
category: notes
tags: [three.js, shaders, motion]
cover: ink-ring-to-seal-cover.webp
ogImage: ink-ring-to-seal-og.webp
coverAlt: Dense concentric indigo ink rings on washi paper, a vermilion AF seal at the upper right.
publishedAt: 2026-12-20T10:00:00.000Z
sourcePath: apps/web/components/hero/InkScene.tsx
status: published
---

The ink on the homepage is not an image. It is not a video either. Every frame is computed by a fragment shader, one line of GLSL per pixel. Once you know that, the rings, the blot and the seal stop being three effects and turn out to be one.


## Where this effect lives

This distance field runs on the homepage hero (`/`), and the same three acts are interactive on [the Ring to Ink inspiration entry](/inspiration/ring-to-ink). This post records how the shader was built and why one distance field was enough; if you want to know how it is made, start with that inspiration note or the [inspiration library](/inspiration).

## Everything is a distance

A shader that draws ink does not draw shapes. It asks, for every pixel, one question: how far are you from the centre?

```glsl
float dHead = length(q - headCenter) / pathScale(t);
float band = smoothstep(w, 0.0, abs(dHead - r));
```

`dHead` is that distance. A ring is simply the set of pixels whose distance is close to a radius `r` - `abs(dHead - r)` near zero. `smoothstep` turns that into a soft band instead of a hairline. Five rings are five radii in a loop, nothing more.

This is the whole idea behind signed distance fields, and it is why ink behaves so naturally: softness is just the width of the falloff, not a blur filter.

## Wrinkle the paper before drawing

A perfect circle looks like a diagram. The fix is not to distort the circle; it is to distort the space the circle lives in.

```glsl
float warp = fbm(p * 1.6 + uTime * 0.05);
vec2 q = p + vec2(warp, fbm(p * 1.6 + 4.2)) * 0.55 * uDeform;
```

`fbm` is fractal noise - several octaves of noise summed, each half the amplitude and twice the frequency. Adding it to the coordinate before measuring distance is called domain warping. It is like drawing on a sheet of paper and then gently crumpling it.

The important detail is `uDeform`: it ramps from 0 to 1 over about two seconds. At the start the rings are clean circles; by the end they are irregular. Nothing snaps - the same wrinkle that shapes the final blot shapes the rings on the way there.

## The ink eats the rings

Here is the line that makes the transition feel physical instead of like a cross-fade:

```glsl
float consumed = smoothstep(head - 0.1 + stagger, head + 0.05 + stagger, dHead);
ring += band * consumed;
```

`head` is the radius of the ink front. For each ring, `consumed` is 1 outside the front and 0 inside it, so as the front grows, each ring is erased from the inside out, one after another (the `stagger` offsets them). The rings do not fade out while ink fades in on top - they are eaten by the thing they become.

That is the difference between two layers and one field. Two layers can only overlap. One field can transform.

## A trail, then a stamp

The blot is not a single circle. It is six samples taken backwards along its path, each one older, wider, fainter and more spread out:

```glsl
for (int k = 0; k < 6; k++) {
  float tk = t - float(k) * stepSize;
  float timeK = uTime - float(k) * 0.35;
  vec2 c = vec2(pathX(timeK), pathY(tk));
  c = mix(c, sealQ + jitter, conv);
  float r = mix(head + float(k) * 0.05, uSealSize * (0.85 + 0.15 * float(k) / 5.0), conv);
  float dRound = length(q - c);
  float fray = (fbm(q * 5.0 + uTime * 0.06) - 0.5) * r * mix(0.0, 1.4, conv);
  float soft = mix(0.55, max(r * 0.7, 0.015), conv);
  float scale = mix(pathScale(tk), 1.0, conv);
  float blob = smoothstep(r, r - soft, (dRound + fray) / scale);
  trail += blob * weight;
  weight *= 0.62;
}
```

The `0.62` is the whole physics of the tail: each sample contributes about 60% of the one in front, so the trail fades geometrically. `r + k * 0.05` makes the older ink wider, because it has had time to spread.

At the contact section, `conv` rises and every sample is pulled toward the seal:

```glsl
c = mix(c, sealQ + jitter, conv);
vec3 inkColor = mix(uInk, uSeal, conv);
```

`mix` is the same operation everywhere: blue toward vermilion, wandering centre toward the stamp, round edge toward a frayed one. The seal itself is a DOM element sitting above the canvas - the shader only draws the ink that squeezed out from under it.

## Why the ink is missing on phones

The scene only loads on wide screens:

```ts
const mql = window.matchMedia('(min-width: 768px)')
const sync = () => setLive(mql.matches)
sync()
mql.addEventListener('change', sync)
return () => mql.removeEventListener('change', sync)
```

Below 768px, a static SVG takes its place. That is a decision, not a gap:

- three.js is the largest deferred chunk on the site. Parsing and compiling shaders is the most expensive thing a phone can do for a background.
- WebGL keeps the GPU busy for as long as the page is open. On a phone that is heat and battery for an effect nobody asked to interact with.
- Touch has no hover, so half of the ink's behaviour - the pointer parallax - has nothing to respond to.
- The rule is at most two animated elements per viewport. On a small screen that budget belongs to the content, as [the scroll article](/blog/scroll-driven-motion) describes.
- The static SVG speaks the same visual language. Degrading is a design choice, not a compromise.

Reduced motion takes the same branch, so there is one fallback path, not two. The phone gets the same design language, minus one frame of motion.

<!--:zh-TW-->

首頁那團墨不是圖片，也不是影片。每一格都是 fragment shader 即時算出來的，每個像素一行 GLSL。知道這件事之後，圓環、墨團、朱印就不再是三個效果，而是同一個。


## 這個效果做在哪裡

這個距離場跑在首頁 Hero（`/`）；同樣三段演出也能在[同心圓到墨靈感條目](/inspiration/同心圓到墨)親自操作。本文記錄的是這支 shader 的設計與為什麼一個距離場就夠了；想知道怎麼做，可以從該靈感條目或[靈感庫](/inspiration)開始。

## 一切都是距離

畫墨的 shader 不畫形狀。它對每個像素只問一個問題：您離中心多遠？

```glsl
float dHead = length(q - headCenter) / pathScale(t);
float band = smoothstep(w, 0.0, abs(dHead - r));
```

`dHead` 就是那個距離。圓環只是「距離剛好接近半徑 `r`」的所有像素，也就是 `abs(dHead - r)` 接近 0 的地方。`smoothstep` 把這條細線變成柔邊。五個圓環就是迴圈裡五個半徑，僅此而已。

這就是有向距離場（SDF）的核心，也是墨看起來自然的原因：柔邊來自衰減的寬度，不是模糊濾鏡。

## 先把紙揉皺，再畫圓

完美的圓看起來像圖表。解法不是把圓扭歪，而是把它所在的空間扭歪。

```glsl
float warp = fbm(p * 1.6 + uTime * 0.05);
vec2 q = p + vec2(warp, fbm(p * 1.6 + 4.2)) * 0.55 * uDeform;
```

`fbm` 是碎形噪聲：好幾層噪聲疊起來，每層振幅減半、頻率加倍。在量距離之前把它加到座標上，叫做 domain warping，像是在紙上畫完之後輕輕把紙揉皺。

關鍵是 `uDeform`：它在大約兩秒內從 0 長到 1。一開始圓環是乾淨的圓，最後變成不規則形。沒有任何一格是「跳」過去的，因為塑造最終墨團的同一道皺褶，也一路塑造著圓環。

## 墨吃掉圓環

讓轉換感覺「物理」而不是交叉淡出的，是這一行：

```glsl
float consumed = smoothstep(head - 0.1 + stagger, head + 0.05 + stagger, dHead);
ring += band * consumed;
```

`head` 是墨的前緣半徑。對每一圈來說，`consumed` 在前緣之外是 1、之內是 0，所以前緣長大時，每一圈都會由內而外被抹掉，一圈接一圈（`stagger` 讓它們錯開）。圓環不是淡出、同時上面淡入一層墨，而是被「它將要變成的東西」吃掉。

這就是兩層圖層與一個距離場的差別：兩層只能重疊，一個場可以變形。

## 拖出一條尾巴，再蓋成章

墨頭不是單一圓，而是沿路徑往回取的六個樣本，越後面越舊、越寬、越淡、越散：

```glsl
for (int k = 0; k < 6; k++) {
  float tk = t - float(k) * stepSize;
  float timeK = uTime - float(k) * 0.35;
  vec2 c = vec2(pathX(timeK), pathY(tk));
  c = mix(c, sealQ + jitter, conv);
  float r = mix(head + float(k) * 0.05, uSealSize * (0.85 + 0.15 * float(k) / 5.0), conv);
  float dRound = length(q - c);
  float fray = (fbm(q * 5.0 + uTime * 0.06) - 0.5) * r * mix(0.0, 1.4, conv);
  float soft = mix(0.55, max(r * 0.7, 0.015), conv);
  float scale = mix(pathScale(tk), 1.0, conv);
  float blob = smoothstep(r, r - soft, (dRound + fray) / scale);
  trail += blob * weight;
  weight *= 0.62;
}
```

`0.62` 就是尾巴的全部物理：每個樣本只剩前一個的六成左右，所以尾巴以等比級數變淡。`r + k * 0.05` 讓越舊的墨越寬，因為它有時間散開。

到了 CTA，`conv` 上升，每個樣本都被拉向印章：

```glsl
c = mix(c, sealQ + jitter, conv);
vec3 inkColor = mix(uInk, uSeal, conv);
```

`mix` 在這裡處理所有事：藍轉朱、飄移的中心轉向印章、圓邊轉成皺邊。印章本身是 canvas 上方的 DOM 元素，shader 只負責畫從它底下擠出來的那層墨。

## 為什麼手機上看不到這團墨

場景只在寬螢幕載入：

```ts
const mql = window.matchMedia('(min-width: 768px)')
const sync = () => setLive(mql.matches)
sync()
mql.addEventListener('change', sync)
return () => mql.removeEventListener('change', sync)
```

768px 以下改由靜態 SVG 接手。這是決策，不是缺口：

- three.js 是全站最大的延遲 chunk。解析與編譯 shader 是手機為了「背景」能做的最貴的事。
- WebGL 會讓 GPU 在頁面開著期間持續工作。在手機上，這是沒人要求互動的效果所換來的熱與耗電。
- 觸控沒有 hover，墨的一半行為（指標視差）沒有對象可以回應。
- 規則是每個視窗最多兩個動畫元素。在小螢幕上，這個預算該留給內容，理由見 [滾動動效那篇](/zh-TW/blog/滾動動效)。
- 靜態 SVG 說的是同一種視覺語言。降級是設計選擇，不是妥協。

reduced motion 走同一條分支，所以只有一條降級路徑，不是兩條。手機拿到的是同一個設計語言，只是少了一格動態。
