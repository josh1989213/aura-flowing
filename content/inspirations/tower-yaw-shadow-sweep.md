---
title: 'Tower Yaw × Shadow Sweep'
zhTitle: 塔體微轉影子掃動
slug: tower-yaw-shadow-sweep
zhSlug: 塔體微轉影子掃動
excerpt: A 12-degree tower yaw and a 150-degree sun azimuth driven by one scroll progress. Drag the vertical bar to see the ground shadow sweep while the tower turns only slightly — and why the shadow ignores the yaw.
zhExcerpt: 12 度塔體微轉與 150 度太陽方位共用一條捲動進度。拖曳垂直 bar，看地面影子大幅掃過而大樓只微微轉動，以及影子為什麼不跟著塔體轉。
stack: [three.js, motion]
cover: tower-yaw-shadow-sweep-cover.webp
ogImage: tower-yaw-shadow-sweep-og.webp
coverAlt: A gridded tower elevation above five ground shadow bands sweeping from left to right on washi, a vermilion AF seal at the lower right.
publishedAt: 2026-12-28T11:15:00.000Z
sourceProject: architecture-studio
sourcePath: apps/web/lib/motion/daylight-cluster.ts
status: published
---

One `p`, two different physical quantities. The tower turns a finite 12° while its ground shadow sweeps right to left across the plane, following `G = B − (H / S_y)(S_x, S_z)`.

## Where this effect lives

This stage is a 2D concentration of the same `p` used by the [Architecture Studio](/works/architecture-studio) showcase; the full 3D tower, shadow map and five scrolling sections live in [the playable demo](/demo/architecture-studio). The shared math and the real scene are explained here and across the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: tower-shadow
caption: Drag the indigo vertical scrollbar on the right of the stage down to advance dawn to dusk and up to rewind, or focus the bar and use Arrow Up/Down, PageUp/PageDown, Home and End. On the wall, hovering the cover runs a steady three-second preview of the morning half of the sweep.
code: |
  const elevation = 18 + 42 * Math.sin(Math.PI * p)
  const azimuth = -75 + 150 * p
  const r = 30 + 10 * p
  const S = [Math.cos(e) * Math.sin(a) * r, Math.sin(e) * r, Math.cos(e) * Math.cos(a) * r]
  const G = { x: B - (H / S.y) * S.x, z: -(H / S.y) * S.z }
  const yaw = 12 * p
```

## How to play it

Drag the indigo bar down and watch the white tower shear gently as its yaw goes `0° → 12°`, while the indigo ground shadow sweeps across the floor from far right (`G_x − B_x ≈ +29.5`) through noon (`0`) to far left (`−29.5`). Drag back up to rewind; both motions are pure functions of `p`. The bar also steps with `ArrowUp` / `ArrowDown`, `PageUp` / `PageDown`, `Home` and `End`.

## What are you looking at

The sun vector `S(p)` comes from three curves: `e(p) = 18° + 42° sin(πp)`, `a(p) = −75° + 150°p`, `r(p) = 30 + 10p`. The shadow's ground point is `G = B − (H / S_y)(S_x, S_z)`. Because `S_y = sin(e)·r ≥ 9.3`, there is no divide-by-zero anywhere on the timeline.

Tower yaw is deliberately independent: `θ_T(p) = 12°p`. It changes the facade's perspective, not the light ray. The readout `S_y` and `theta` shows both live.

| p | e (deg) | a (deg) | G_x − B_x | θ_T (deg) | a_shadow − θ_T (deg) |
|---|---|---|---|---|---|
| 0.00 | 18 | −75 | +29.48 | 0.0 | 105.0 |
| 0.25 | 47.7 | −37.5 | +10.37 | 3.0 | 139.5 |
| 0.50 | 60 | 0 | 0.00 | 6.0 | 174.0 |
| 0.75 | 47.7 | +37.5 | −10.37 | 9.0 | 208.5 |
| 1.00 | 18 | +75 | −29.48 | 12.0 | 243.0 |

The rightmost column rises strictly from 105° to 243°. That is why the scene reads as time passing, not as a building wobbling.

The shadow map is rebaked whenever any of the three angles moves past `0.5°`:

```ts
export function shadowRebakeNeeded(prev: AngleState, next: AngleState): boolean {
  return (
    Math.abs(next.azimuth - prev.azimuth) > 0.5 ||
    Math.abs(next.elevation - prev.elevation) > 0.5 ||
    Math.abs(next.yaw - prev.yaw) > 0.5
  )
}
```

## FAQ

### Doesn't rotating the building rotate its shadow?
No. Shadow direction is set by the sun's azimuth (`a + 180°`), not the building's own axis. Yaw changes which facade is lit and therefore the outline of the shadow, not its bearing.

### Why is sway kept out of azimuth?
A degree of azimuth wobble is invisible in the sky but, with `H / S_y > 30` at low sun, it slides the ground shadow by several metres. `sway` is restricted to `warmth` and `intensity`.

### Can S_y ever reach zero?
No. Minimum sun elevation is 18° and distance is at least 30, so `S_y ≥ 30·sin(18°) ≈ 9.27` — safely away from a singularity.

## When not to use it

Avoid finite yaw on a facade with readable signage or tight typography; 12° skews text and makes the shadow outline harder to reason about. For a pure elevation study set `θ_T = 0` and let the shadow carry the entire sweep.

## Development journey

For the sway bug, the yaw-inclusive rebake condition and the sampled angle table, read [Rotating the tower without breaking its shadow](/blog/tower-yaw-shadow-sweep). Cluster siblings: [Section-Weighted Daylight](/inspiration/section-weighted-daylight) and [Dusk Visibility](/inspiration/dusk-visibility).

<!--:zh-TW-->

同一條 `p`，兩個不同的物理量。大樓有限微轉 12°，地面影子卻由右向左大幅掃過，服從 `G = B − (H / S_y)(S_x, S_z)`。

## 這個效果做在哪裡

本頁舞台是 [Architecture Studio 作品](/works/architecture-studio) 同一條 `p` 的 2D 濃縮版；完整 3D 塔景、陰影圖與五段捲動在[可玩 Demo](/demo/architecture-studio)裡。共用算式與真實場景的說明都在本頁與[靈感庫](/inspiration)。

```demo
mode: inline
inlineKey: tower-shadow
caption: 拖曳舞台右側靛藍垂直捲軸 bar 往下從黎明走到黃昏、往上回捲；或聚焦 bar 後用上下方向鍵、PageUp/PageDown、Home/End 操作。在展牆上，hover 封面會以均速預覽影子掃動的前半段。
code: |
  const elevation = 18 + 42 * Math.sin(Math.PI * p)
  const azimuth = -75 + 150 * p
  const r = 30 + 10 * p
  const S = [Math.cos(e) * Math.sin(a) * r, Math.sin(e) * r, Math.cos(e) * Math.cos(a) * r]
  const G = { x: B - (H / S.y) * S.x, z: -(H / S.y) * S.z }
  const yaw = 12 * p
```

## 怎麼玩

拖曳 bar 往下，白色塔體跟著 `0° → 12°` 輕微錯位，靛藍地面影子則從最右（`G_x − B_x ≈ +29.5`）經正午 `0` 掃到最左（`−29.5`）。往上拖原路回捲，兩者都是 `p` 的純函式。bar 也支援 `ArrowUp`／`ArrowDown`／`PageUp`／`PageDown`／`Home`／`End`。

## 你看到的是什麼

太陽向量 `S(p)` 由三條曲線決定：`e(p) = 18° + 42° sin(πp)`、`a(p) = −75° + 150°p`、`r(p) = 30 + 10p`。影子落點是 `G = B − (H / S_y)(S_x, S_z)`。因為 `S_y = sin(e)·r ≥ 9.3`，整條時間軸都不會除零。

塔體微轉刻意獨立：`θ_T(p) = 12°p`。它改的是立面透視，不是光線。讀數會即時顯示 `S_y` 與 `theta`。

| p | e (度) | a (度) | G_x − B_x | θ_T (度) | a_shadow − θ_T (度) |
|---|---|---|---|---|---|
| 0.00 | 18 | −75 | +29.48 | 0.0 | 105.0 |
| 0.25 | 47.7 | −37.5 | +10.37 | 3.0 | 139.5 |
| 0.50 | 60 | 0 | 0.00 | 6.0 | 174.0 |
| 0.75 | 47.7 | +37.5 | −10.37 | 9.0 | 208.5 |
| 1.00 | 18 | +75 | −29.48 | 12.0 | 243.0 |

最右欄從 105° 嚴格升到 243°，所以畫面讀起來是時間在走，而不是大樓在晃。

只要三個角度任一項超過 `0.5°`，就重烘陰影圖：

```ts
export function shadowRebakeNeeded(prev: AngleState, next: AngleState): boolean {
  return (
    Math.abs(next.azimuth - prev.azimuth) > 0.5 ||
    Math.abs(next.elevation - prev.elevation) > 0.5 ||
    Math.abs(next.yaw - prev.yaw) > 0.5
  )
}
```

## 常見問題

### 大樓旋轉，影子不是也該跟著轉嗎？
不是。影子方位由太陽決定（`a + 180°`），不是大樓自身軸線。微轉會改受光面、進而改影子輪廓，但不改方位。

### 為什麼 sway 不進方位？
方位抖一度，在天空幾乎看不出；但低太陽時 `H / S_y > 30`，地面影子會滑好幾公尺。sway 只留給 `warmth` 與 `intensity`。

### S_y 可能變成零嗎？
不會。最低仰角 18°、距離至少 30，所以 `S_y ≥ 30·sin(18°) ≈ 9.27`，離奇點很遠。

## 什麼時候不要用

立面有可讀招牌或緊密字體時別加有限微轉：12° 會讓字歪、影子輪廓也更難推論。純立面研究可令 `θ_T = 0`，把全部掃動交給影子。

## 開發歷程

sway bug、含 yaw 的重烘條件與角度取樣表，見[塔體旋轉與影子同步](/blog/tower-yaw-shadow-sweep)。集群另兩則：[等權重日照](/inspiration/section-weighted-daylight)、[暮色可見性](/inspiration/dusk-visibility)。
