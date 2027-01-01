---
title: 'Joystick Cup Slosh'
zhTitle: 搖桿傾杯液面晃動
slug: joystick-cup-slosh
zhSlug: 搖桿傾杯
excerpt: A 360-degree joystick tilts a coffee cup by at most 2.5 degrees, and a damped harmonic oscillator makes the liquid trail the hand. Hold the stick at the left or right edge for 0.35 seconds to turn the cup quickly; release springs back to front.
zhExcerpt: 360° 搖桿把咖啡杯傾角限制在 ±2.5°，二階阻尼諧振子讓液面落後於手。搖桿推到左右邊停留 0.35 秒就快速轉杯，放開彈簧回正。
stack: [three.js, shaders, motion]
cover: joystick-cup-slosh-cover.webp
ogImage: joystick-cup-slosh-og.webp
coverAlt: A hand-inked tilted coffee cup with rippled crema and a joystick on the lower left pointing into the surface on washi, a vermilion AF seal at the lower right.
publishedAt: 2027-01-02T11:15:00.000Z
sourceProject: coffee-brand
sourcePath: apps/web/lib/motion/coffee-cup.ts
status: published
---

TL;DR: A joystick feels like a hand instead of a turntable when tilt is clamped to a ±2.5° vector, the liquid is a damped oscillator coupled to angular acceleration, and horizontal edge rotation only begins after a 0.35-second dwell.

## Where this effect lives

This stage is a 2D concentration of the joystick and slosh physics in [Coffee Brand](/works/coffee-brand); the full three.js cup, latte-art shader, steam and 15:30–17:00 riverside story live in [the playable demo](/demo/coffee-roastery). For the making-of — lathe profiles, CanvasTexture aspect ratio and SDF city reflections — read [Building the coffee cup in three.js](/blog/coffee-cup-threejs) or browse the [inspiration library](/inspiration).

```demo
mode: inline
inlineKey: coffee-cup-slosh
caption: Drag the joystick at the lower left to sway the enlarged, centered cup and see the liquid pile up against one wall and rock back. Push and hold the stick fully left or right for 0.35 seconds to turn the cup at 120°/s while the handle stays joined to the wall; release to spring back to front. Tap the stage to stir the surface. On the wall, hovering the cover plays a three-second tilt and turn sweep. Under reduced motion the cup rests still.
code: |
  export const CUP_TILT_LIMIT_DEG = 2.5
  export const SLOSH_OMEGA = 3.15
  export const SLOSH_DAMPING = 1.05
  export const SLOSH_COUPLING = 0.62
  export function yawInputForStick(stick: Vec2, heldMs: number): -1 | 0 | 1 {
    if (heldMs < 350) return 0
    if (Math.abs(stick.x) < 0.65) return 0
    if (Math.abs(stick.x) < Math.abs(stick.y) * 1.5) return 0
    return stick.x > 0 ? 1 : -1
  }
```

## How to play it

Drag anywhere on the stage to move the joystick knob: the enlarged cup rests at the center of the stage, with the rim, liquid and handle drawn as one piece so no element drifts away from its anchor. The cup tilts by a vector capped at 2.5° and the crema sloshes visibly toward one wall, rippling and oscillating back after release. Push the stick to the left or right edge and hold for at least 0.35 seconds to start a 120°/s turn, capped at ±180°; release and the cup returns to front at 90°/s while the stick springs back with a `0.82` factor per 60fps frame. The handle swaps sides past 90° and the cafe stamp sweeps across the cup belly as it turns. Tap without dragging to stir the surface. On `/inspiration`, hovering this entry's cover runs a deterministic three-second tilt and turn sweep with no pointer input; reduced motion shows one resting frame and loads no timers.

## How does a stick become a 2.5-degree tilt

A pointer delta divided by a 44px joystick radius becomes a unit vector through `clampVec2`, so diagonal drags stay on a circle rather than a square. Multiplying by `CUP_TILT_LIMIT_DEG` produces the requested tilt; `cupTiltVec2` then adds three incommensurate hand-sway sines (`0.43`, `1.07`, `1.71` rad/s) plus an optional tap impulse, and clamps the resulting **vector length** — not each axis separately — to 2.5°. Clamping the length means a corner drag cannot secretly tilt 3.5° diagonally.

```ts
export function vec2ToDeg(v: Vec2): Vec2 {
  return { x: v.x * CUP_TILT_LIMIT_DEG, y: v.y * CUP_TILT_LIMIT_DEG }
}
```

The small angle is deliberate. A coffee cup held in a hand barely moves, and over 2.5° the liquid's slosh reads as weight rather than as a shaking container.

## Why the liquid trails the cup

`sloshStep` is a second-order damped harmonic oscillator driven by the cup's angular acceleration:

```ts
const spring = -SLOSH_OMEGA ** 2 * state.s - 0.55 * state.s ** 2 * Math.abs(state.s)
const damping = -2 * SLOSH_DAMPING * state.v
const a = spring + damping + SLOSH_COUPLING * angularAccel
```

With `SLOSH_OMEGA = 3.15`, `SLOSH_DAMPING = 1.05` and `SLOSH_COUPLING = 0.62`, even a ±2.5° hand sway piles the liquid up to ±0.3 against a wall and lets it rock back several times on release, while the displacement stays capped at ±0.3 and the frame delta at `1/30` so a background tab cannot inject a huge integration step. The nonlinear spring term softens large swings. On the surface, `liquidSurfaceAt(r, phi, slosh, t)` turns that scalar into a directional tilt `slosh · r · cos(phi) · 1.4`, a travelling wave, a standing wave and a wall meniscus; the canvas tilts the clipped crema ellipse with the slosh and displaces each ripple ring by the difference between the east and west wave heights, so the liquid visibly climbs one wall instead of staying concentric. In the 3D demo a two-axis version of the same oscillator drives both the mesh vertices and the latte-art shader warp, so the foam and the liquid move as one body.

## Why rotation needs a 0.35-second dwell

Directly mapping the stick's horizontal offset into yaw made the first version feel like a turntable: brushing the edge spun the cup immediately. `yawInputForStick` adds two gates on top of the edge threshold `0.65`: the horizontal component must dominate the vertical one by `YAW_DOMINANCE = 1.5`, and the edge state must persist for `YAW_HOLD_MS = 350`. Only then does `stepYaw` integrate at 120°/s up to ±180°; with no input it unwinds to 0 at 90°/s. The canvas projects that yaw onto the handle (which swaps sides past 90°), the sweeping cafe stamp and vertical flutes, and the rim parallax, so a turn is unmistakable. Short drags sway the cup, deliberate holds turn it.

```ts
export function stepYaw(currentDeg: number, dir: -1 | 0 | 1, dt: number): number {
  const h = Math.min(Math.max(dt, 0), 1 / 30)
  if (dir !== 0) return clamp(currentDeg + dir * YAW_TURN_RATE * h, -YAW_LIMIT_DEG, YAW_LIMIT_DEG)
  if (currentDeg > 0) return Math.max(0, currentDeg - YAW_RETURN_RATE * h)
  if (currentDeg < 0) return Math.min(0, currentDeg + YAW_RETURN_RATE * h)
  return 0
}
```

## Why touch-action is scoped to the stick

On a phone, `touch-action: none` over the whole stage would trap vertical page scrolling. The control applies it only to the joystick region, so dragging inside the stick moves the cup while swiping anywhere else still scrolls the page. `DeviceOrientationEvent` permission is requested on the first pointerdown, never on load, and its ±3° deadband removes resting drift before the tilt vector is added to the stick.

## When not to use this pattern

Do not use a dwell-gated joystick for direct manipulation where the user expects immediate rotation — a product configurator or a 360° model viewer needs 1:1 stick-to-yaw mapping. The 0.35-second gate is only right when rotation is a secondary affordance of a primarily calm scene. Likewise, if `prefers-reduced-motion: reduce` is active, do not load three.js or start a rAF loop: show the cup's resting frame and let the reader read the math instead.

## How this was checked

Fifteen unit cases cover vector clamping, the 44px pointer mapping, the tilt budget, oscillator damping and `dt` clamping, the shorter yaw dwell gate, symmetric left/right yaw integration and spring return, plus the right-then-left three-second preview timeline. The article stage was checked in the browser with drag, edge-hold turn and release; forced reduced motion renders one static frame with no animation loop.

<!--:zh-TW-->

TL;DR: 搖桿要像手而不是轉盤，關鍵是三件事：傾角以向量夾在 ±2.5°、液面是耦合角加速度的阻尼諧振子、水平推邊得停留 0.35 秒才准快速轉杯。

## 這個效果做在哪裡

本頁舞台是 [Coffee Brand](/works/coffee-brand) 裡搖桿與液面物理的 2D 濃縮版；完整的 three.js 杯子、拉花 shader、蒸氣與 15:30–17:00 河岸敘事在[可玩 demo](/demo/coffee-roastery)。杯身剖面、貼圖比例與 SDF 城市倒影的製作過程，見[〈用 three.js 做那杯咖啡〉](/zh-TW/blog/咖啡杯建模)或[靈感庫](/inspiration)。

```demo
mode: inline
inlineKey: coffee-cup-slosh
caption: 拖曳左下角搖桿讓放大置中的咖啡杯輕搖，液面貼合杯口、明顯往一側堆高並來回盪；把搖桿推到最左或最右停住 0.35 秒，杯子會以 120°/s 轉動、杯耳緊貼杯壁換邊，放開彈簧回正。輕點舞台可以攪動液面。展牆上 hover 封面會跑三秒傾杯與左右轉杯。reduced motion 下杯子靜止。
code: |
  export const CUP_TILT_LIMIT_DEG = 2.5
  export const SLOSH_OMEGA = 3.15
  export const SLOSH_DAMPING = 1.05
  export const SLOSH_COUPLING = 0.62
  export function yawInputForStick(stick: Vec2, heldMs: number): -1 | 0 | 1 {
    if (heldMs < 350) return 0
    if (Math.abs(stick.x) < 0.65) return 0
    if (Math.abs(stick.x) < Math.abs(stick.y) * 1.5) return 0
    return stick.x > 0 ? 1 : -1
  }
```

## 怎麼玩

在舞台上拖曳就能移動搖桿：放大置中的咖啡杯以 2.5° 為上限傾斜，杯口、液面與杯耳共用同一座標系不分离，液面貼著杯口明顯往一側堆高、來回震盪才平息。把搖桿推到底並停滿 0.35 秒，才會以 120°/s 轉杯、上限 ±180°；放開以 90°/s 回正，搖桿頭以每 60fps 幀 `0.82` 的彈簧係數回中。杯子旋轉時杯耳始终從杯壁銜接並在 90° 後換到另一側，正面商標與陶紋跟著掃過杯腹。不拖曳而輕點一下可以攪動液面。在 `/inspiration` 展牆上 hover 這則封面會跑一段三秒、不讀游標的傾杯與左右轉杯；reduced motion 只顯示一帧靜止畫面，不建立 timer。

## 搖桿怎麼換成 2.5° 傾角

游標位移除以 44px 搖桿半徑，經 `clampVec2` 成正圓內的單位向量，斜向拖曳不會走成方形。乘上 `CUP_TILT_LIMIT_DEG` 得到要求的傾角；`cupTiltVec2` 再疊三組互不成整數比的手搖正弦（`0.43`、`1.07`、`1.71` rad/s）與選用的點擊脈衝，最後夾制的是**向量總長**而不是個別軸，避免對角拖曳偷渡出 3.5°。

```ts
export function vec2ToDeg(v: Vec2): Vec2 {
  return { x: v.x * CUP_TILT_LIMIT_DEG, y: v.y * CUP_TILT_LIMIT_DEG }
}
```

角度刻意壓得很小。手端咖啡幾乎不怎麼動，2.5° 以內的液面晃動讀起來是重量，不是容器在抖。

## 液面為什麼會落後

`sloshStep` 是二階阻尼諧振子，由杯身角加速度驅動：

```ts
const spring = -SLOSH_OMEGA ** 2 * state.s - 0.55 * state.s ** 2 * Math.abs(state.s)
const damping = -2 * SLOSH_DAMPING * state.v
const a = spring + damping + SLOSH_COUPLING * angularAccel
```

`SLOSH_OMEGA = 3.15`、`SLOSH_DAMPING = 1.05`、`SLOSH_COUPLING = 0.62`，位移夾在 ±0.3、`dt` 夾在 `1/30`，避免分頁切到背景後一次積分 step 過大而炸開；非線性彈簧項讓大幅晃動收得柔一點，放開後仍來回盪幾次。液面函式 `liquidSurfaceAt(r, phi, slosh, t)` 把純量轉成方向性傾斜 `slosh · r · cos(phi) · 1.4`，加上行進波、駐波與壁面彎月面；Canvas 把裁在杯口內的液面跟著 slosh 傾斜、讓各圈波紋依東西兩側高度差偏移，所以會看見咖啡往杯壁擠、再回彈。完整 3D demo 用雙軸版本的同一個諧振子同時推液面頂點與拉花 UV 扭曲，所以奶泡和咖啡是一體在動。

## 為什麼旋轉要等 0.35 秒

第一版直接拿搖桿水平值轉杯，手感就像轉盤：稍微碰到邊緣就轉起來。`yawInputForStick` 在 `0.65` 邊緣門檻外再加兩道：水平分量得比垂直分量主導 `YAW_DOMINANCE = 1.5` 倍，且邊緣狀態要保持 `YAW_HOLD_MS = 350` 毫秒才准動；之後由 `stepYaw` 以 120°/s 積分、上限 ±180°，沒有輸入時以 90°/s 回正。Canvas 把 yaw 投影到杯耳換邊、正面商標與陶紋橫掃、杯口液面視差，讓左右旋轉一眼可辨。短拖只搖杯，刻意推到底停住才轉杯。

```ts
export function stepYaw(currentDeg: number, dir: -1 | 0 | 1, dt: number): number {
  const h = Math.min(Math.max(dt, 0), 1 / 30)
  if (dir !== 0) return clamp(currentDeg + dir * YAW_TURN_RATE * h, -YAW_LIMIT_DEG, YAW_LIMIT_DEG)
  if (currentDeg > 0) return Math.max(0, currentDeg - YAW_RETURN_RATE * h)
  if (currentDeg < 0) return Math.min(0, currentDeg + YAW_RETURN_RATE * h)
  return 0
}
```

## 為什麼 touch-action 只給搖桿

手機上若讓整個舞台 `touch-action: none`，直向捲頁面會被吃掉。控制項只把這條設在搖桿區，區內拖曳搖杯、區外滑動照樣捲頁。`DeviceOrientationEvent` 權限只在第一次 pointerdown 時請求，不在載入時彈窗；±3° 死區先濾掉靜止漂移，再把傾斜向量疊到搖桿上。

## 什麼時候不要用這套設計

如果畫面本來就是要 1:1 直接旋轉的產品檢視器或 360° 模型，不要用停留門檻，那是延遲不是手感；0.35 秒門檻只適合「旋轉是次要動作、主調是安靜」的場景。同理，`prefers-reduced-motion: reduce` 時不要載入 three.js、也不要開 rAF 迴圈，直接顯示杯子的靜止第一幀，讓讀者讀算式就好。

## 怎麼確認的

十八個單元案例涵蓋向量夾制、44px 游標映射、傾角上限、諧振子阻尼與 `dt` 夾制、放大後的液面晃動與左右高度差、縮短的 yaw 停留門檻、左右對稱的 yaw 積分與彈簧回正，以及先右轉再左轉的三秒預覽時間軸。文章舞台在瀏覽器實際測過拖曳、液面撞壁回彈、推邊轉杯與放開回正；強制 reduced motion 只繪出單一靜止幀、不建立動畫迴圈。
