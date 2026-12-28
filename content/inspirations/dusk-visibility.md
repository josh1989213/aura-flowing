---
title: 'Dusk Visibility'
zhTitle: 暮色可見性
slug: dusk-visibility
zhSlug: 暮色可見性
excerpt: A dusk sky and warm low light once swallowed the dark tower at the last beat. Four visibility floors keep every edge readable; switch to the legacy endpoint on stage to see the difference.
zhExcerpt: 暮色天空與低角度暖光原本在最後一拍把深色大樓吞掉。四道可見性下限保住每條邊；在舞台上可切換舊端點直接對照。
stack: [three.js, design]
cover: dusk-visibility-cover.webp
ogImage: dusk-visibility-og.webp
coverAlt: A muted dusk horizon with a crisp indigo-outlined tower silhouette and five luminance bands on washi, a vermilion AF seal at the lower right.
publishedAt: 2026-12-28T12:15:00.000Z
sourceProject: architecture-studio
sourcePath: apps/web/lib/motion/daylight-cluster.ts
status: published
---

The tower at 18° elevation, against a sky that never turns fully orange. Drag the vertical bar through the last half of the day, then toggle the old endpoint to see what the visibility floors prevent.

## Where this effect lives

This stage is a 2D concentration of the visibility floors in the [Architecture Studio](/works/architecture-studio) showcase. Toggle the legacy endpoint in [the full playable demo](/demo/architecture-studio) to see the same dusk lighting in three dimensions. The shared constants and scene lighting are explained here and in the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: dusk-visibility
caption: Drag the indigo vertical scrollbar on the right of the stage down to move from noon to dusk and up to return, or focus the bar and use Arrow Up/Down, PageUp/PageDown, Home and End. Use the "Old endpoint" button to compare the legacy orange dusk that swallowed the tower. On the wall, hovering the cover runs a steady three-second noon-to-dusk preview.
code: |
  const wDawn = Math.exp(-((p - 0) / 0.5) ** 2)
  const wNoon = 2.3 * Math.exp(-((p - 0.5) / 0.5) ** 2)
  const wDusk = Math.exp(-((p - 1) / 0.5) ** 2)
  const dusk = wDusk / (wDawn + wNoon + wDusk) // <= 0.55 at p = 1
  const visible = elevation >= 18 && intensity >= 0.70 && warmth <= 0.40 && dusk <= 0.55
```

## How to play it

Drag the indigo bar down to move from noon toward dusk, and up to return. The readout shows the live `dusk` share against its `0.55` cap and whether the tower passes the floor (`VISIBLE`). Press the **Old endpoint** button to swap in the legacy values (`elevation 8°`, `intensity 0.55`, `warmth 0.85`, `dusk 0.98`): the sky turns orange and the tower's outline is swallowed. Press **New floor** to restore the readable dusk.

## What are you looking at

The sky is a Gaussian blend of dawn, noon and dusk with `σ = 0.5`; noon carries a `2.3` multiplier so its cool indigo never fully leaves, even at `p = 1`. That keeps `skyAt(1).dusk ≈ 0.54`, under the `0.55` limit.

Five horizontal luminance bands on the right encode the contrast range the tower must survive. The tower itself keeps a 1px indigo outline matched to `--indigo-300` (6.30 AA on dark), the same edge that `TowerStatic` uses for reduced-motion readers:

```ts
export function visibilityFloor(p: number, endpoint = null): VisibilityState {
  const sun = sunAt(p)
  const state = endpoint ?? {
    elevation: sun.elevation,
    intensity: sun.intensity,
    warmth: sun.warmth,
    skyDusk: skyWeights(p).dusk,
  }
  return {
    ...state,
    visible:
      state.elevation >= 18 &&
      state.intensity >= 0.70 &&
      state.warmth <= 0.40 &&
      state.skyDusk <= 0.55,
  }
}
```

Two constant, low-intensity lights — hemisphere `0.55` and fill `0.28` — keep the shadow facade legible without bleaching noon.

## FAQ

### Why was the tower invisible at the end?
Orange sky, low orange key light and dark steel all landed at the same luminance. The floor lifts sun elevation and intensity while capping warmth and dusk share, so the tower always has an edge to contrast against.

### Why does noon still affect the sky at p = 1?
The Gaussian noon weight is multiplied by `2.3`. At `p = 1` it still contributes `2.3·e^-1 ≈ 0.85` against dusk's `1`, capping dusk near `0.54`.

### Does the reduced-motion fallback use the same lighting?
Yes. `TowerStatic` is generated from `visibilityFloor(1)` so readers who never see the animation get the same readable dusk, not an older brighter sunset.

## When not to use it

If the building is meant to be swallowed by a blazing sun as a deliberate silhouette, do not clamp warmth and sky dusk — instead add a thin rim light or a 1px indigo outline so the disappearance reads as intent, not a contrast bug.

## Development journey

For the luminance collision, the four floors and `TowerStatic` parity, read [How we kept the tower visible at dusk](/blog/dusk-tower-visibility). Cluster siblings: [Section-Weighted Daylight](/inspiration/section-weighted-daylight) and [Tower Yaw × Shadow Sweep](/inspiration/tower-yaw-shadow-sweep).

<!--:zh-TW-->

18° 仰角的大樓，背著一片不會全橘的天空。拖曳垂直 bar 走過半天，再切到舊端點，直接看可見性下限擋住了什麼。

## 這個效果做在哪裡

本頁舞台是 [Architecture Studio 作品](/works/architecture-studio) 可見性下限的 2D 濃縮版；在[完整可玩 Demo](/demo/architecture-studio)切換舊端點，就能看到同一組暮色燈光在 3D 場景裡的差別。共用常數與場景燈光的說明都在本頁與[靈感庫](/inspiration)。

```demo
mode: inline
inlineKey: dusk-visibility
caption: 拖曳舞台右側靛藍垂直捲軸 bar 往下從正午走到暮色、往上返回；或聚焦 bar 後用上下方向鍵、PageUp/PageDown、Home/End 操作。按「舊端點」按鈕對照當初吞掉大樓的橘色暮色。在展牆上，hover 封面會以均速預覽正午到暮色。
code: |
  const wDawn = Math.exp(-((p - 0) / 0.5) ** 2)
  const wNoon = 2.3 * Math.exp(-((p - 0.5) / 0.5) ** 2)
  const wDusk = Math.exp(-((p - 1) / 0.5) ** 2)
  const dusk = wDusk / (wDawn + wNoon + wDusk) // p = 1 時 <= 0.55
  const visible = elevation >= 18 && intensity >= 0.70 && warmth <= 0.40 && dusk <= 0.55
```

## 怎麼玩

拖曳靛藍 bar 往下從正午走到暮色、往上返回。讀數會即時顯示 `dusk` 佔比與 `0.55` 上限，以及塔體是否通過下限（`VISIBLE`）。按 **舊端點** 切換成當年的數值（`仰角 8°`、`強度 0.55`、`warmth 0.85`、`dusk 0.98`）：天空轉橘、大樓輪廓被吞掉。按 **新下限** 恢復可讀的暮色。

## 你看到的是什麼

天空是 dawn／noon／dusk 的高斯混合，`σ = 0.5`；正午權重乘 `2.3`，冷靛就算在 `p = 1` 也不會完全退場，使 `skyAt(1).dusk ≈ 0.54`，壓在 `0.55` 以下。

右側五道水平亮度帶標出塔體必須存活的對比範圍。塔體保留 1px 靛藍描邊，對照 `--indigo-300`（暗底 6.30 AA），與 reduced-motion 讀者看到的 `TowerStatic` 同源：

```ts
export function visibilityFloor(p: number, endpoint = null): VisibilityState {
  const sun = sunAt(p)
  const state = endpoint ?? {
    elevation: sun.elevation,
    intensity: sun.intensity,
    warmth: sun.warmth,
    skyDusk: skyWeights(p).dusk,
  }
  return {
    ...state,
    visible:
      state.elevation >= 18 &&
      state.intensity >= 0.70 &&
      state.warmth <= 0.40 &&
      state.skyDusk <= 0.55,
  }
}
```

兩盞低強度常數燈——半球光 `0.55`、補光 `0.28`——讓背光面維持可讀，又不會洗掉正午。

## 常見問題

### 為什麼最後一拍大樓不見了？
橘天、低角度橘光與深色鋼材落在同一個明度。下限抬高仰角與主光強度、壓住色溫與暮色佔比，讓塔體永遠有可對比的邊。

### 為什麼 p = 1 時正午還在影響天空？
高斯正午權重乘了 `2.3`，在 `p = 1` 仍有 `2.3·e^-1 ≈ 0.85`，對上暮色的 `1`，因此暮色最多約 `0.54`。

### reduced-motion 降級用同一套光嗎？
是。`TowerStatic` 由 `visibilityFloor(1)` 狀態繪製，沒看過動畫的讀者拿到的也是同一個可讀暮色，而不是舊的艷夕陽。
是。`TowerStatic` 由 `visibilityFloor(1)` 狀態繪製，沒看過動畫的讀者拿到的也是同一個可讀暮色，而不是舊的艷夕陽。

## 什麼時候不要用

若大樓被烈陽吞掉、化成剪影就是作品意圖，別壓色溫與暮色佔比；改加一道極細輪廓光或 1px 靛藍描邊，讓「消失」是刻意而非對比 bug。

## 開發歷程

明度碰撞、四道下限與 `TowerStatic` 一致性，見[暮色大樓可見性](/blog/dusk-tower-visibility)。集群另兩則：[等權重日照](/inspiration/section-weighted-daylight)、[塔體微轉影子掃動](/inspiration/tower-yaw-shadow-sweep)。
