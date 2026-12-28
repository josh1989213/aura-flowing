---
title: How we kept the tower visible at dusk
zhTitle: 暮色大樓可見性：夕陽把深色鋼材吃掉了
slug: dusk-tower-visibility
zhSlug: 暮色大樓可見性
excerpt: An orange dusk sky, a low orange key light and a dark steel facade all landed at the same luminance. The tower vanished right at the scene's last beat. Four measurable floors and a Gaussian sky cap brought it back.
zhExcerpt: 橘色暮空、低仰角橘光與深色鋼材暗面落在同一個明度，大樓在最後一拍直接消失。四個可量測下限與高斯天空權重上限把它救了回來。
category: process
tags: [three.js, design, performance]
cover: dusk-visibility-cover.webp
ogImage: dusk-visibility-og.webp
coverAlt: A muted dusk horizon with a crisp indigo-outlined tower silhouette and five luminance bands on washi, a vermilion AF seal at the lower right.
publishedAt: 2026-12-28T12:00:00.000Z
sourceProject: architecture-studio
sourcePath: apps/demos/architecture-studio/src/scene/TowerScene.tsx
status: published
---

TL;DR: At `p = 1` an orange sky, orange low-angle light and dark tower surfaces shared one luminance, so the building disappeared. We clamped elevation ≥ 18°, key intensity ≥ 0.70, warmth ≤ 0.40, and dusk sky weight ≤ 0.55, then added low-intensity hemisphere and fill lights.

The last beat of the architecture demo is supposed to be the most memorable: the sun low on the horizon, the sky warm, the tower standing against it. Instead the tower vanished. Not faded — gone. You could scroll past the final section and see only an orange gradient with a shadow on the ground and no building casting it.

## Where this effect lives

This dusk luminance fix belongs to the [Architecture Studio](/works/architecture-studio) showcase. Scroll to the final beat in [the playable demo](/demo/architecture-studio) to see the tower stay readable against the warm sky. This article records the four floors we chose; to know how the effect is made, see [the dusk visibility note](/inspiration/dusk-visibility) and the [inspiration library](/inspiration).

## Why did the tower disappear at dusk?

Three independent choices collided at `p = 1`:

1. The sky blend went almost fully to its orange dusk endpoint (`dusk ≈ 0.98`).
2. The directional sun dropped to low elevation with high warmth, so its light was orange and weak.
3. The tower's dark steel material reflected almost none of that light on its shadow face.

Orange sky and dark warm-lit steel landed at nearly the same luminance, so there was no edge for the eye to follow. Raising exposure was not an option: it would bleach the noon sections. The fix had to be a floor, applied only near the end of the day.

## What are the visibility floors?

We made the constraint explicit in a pure function and tested the endpoint against it:

| Quantity | Legacy endpoint | New floor | Direction |
|---|---|---|---|
| Sun elevation | 8° | ≥ 18° | minimum |
| Key intensity | 0.55 | ≥ 0.70 | minimum |
| Warmth | 0.85 | ≤ 0.40 | maximum |
| Dusk sky weight | 0.98 | ≤ 0.55 | maximum |

The first three come from `sunAt(p)` itself: elevation stays `18 + 42 sin(πp)`, intensity is clamped to `[0.70, 1]`, and warmth peaks at `0.40`. The fourth comes from the sky blend, a Gaussian mixture of dawn, noon and dusk with `σ = 0.5` and the noon weight multiplied by `2.3`:

```ts
const wDawn = Math.exp(-((p - 0) / 0.5) ** 2)
const wNoon = 2.3 * Math.exp(-((p - 0.5) / 0.5) ** 2)
const wDusk = Math.exp(-((p - 1) / 0.5) ** 2)
const sum = wDawn + wNoon + wDusk
return { dawn: wDawn / sum, noon: wNoon / sum, dusk: wDusk / sum }
```

At `p = 1`, the dusk share is `1 / (e^-4 + 2.3·e^-1 + 1) ≈ 0.54`, just under the `0.55` cap. The noon term is doing real work even at the very end of the day: it keeps a cool indigo component in the sky so a cool tower edge still has something to contrast against.

## How do the fill lights help?

A directional light alone leaves the facade turned away from the sun completely black. Two low-intensity lights keep the shadow side legible without washing out the noon scene: a hemisphere light at `0.55` and a fill light at `0.28`. Both are constant across `p`, so the change in contrast comes from the sky and key light, not from a sudden light switch at dusk.

The `TowerStatic` reduced-motion fallback uses the same floor constants. A static poster generated from an older, brighter sunset would break the visual continuity for readers who never see the animation, so it is drawn from the same `visibilityFloor(1)` state.

## When should you not use a visibility floor?

If the tower is deliberately a silhouette against a blazing sun — an artistic choice where disappearance *is* the point — clamping warmth and sky dusk will flatten the drama. In that case keep the aggressive sky and instead add a thin rim light or a 1px indigo outline so the silhouette's edge is intentional rather than accidental. This floor is for scenes where the building is the subject.

## What to play with next

In [Dusk Visibility](/inspiration/dusk-visibility) you can drag the vertical bar through the last half of the day and toggle the old orange endpoint to see exactly where the tower was swallowed. For the light's path across the day, read [Why the daylight stopped moving on mobile](/blog/section-weighted-daylight); for the shadow geometry, read [Rotating the tower without breaking its shadow](/blog/tower-yaw-shadow-sweep).

<!--:zh-TW-->

TL;DR：在 `p = 1`，橘色暮空、低仰角橘光與深色塔體暗面落在同一個明度，建築直接消失。我們把仰角下限訂在 18°、主光強度 ≥ 0.70、色溫 ≤ 0.40、暮色天空權重 ≤ 0.55，再加上低強度半球光與補光，把輪廓救回來。

建築 demo 的最後一拍本該最難忘：夕陽壓低、天空轉暖、大樓立在光前面。結果大樓不見了。不是淡出，是整棟消失：捲到最後一段，只剩一片橘色漸層與地面影子，卻看不到投射影子的建築。

## 這個效果做在哪裡

這份暮色可見性修正屬於 [Architecture Studio 作品](/works/architecture-studio)。在[完整可玩 Demo](/demo/architecture-studio)捲到最後一拍，就能看到大樓在暖色暮空前仍保持清晰輪廓。本文記錄這四道下限的取捨；想知道怎麼做，可以參考[暮色可見性靈感條目](/inspiration/暮色可見性)與[靈感庫](/inspiration)。

## 為什麼大樓在暮色裡消失？

三個獨立選擇在 `p = 1` 同時撞在一起：

1. 天空混合幾乎全走到橘色暮色端點（`dusk ≈ 0.98`）。
2. 方向光仰角變低、色溫偏橘，光又弱。
3. 塔體深色鋼材在背光面幾乎不反射這道暖光。

橘天與暖光下的深鋼落在差不多的明度，眼睛找不到任何邊界。拉高曝光不是解法，那會把正午幾段全部洗白。解法必須是「只在一天將盡時生效的下限」。

## 可見性下限是什麼？

我們把約束寫成純函式，並直接拿端點值做測試：

| 量 | 舊端點 | 新下限／上限 | 方向 |
|---|---|---|---|
| 太陽仰角 | 8° | ≥ 18° | 下限 |
| 主光強度 | 0.55 | ≥ 0.70 | 下限 |
| 色溫 warmth | 0.85 | ≤ 0.40 | 上限 |
| 暮色天空權重 | 0.98 | ≤ 0.55 | 上限 |

前三項由 `sunAt(p)` 本身保證：仰角維持 `18 + 42 sin(πp)`、強度限制在 `[0.70, 1]`、warmth 最高 `0.40`。第四項來自天空混合—— Dawn／Noon／Dusk 的高斯加權，`σ = 0.5`，其中正午權重乘上 `2.3`：

```ts
const wDawn = Math.exp(-((p - 0) / 0.5) ** 2)
const wNoon = 2.3 * Math.exp(-((p - 0.5) / 0.5) ** 2)
const wDusk = Math.exp(-((p - 1) / 0.5) ** 2)
const sum = wDawn + wNoon + wDusk
return { dawn: wDawn / sum, noon: wNoon / sum, dusk: wDusk / sum }
```

在 `p = 1`，暮色佔比是 `1 / (e^-4 + 2.3·e^-1 + 1) ≈ 0.54`，剛好壓在 `0.55` 以下。正午項就算在一天盡頭也仍在做事：它替天空留了一點冷靛，讓偏冷的塔體邊緣仍有對比對象。

## 補光扮演什麼角色？

只有方向光時，背光立面會全黑。兩盞低強度燈讓暗面維持可讀，又不會洗掉正午：半球光 `0.55`、補光 `0.28`，兩者對 `p` 都是常數。於是明暗變化完全來自天空與主光，而不會在某一刻突然「開燈」。

`TowerStatic` 的 reduced-motion 降級也用同一組下限常數。若靜態海報沿用舊的艷夕陽，沒看過動畫的讀者會看到另一種色調，所以它由同一個 `visibilityFloor(1)` 狀態繪製。

## 什麼時候不該設可見性下限？

如果你要的是大樓作為逆光剪影、被烈陽「吞掉」本身就是寓意，壓低色溫與暮色權重反而會把戲劇性磨平。那種情況該保留強烈天空，改加一道極細的輪廓光或 1px 靛藍描邊，讓剪影是刻意而非意外。這組下限是為「建築本身就是主角」的場景而設。

## 下一步玩什麼

[暮色可見性](/inspiration/dusk-visibility) 可以拖垂直 bar 走過半天，並切換舊橘端點，直接看到大樓在哪一刻被吞掉。想看光線一整天的路徑，讀[等權重日照進度](/blog/section-weighted-daylight)；想看影子幾何，讀[塔體旋轉與影子同步](/blog/tower-yaw-shadow-sweep)。
