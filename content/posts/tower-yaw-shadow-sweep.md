---
title: Rotating the tower without breaking its shadow
zhTitle: 塔體旋轉與影子同步：影子的方向不跟著大樓轉
slug: tower-yaw-shadow-sweep
zhSlug: 塔體旋轉與影子同步
excerpt: The tower turns 12 degrees over a day while its ground shadow sweeps 138 degrees. They share one scroll progress but obey different physics. Removing an azimuth sway term and rebaking the shadow map on yaw changes fixed the mismatch.
zhExcerpt: 大樓一天微轉 12 度，地面影子卻掃過 138 度。兩者共用同一條捲動進度，卻服從不同物理量。拿掉方位擺動項、把塔體角度納入陰影圖重烘條件，錯位就消失了。
category: process
tags: [three.js, shaders, motion]
cover: tower-yaw-shadow-sweep-cover.webp
ogImage: tower-yaw-shadow-sweep-og.webp
coverAlt: A gridded tower elevation above five ground shadow bands sweeping from left to right on washi, a vermilion AF seal at the lower right.
publishedAt: 2026-12-28T11:00:00.000Z
sourceProject: architecture-studio
sourcePath: apps/demos/architecture-studio/src/scene/TowerScene.tsx
status: published
---

TL;DR: Tower yaw and sun azimuth are two different quantities sharing one `p`. The ground shadow is `G = B − (H / S_y)(S_x, S_z)` and depends only on the sun vector, never on tower yaw. We removed a small `sway` term from azimuth and added `yawDelta` to the shadow-map rebake check.

At first glance the bug looked like a shadow that "lagged" behind the tower. A gentle 12° one-way yaw had been added to the building so the facade never looked like a flat elevation, and the team expected the shadow to turn along with it. It did not — and when we tried making it turn, the shadow stopped matching the sun.

## Where this effect lives

This yaw/shadow mismatch was found and fixed in the [Architecture Studio](/works/architecture-studio) showcase. Watch the tower and its ground shadow move together in [the full playable demo](/demo/architecture-studio) as you scroll from dawn to dusk. This article records that debugging pass; to know how the effect is made, see [the tower yaw × shadow sweep note](/inspiration/tower-yaw-shadow-sweep) and the [inspiration library](/inspiration).

## Why doesn't the shadow rotate with the building?

Because a shadow's direction is set by the light, not by the object's orientation. The sun's azimuth travels from −75° to +75° as `a(p) = −75 + 150p`, its elevation follows `e(p) = 18 + 42 sin(πp)`, and its distance is `r(p) = 30 + 10p`. From those three values the sun position is `S = (cos e · sin a · r, sin e · r, cos e · cos a · r)`.

The ground plane is `y = 0`. A ray from `S` through the top of a tower of height `H` at base `B = (B_x, 0)` hits the ground where `G = B − (H / S_y)(S_x, S_z)`. Tower yaw `θ_T(p) = 12p` changes which facade faces the light, and therefore the shape of the shadow's outline, but it cannot rotate the ray itself.

| p | e (deg) | a (deg) | G_x − B_x | θ_T (deg) | a_shadow − θ_T (deg) |
|---|---|---|---|---|---|
| 0.00 | 18 | −75 | +29.48 | 0.0 | 105.0 |
| 0.25 | 47.7 | −37.5 | +10.37 | 3.0 | 139.5 |
| 0.50 | 60 | 0 | 0.00 | 6.0 | 174.0 |
| 0.75 | 47.7 | +37.5 | −10.37 | 9.0 | 208.5 |
| 1.00 | 18 | +75 | −29.48 | 12.0 | 243.0 |

The last column is the shadow direction measured relative to the building's own forward axis. It rises strictly from 105° to 243° — never reverses, never stalls — even though the building itself only turns 12°. That monotonic sweep is what makes the scene read as "time passing" rather than "a building wobbling".

## What was the sway term doing wrong?

An early draft added `sway` into the azimuth calculation to make the light feel alive:

```ts
// Wrong: sway belongs in warmth / intensity, never in azimuth.
const azimuth = -75 + 150 * p + sway * 12
```

A degree or two of wobble in azimuth is invisible in the sky, but at low elevation `H / S_y` is over 30, so the ground shadow slides by several metres in the opposite direction. The shadow appeared to jitter while the tower was still. Moving `sway` to colour only — `warmth` and `intensity` — kept the organic feel without perturbing the geometry.

## Why does the shadow map need a yaw check?

Three.js directional-light shadow maps are rendered from a fixed orthographic camera (`±36` around the tower). The shadow camera is rebaked only when the light or the caster has changed enough to matter:

```ts
const rebake =
  Math.abs(dAzimuth) > 0.5 ||
  Math.abs(dElevation) > 0.5 ||
  Math.abs(dYaw) > 0.5
```

The first version watched only `dAzimuth` and `dElevation`. With a slowly yawing tower, the facade's self-shadow could stay stale for several frames, then snap when the sun finally crossed the 0.5° threshold. Adding `dYaw` makes caster motion a first-class trigger. Also note `S_y ≥ 9.3` for every `p`, so `H / S_y` has no singularity anywhere along the timeline.

## When should you not add tower yaw?

Do not yaw a building whose facade carries readable signage or typography: a 12° skew makes copy hard to scan and the shadow's outline harder to predict. For a pure elevation study, keep `θ_T = 0` and let the shadow do all the sweeping; the relative azimuth is then simply `a + 180°` from 105° to 255°.

## What to play with next

[Tower Yaw × Shadow Sweep](/inspiration/tower-yaw-shadow-sweep) lets you drag the vertical scrollbar and watch both quantities move from one shared `p`, including all five rows of the table above. For how `p` is kept section-aligned on mobile, read [Why the daylight stopped moving on mobile](/blog/section-weighted-daylight); for the dusk floor, read [How we kept the tower visible at dusk](/blog/dusk-tower-visibility).

<!--:zh-TW-->

TL;DR：塔體微轉與太陽方位是兩個不同的物理量，只是共用同一條 `p`。地面影子是 `G = B − (H / S_y)(S_x, S_z)`，只由太陽向量決定，從不跟著大樓自轉。我們把 `sway` 從方位移走，並把塔體角度差 `yawDelta` 加進陰影圖重烘條件，錯位就消失了。

一開始 bug 看起來像「影子落後大樓」。我們為了讓立面不像平面圖，替建築加了一整天 12° 的單向微轉，直覺上以為影子會跟著轉；結果沒有。硬讓它跟著轉之後，影子反而和太陽對不起來。

## 這個效果做在哪裡

這組微轉與影子的錯位，是在 [Architecture Studio 作品](/works/architecture-studio) 裡發現並修好的。打開[完整可玩 Demo](/demo/architecture-studio)，從黎明捲到黃昏，就能看見塔體與地面影子同步前進。本文記錄這除錯過程；想知道怎麼做，可以參考[塔體微轉影子掃動靈感條目](/inspiration/塔體微轉影子掃動)與[靈感庫](/inspiration)。

## 為什麼影子不跟著大樓轉？

因為影子的方向由光決定，不由物體朝向決定。太陽方位 `a(p) = −75 + 150p`，仰角 `e(p) = 18 + 42 sin(πp)`，距離 `r(p) = 30 + 10p`。由這三者得太陽位置 `S = (cos e · sin a · r, sin e · r, cos e · cos a · r)`。

地面在 `y = 0`。從 `S` 穿過高度 `H`、基底 `B = (B_x, 0)` 的塔頂，落點是 `G = B − (H / S_y)(S_x, S_z)`。塔體微轉 `θ_T(p) = 12p` 會改變哪一面受光、進而改變影子輪廓，卻不能轉動光線本身。

| p | e (度) | a (度) | G_x − B_x | θ_T (度) | a_shadow − θ_T (度) |
|---|---|---|---|---|---|
| 0.00 | 18 | −75 | +29.48 | 0.0 | 105.0 |
| 0.25 | 47.7 | −37.5 | +10.37 | 3.0 | 139.5 |
| 0.50 | 60 | 0 | 0.00 | 6.0 | 174.0 |
| 0.75 | 47.7 | +37.5 | −10.37 | 9.0 | 208.5 |
| 1.00 | 18 | +75 | −29.48 | 12.0 | 243.0 |

最後一格是「相對於大樓自身軸線的影子方位」，從 105° 嚴格走到 243°，不回頭也不停頓，即使建築本身只轉了 12°。正是這條單調掃動，讓畫面讀起來是「時間在走」，而不是「大樓在晃」。

## sway 項錯在哪裡？

早期草稿把 `sway` 加進方位，想讓光有一點呼吸感：

```ts
// 錯：sway 只能進色溫與強度，絕不能進方位。
const azimuth = -75 + 150 * p + sway * 12
```

方位晃個一兩度，在天空裡幾乎看不出來；但在低仰角時 `H / S_y` 超過 30，地面影子會往反方向滑好幾公尺。結果就是大樓沒動、影子自己在抖。把 `sway` 只留給 `warmth` 與 `intensity`，既保有有機感，也不再擾動幾何。

## 為什麼陰影圖要檢查塔體角度？

three.js 的方向光陰影是從一組正交相機（`±36` 包住塔體）烘焙出來的。只有當光或投射者變化到一定程度，才需要重烘：

```ts
const rebake =
  Math.abs(dAzimuth) > 0.5 ||
  Math.abs(dElevation) > 0.5 ||
  Math.abs(dYaw) > 0.5
```

第一版只監看 `dAzimuth` 與 `dElevation`。塔體慢慢微轉時，立面的自陰影會滯留好幾幀，等太陽終於跨過 0.5° 才一次跳齊。把 `dYaw` 加進來，等於讓「投射者自己動」也成為一級觸發條件。另外所有 `p` 下 `S_y ≥ 9.3`，所以 `H / S_y` 沒有任何除零奇點。

## 什麼時候不要加塔體微轉？

立面上有可讀招牌或文字時不要微轉：12° 傾斜會讓字很難掃，影子輪廓也更難預期。若只是做立面研究，讓 `θ_T = 0`，把全部掃動交給影子即可，相對方位就是單純的 `a + 180°`（105° → 255°）。

## 下一步玩什麼

[塔體微轉影子掃動](/inspiration/tower-yaw-shadow-sweep) 可以直接拖垂直捲軸 bar，同時觀察這兩個量與上表五列數值。想瞭解 `p` 怎麼在手機上維持段落等權重，讀[等權重日照進度](/blog/section-weighted-daylight)；想看暮色可見性下限，讀[暮色大樓可見性](/blog/dusk-tower-visibility)。
