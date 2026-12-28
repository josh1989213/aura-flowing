---
title: 'How one blot of ink is made: from concentric rings to a ragged edge'
zhTitle: 怎麼做出一坨墨：從同心圓到不規則墨跡
slug: ring-to-ink
zhSlug: 同心圓到墨
excerpt: One distance field, three stages - clean rings, a wrinkled space, an ink front that eats the rings it came from.
zhExcerpt: 同一個距離場，三段演出：乾淨的圓環、被揉皺的空間、吃掉圓環的墨。
stack: [three.js, shaders, gsap]
cover: ring-to-ink-cover.webp
ogImage: ring-to-ink-og.webp
coverAlt: Concentric indigo rings dissolving into a ragged ink blot on washi paper, a vermilion AF seal at the upper right.
publishedAt: 2026-12-23T06:00:00.000Z
sourcePath: apps/web/components/hero/InkScene.tsx
status: published
---

The ink drifting across the homepage is not an image and not a video. Every frame is a fragment shader: one small program run for every pixel. The rings, the blot and the seal are not three effects stacked together - they are one distance field, read three different ways.


## Where this effect lives

The same distance field animates the homepage hero (`/`). This inspiration stage isolates the three acts so you can steer the ink with the pointer and replay them, while [From concentric rings to a vermilion seal](/blog/ink-ring-to-seal) explains how the shader was written. For more making-of notes, browse the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: ring-to-ink
caption: Watch the rings arrive, wrinkle, and get eaten. Move the pointer to pull the ink toward you, then press replay.
code: |
  const segment = (t, start, end) => {
    const x = Math.min(Math.max((t - start) / (end - start), 0), 1)
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x)
  }
  uRingIn = segment(elapsed, 0, 0.6)
  uDeform = segment(elapsed, 0.4, 2.6)
  uProgress = segment(elapsed, 1.0, 3.2)
```

## TL;DR

- **Everything is a distance.** A ring is just "pixels whose distance to the centre is close to r".
- **Wrinkle the space, not the shape.** Add fractal noise to the coordinate before measuring distance (domain warping).
- **Let the ink eat the rings.** One field can transform; two layers can only overlap.
- **Ramp, never snap.** Each stage is an eased 0-to-1 value, overlapped in time.

## Why a circle and a blot share one field

A shader that draws ink never draws a circle. It asks every pixel one question: how far are you from the centre?

```glsl
vec2 p = (vUv - 0.5) * 2.0;
float d = length(p);
```

`d` is that distance. From here a ring is the set of pixels where `abs(d - r)` is near zero, and a blot is the set where `d` is smaller than a radius:

```glsl
float band = smoothstep(0.006, 0.0, abs(d - r));  // a ring
float ink  = smoothstep(head, head - 0.28, d);     // a blot
```

`smoothstep` turns the hard edge into a soft one, and *that soft edge is the whole reason the result looks like ink rather than a vector circle*. Softness is a width of falloff, not a blur filter applied afterwards. This idea has a name - a signed distance field - and it is why the same five lines can draw a diagram ring or a wet blot depending only on the numbers you feed them.

## Wrinkling the space instead of the shape

A perfect circle looks like a diagram. The naive fix is to distort the circle itself - add noise to its radius. It looks wrong, because the wobble stays smooth and the ring keeps looking like a wobbly circle.

The real fix is to distort the *space* the circle lives in:

```glsl
float warp = fbm(p * 1.6 + uTime * 0.05);
vec2 q = p + vec2(warp, fbm(p * 1.6 + 4.2)) * 0.35 * uDeform;
float d = length(q);
```

`fbm` is fractal noise: several octaves of noise summed, each half the amplitude and twice the frequency. Adding it to the coordinate before measuring distance is called **domain warping**. Think of drawing on paper, then gently crumpling the paper - the drawing is unchanged, but every distance measured on it is.

The `uDeform` factor is the important part. It ramps from 0 to 1 over about two seconds:

```ts
uDeform = segment(elapsed, 0.4, 2.6)
```

At the start the rings are clean circles; by the end they are irregular. Nothing snaps, because the *same* wrinkle that shapes the final blot shapes the rings on the way there. This is the answer to "how does a concentric circle become an irregular shape": you never change the circle, you slowly change the space around it.

## Making the ink eat the rings

Here is the line that makes the transition feel physical instead of like a cross-fade:

```glsl
float consumed = smoothstep(head - 0.04 + stagger, head + 0.06 + stagger, d);
ring += band * consumed;
```

`head` is the radius of the ink front. For each ring, `consumed` is 1 outside the front and 0 inside it, so as the front grows each ring is erased *from the inside out*, one after another (`stagger` offsets them).

That is the difference between two layers and one field. Two layers can only overlap - rings fading out while ink fades in. One field can transform: the rings are eaten by the thing they are becoming. The eye reads that as a single object changing state, which is exactly what ink does when it spreads.

## How the blot itself is drawn

The blot is not one circle either. It is six samples taken backwards along its path, each older, wider, fainter and more spread out:

```glsl
float trail = 0.0;
float weight = 1.0;
for (int k = 0; k < 6; k++) {
  vec2 c = vec2(pathX(timeK), pathY(tk));
  float r = head + float(k) * 0.05;
  float fray = (fbm(q * 5.0 + uTime * 0.06) - 0.5) * r * uDeform;
  float blob = smoothstep(r, r - 0.55, length(q - c) + fray);
  trail += blob * weight;
  weight *= 0.62;
}
```

- `weight *= 0.62` is the entire physics of the tail: each sample contributes about 60% of the one in front, so it fades geometrically.
- `r + k * 0.05` makes older ink wider, because it has had time to spread.
- `fray` is noise scaled by `r` (a fraction of the radius, never a fixed amount), so the ragged edge can never eat the whole blob.
- `trail` is clamped to 1, so overlapping samples saturate into solid ink instead of blowing past white.

```ts
uniforms.uRingIn.value = segment(elapsed, 0, 0.6)
uniforms.uDeform.value = segment(elapsed, 0.4, 2.6)
uniforms.uProgress.value = segment(elapsed, 1.0, 3.2)
```

Three overlapping expo-out ramps: rings appear, the field wrinkles, the ink front consumes the rings. After about three seconds only the slow `uTime` drift remains.

## When not to use this

This is a background effect with a real cost, so it earns its place only sometimes:

- **Reduced motion**: never import the library. Show a static image of the same ink instead; the shader is only the animation.
- **Small screens**: parsing and compiling a shader is one of the most expensive things a phone can do for something decorative, and WebGL keeps the GPU busy the whole time. Below 768px the site shows a static SVG.
- **Two animated elements per viewport, maximum**: if the content already moves, the ink is the one to cut.
- **If a still image would do**: a cover is brighter, cheaper and identical every time. Use the shader when the *transition* is the point.

## FAQ

### Why does the ink look soft without any blur?

Because the softness is built into the math. `smoothstep` maps distance to opacity over a range you choose, so the edge is a gradient of the distance field. A blur filter would soften everything, including the ring hairlines; a distance falloff only softens what you tell it to.

### Why not just fade the rings out and the blot in?

That is two layers, and it reads as two layers. Consuming the rings with the ink front makes the change a single event, because the rings are removed by the same object that replaces them. It also costs nothing extra: both are the same distance field.

### Do I need three.js for this?

No. Any WebGL context works; three.js is just convenient for the renderer, resize and disposal. The interesting part is the fragment shader, which is plain GLSL.

<!--:zh-TW-->

首頁那團飄動的墨不是圖片，也不是影片。每一格都是 fragment shader 算出來的：一小段程式，對每個像素各跑一次。圓環、墨團、朱印不是三個效果疊在一起，而是同一個距離場，用三種方式讀它。


## 這個效果做在哪裡

同一個距離場也驅動首頁 Hero（`/`）。本靈感舞台把三段演出拆出來，讓你用游標牽引墨團並重播；[從同心圓到朱印](/blog/ink-ring-to-seal)則記錄這支 shader 是怎麼寫出來的。更多實作說明可參考[靈感庫](/inspiration)。

```demo
mode: inline
inlineKey: ring-to-ink
caption: 看圓環出現、被揉皺、再被吃掉。把指標移過去可以拉動墨，之後按重播。
code: |
  const segment = (t, start, end) => {
    const x = Math.min(Math.max((t - start) / (end - start), 0), 1)
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x)
  }
  uRingIn = segment(elapsed, 0, 0.6)
  uDeform = segment(elapsed, 0.4, 2.6)
  uProgress = segment(elapsed, 1.0, 3.2)
```

## 先講結論

- **一切都是距離。** 圓環只是「離中心距離接近 r」的像素。
- **揉皺空間，不是揉皺形狀。** 在量距離之前把碎形噪聲加進座標（domain warping）。
- **讓墨吃掉圓環。** 一個場可以變形；兩層只會重疊。
- **只用斜坡，不要跳。** 每一段都是緩動的 0 到 1，且在時間上互相重疊。

## 為什麼圓與墨共用同一個場

畫墨的 shader 從不畫圓。它對每個像素只問一件事：離中心多遠？

```glsl
vec2 p = (vUv - 0.5) * 2.0;
float d = length(p);
```

`d` 就是那個距離。有了它，圓環是 `abs(d - r)` 接近 0 的像素集合，墨團是 `d` 小於某個半徑的集合：

```glsl
float band = smoothstep(0.006, 0.0, abs(d - r));  // 圓環
float ink  = smoothstep(head, head - 0.28, d);     // 墨團
```

`smoothstep` 把硬邊變成柔邊，而這個柔邊就是「看起來像墨、而不是向量圓」的全部原因。柔是衰減的寬度，不是事後套的模糊濾鏡。這個做法有個名字：有向距離場（signed distance field）。同一段五行程式之所以既能畫圖表式的圓環、又能畫濕潤的墨團，差別只在你餵給它的數值。

## 揉皺空間，而不是揉皺形狀

完美的圓看起來像圖表。最直覺的修法是把圓本身扭歪：對它的半徑加噪聲。但結果不對，因為波動仍然平滑，看起來只是「抖動的圓」。

正確的修法是扭歪圓**所在的空間**：

```glsl
float warp = fbm(p * 1.6 + uTime * 0.05);
vec2 q = p + vec2(warp, fbm(p * 1.6 + 4.2)) * 0.35 * uDeform;
float d = length(q);
```

`fbm` 是碎形噪聲：好幾層噪聲疊起來，每層振幅減半、頻率加倍。在量距離之前把它加進座標，叫做 **domain warping**。想成在紙上畫好圖之後，把紙輕輕揉皺：圖沒變，但紙上量到的每個距離都變了。

關鍵是 `uDeform`。它在大約兩秒內從 0 長到 1：

```ts
uDeform = segment(elapsed, 0.4, 2.6)
```

一開始圓環是乾淨的圓，最後變成不規則形。沒有任何一格是「跳」過去的，因為塑造最終墨團的**同一道**皺褶，也一路塑造著圓環。這就是「同心圓怎麼變成不規則圓形」的答案：你從不改變圓，只是慢慢改變它周圍的空間。

## 讓墨吃掉圓環

讓轉換感覺「物理」而不是交叉淡出的，是這一行：

```glsl
float consumed = smoothstep(head - 0.04 + stagger, head + 0.06 + stagger, d);
ring += band * consumed;
```

`head` 是墨的前緣半徑。對每一圈來說，`consumed` 在前緣之外是 1、之內是 0，所以前緣長大時，每一圈會由內而外被抹掉，一圈接一圈（`stagger` 讓它們錯開）。

這就是兩層圖層與一個場的差別。兩層只能重疊，也就是圓環淡出、同時墨淡入。一個場可以變形：圓環被「它正要變成的東西」吃掉。眼睛會把它讀成同一個物件在改變狀態，而這正是墨擴散時的樣子。

## 墨團本身怎麼畫

墨團也不是單一圓，而是沿路徑往回取的六個樣本，越後面越舊、越寬、越淡、越散：

```glsl
float trail = 0.0;
float weight = 1.0;
for (int k = 0; k < 6; k++) {
  vec2 c = vec2(pathX(timeK), pathY(tk));
  float r = head + float(k) * 0.05;
  float fray = (fbm(q * 5.0 + uTime * 0.06) - 0.5) * r * uDeform;
  float blob = smoothstep(r, r - 0.55, length(q - c) + fray);
  trail += blob * weight;
  weight *= 0.62;
}
```

- `weight *= 0.62` 就是尾巴的全部物理：每個樣本只剩前一個的約六成，所以以等比級數變淡。
- `r + k * 0.05` 讓越舊的墨越寬，因為它有時間散開。
- `fray` 是乘上 `r` 的噪聲（是半徑的比例，不是固定值），所以皺邊永遠吃不掉整個墨團。
- `trail` 最後 clamp 到 1，重疊的樣本會飽和成實墨，而不是衝過頭變白。

```ts
uniforms.uRingIn.value = segment(elapsed, 0, 0.6)
uniforms.uDeform.value = segment(elapsed, 0.4, 2.6)
uniforms.uProgress.value = segment(elapsed, 1.0, 3.2)
```

三段重疊的 expo-out 斜坡：圓環出現、場被揉皺、墨前緣吃掉圓環。大約三秒之後只剩 `uTime` 帶來的緩慢漂移。

## 什麼時候不要用

這是有效能成本背景效果，只在值得時用：

- **reduced motion**：不要載入函式庫，改顯示同一團墨的靜態圖；shader 只是動畫。
- **小螢幕**：解析與編譯 shader 是手機為了裝飾能做的最貴的事之一，而 WebGL 會讓 GPU 全程工作。768px 以下本站改顯示靜態 SVG。
- **每個視窗最多兩個動畫元素**：如果內容本身已經在動，該被砍掉的是墨。
- **如果靜態圖就夠**：封面圖更亮、更便宜、每次都一樣。只有在「轉換過程」本身就是重點時才用 shader。

## 常見問題

### 沒有套模糊，為什麼墨看起來是柔的？

因為柔是算出來的。`smoothstep` 把距離映射成透明度，邊緣就是距離場的漸層。模糊濾鏡會把所有東西一起糊掉，包括圓環的細線；距離衰減只柔化你指定要柔的部分。

### 為什麼不直接把圓環淡出、墨淡入就好？

那就是兩層，看起來也會是兩層。用墨的前緣吃掉圓環，會讓變化變成單一事件，因為圓環是被「要取代它的那個東西」移除的。而且不花額外成本：兩者本來就是同一個距離場。

### 這需要 three.js 嗎？

不需要。任何 WebGL context 都可以，three.js 只是對 renderer、resize 與資源釋放比較方便。真正有趣的部分是 fragment shader，那只是純 GLSL。
