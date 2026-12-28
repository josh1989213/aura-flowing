---
title: Building an ink-wash scene in three.js
zhTitle: 用 three.js 做墨暈場景
slug: ink-scene-threejs
zhSlug: 墨暈場景
excerpt: Particles, additive blending and an adaptive pixel ratio for mobile.
zhExcerpt: 粒子、加色混合，以及行動端的自適應像素比。
category: notes
tags: [three.js, performance]
cover: ink-scene-threejs-cover.webp
ogImage: ink-scene-threejs-og.webp
coverAlt: A wide scatter of small indigo ink droplets on washi paper, a vermilion AF seal at the center right.
publishedAt: 2026-12-17T10:00:00.000Z
sourcePath: apps/web/components/hero/InkScene.tsx
status: published
---

An ink-wash look is mostly restraint: a few soft particles, low contrast, and motion that reacts to the pointer instead of looping on its own.


## Where this effect lives

The particle ink scene is the homepage hero (`/`), dynamically imported with `setPixelRatio` capped for mobile and a reduced-motion fallback to a static ink PNG. This article records the mobile pixel-ratio and blending decisions behind that component; if you want to know how it is made, see [the Ring to Ink inspiration entry](/inspiration/ring-to-ink) or the [inspiration library](/inspiration).

## The scene

- One `Points` geometry with a custom shader for soft, additive sprites
- Additive blending so overlaps bloom into darker ink
- `setPixelRatio(Math.min(devicePixelRatio, 2))`, and 1.5 on mobile

## Respect reduced motion

When `prefers-reduced-motion: reduce` is set, do not load three.js at all. Show a static ink PNG and skip the parallax. Loading 400KB of 3D code to render a still image is the wrong trade. [The seal article](/blog/ink-ring-to-seal) makes the same cost argument for phones, where the scene is not loaded at all.

## Clean up on unmount

```ts
renderer.dispose()
cancelAnimationFrame(frameId)
```

Leaking a WebGL context across route changes will eventually crash the tab. The cleanup is two lines; the leak is a support ticket.

<!--:zh-TW-->

墨暈的質感大半來自克制：幾顆柔和的粒子、低對比，以及跟隨指標而不是自己循環的動態。


## 這個效果做在哪裡

這組粒子墨景就是首頁 Hero（`/`）：three.js 以動態 import 載入、行動端限制 `setPixelRatio`，並在 reduced-motion 時降級為靜態墨暈 PNG。本文記錄的是這個元件的行動端像素比與混合模式取捨；想知道怎麼做，可以參考[同心圓到墨靈感條目](/inspiration/同心圓到墨)或[靈感庫](/inspiration)。

## 場景

- 一個 `Points` geometry，用自訂 shader 畫柔和、加色的 sprite
- 加色混合，讓重疊處暈成更深的墨
- `setPixelRatio(Math.min(devicePixelRatio, 2))`，行動端降到 1.5

## 尊重 reduced motion

`prefers-reduced-motion: reduce` 時完全不要載入 three.js。顯示靜態墨暈 PNG，並停用視差。為了畫一張靜圖而下載 400KB 的 3D 程式碼，是錯的交換。[朱印那篇](/zh-TW/blog/同心圓到朱印) 用同樣的成本論證解釋手機為何完全不載入場景。

## 卸載時清理

```ts
renderer.dispose()
cancelAnimationFrame(frameId)
```

WebGL context 跨路由外洩，最後會把分頁搞垮。清理只有兩行；外洩是一個客服單。
