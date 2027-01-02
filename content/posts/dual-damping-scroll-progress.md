---
title: One Scroll Variable, Four Slow Clocks
zhTitle: 一條捲動變數，四個慢時鐘
slug: dual-damping-scroll-progress
zhSlug: 雙遲滯捲動進度
excerpt: The riverside coffee demo drives its 3D camera, SVG far bank, story copy and dusk sky from one reversible progress value, but gives the far layer half the damping of the mid layer and commits React state only when the frame moves by 0.004.
zhExcerpt: 河岸咖啡 demo 用一條可逆進度同時 drive 3D 相機、SVG 遠景、文字與黃昏天色，但遠景阻尼只有中景一半，而且進度變化不到 0.004 就不提交 React state。
category: process
tags: [three.js, motion, performance]
cover: dual-damping-scroll-progress-cover.webp
ogImage: dual-damping-scroll-progress-og.webp
coverAlt: Two stepped response curves on washi paper, a fast indigo line and a slower pale indigo line trailing behind a dotted target, with five section ticks and a vermilion AF seal at the upper right.
publishedAt: 2027-01-02T12:00:00.000Z
sourceProject: coffee-brand
sourcePath: apps/demos/coffee-roastery/src/App.tsx
status: published
---

TL;DR: Give every layer the same raw scroll target, but damp each layer at its own rate — `0.07` for the mid plane, `0.035` for the far bank — and only commit React state when a damped value moves by at least `0.004`. Depth comes from the lag between clocks, not from extra scroll listeners or per-frame re-renders.

## Where this effect lives

This choreography belongs to [Coffee Brand](/works/coffee-brand), the riverside café demo — scroll through [the full interactive demo](/demo/coffee-roastery) to feel the far bank arrive half a beat later than the cup. This article records the scroll-progress architecture behind that slow afternoon. For a hands-on version you can scrub yourself, open [Dual-Damping Scroll Progress](/inspiration/dual-damping-progress) in the [inspiration library](/inspiration); for the cup itself, read [Building the coffee cup in three.js](/blog/coffee-cup-threejs).

## Why does one scroll ruler make the far bank feel stiff?

A single damped progress value makes every layer reach its target together. In the coffee demo, the camera, the cup, the SVG riverbank and the story copy all read from `scrollY / (scrollHeight - innerHeight)` mapped into `p ∈ [0,1]`. With one `lerp` factor for all of them, a fast flick of the wheel snaps the far buildings forward at exactly the same speed as the foreground cup: the scene feels like a flat diorama pushed by a slider, not a terrace with distance.

The fix is not more state. It is two damped values derived from the same raw `p`:

```ts
const PROGRESS_DAMPING = 0.07   // mid plane: cup, story copy, lighting
const FAR_DAMPING = 0.035       // far bank: skyline, bridge, river mist

damped += (goal - damped) * PROGRESS_DAMPING
farDamped += (goal - farDamped) * FAR_DAMPING
if (Math.abs(goal - damped) < 0.0004) damped = goal
if (Math.abs(goal - farDamped) < 0.0004) farDamped = goal
```

Both converge to the same `goal`, so scrolling forward and backward recomputes the same state instead of accumulating drift. The `0.0004` snap stops the asymptotic tail from running forever.

## How do two damping constants create depth?

The slower clock makes nearer objects arrive first and distant objects settle last, which is how parallax behaves when you move your head. In the demo the mid value drives the cup's camera pose, closeup amount and city glow; the far value drives the SVG riverbank's vertical parallax and the late-stage backdrop dimming. During a fast scroll the skyline trails by roughly one visual beat, then catches up.

It also changes the closeup choreography. `parallaxOffsets(farP, midP, closeup)` multiplies both offsets by `1 - closeup * 0.5`, so when the camera pushes into the cup rim, the background stops fighting the coffee for attention. The numbers are small — 18px far, 42px mid — because the depth cue comes from the timing difference, not from large translations.

## Why not call setState every frame?

React commits are the expensive part of a scroll-driven scene, not the arithmetic. The animation loop runs on `requestAnimationFrame`, but only calls `setP(value)` when either damped value has moved by `0.004` or at the exact endpoints:

```ts
if (
  Math.abs(value - lastRenderedP) >= 0.004 ||
  Math.abs(farValue - lastFarP) >= 0.004 ||
  value === 0 ||
  value === 1
) {
  setP(value)
}
```

In the same commit block the loop writes seven CSS custom properties straight onto the stage root — `--closeup`, `--closeup-text-scale`, `--story-opacity`, `--parallax-far`, `--parallax-mid`, `--city-glow` and `--backdrop-dim`. SVG layers and text read those variables without a React render; only the three.js scene and the story copy need the quantized `p`. The threshold is deliberately coarse enough to stop sub-pixel jitter, yet fine enough that a slow scroll never looks stepped.

## How do closeup holds and segment stops stay reversible?

Each derived curve is a pure function of `p`, so reversing the scroll retraces the exact same poses. `closeupAmount(p)` is the difference of two smoothsteps: it enters between `0.22` and `0.33`, holds at full closeup through `0.56`, then exits by `0.67`. `segmentIndex(p, count)` keeps the narrative on one moment near the middle of each band and only switches in a narrow ±10% window around boundaries, so the story never flickers between two captions while hovering a seam.

Because nothing accumulates per scroll event, ten riverside moments stay synchronized with the clock in the overlay whether you read forward or scrub back to 15:30.

## When should you not use dual damping?

Do not use it when the document height changes dynamically or when sections have unequal editorial weight: a single linear scroll ruler gives a tall mobile section more of the animation than a short one, so anchor-based equal-weight progress is the better tool (see [Section-Weighted Daylight](/blog/section-weighted-daylight)). Avoid it in form-heavy or data-dense pages where delayed visual response reads as latency. And under `prefers-reduced-motion: reduce`, pin progress to `0` and show a static composition instead of running the damping loop at all.

Try the same two clocks with your own hand on the target in [Dual-Damping Scroll Progress](/inspiration/dual-damping-progress).

<!--:zh-TW-->

TL;DR: 每個圖層拿同一個原始捲動目標，但各自用不同阻尼收斂——中景 `0.07`、遠景 `0.035`——而且阻尼值移動不到 `0.004` 就不提交 React state。空間感來自時鐘之間的落差，不是更多捲動監聽器或逐幀 re-render。

## 這個效果做在哪裡

這套編排屬於 [Coffee Brand](/works/coffee-brand) 河岸咖啡店展示專案——到[完整互動 demo](/demo/coffee-roastery)慢慢捲一次，就能感覺遠岸比杯子慢半拍到位。本文記的是這段慢午後背後的捲動進度架構。想自己拉著目標進度玩，打開[靈感庫的〈雙阻尼捲動進度〉](/inspiration/雙阻尼捲動進度)；想看杯子本身，讀[〈用 three.js 做那杯咖啡〉](/blog/咖啡杯建模)。

## 為什麼單一捲動尺會讓遠景顯得僵硬？

只有一個阻尼值時，所有圖層會同時抵達目標。咖啡 demo 裡，相機、杯子、SVG 河岸與敘事文字都從 `scrollY / (scrollHeight - innerHeight)` 映射成 `p ∈ [0,1]`。如果全部共用同一個 lerp 係數，快速滾輪一甩，遠處建築就和前景杯子以同樣速度跳到位：整個場景像被滑桿推著走的平面模型，不像有距離的露台。

解法不是多加 state，而是從同一個原始 `p` 推導兩組阻尼值：

```ts
const PROGRESS_DAMPING = 0.07   // 中景：杯子、文字、天色
const FAR_DAMPING = 0.035       // 遠景：天際線、橋、河霧

damped += (goal - damped) * PROGRESS_DAMPING
farDamped += (goal - farDamped) * FAR_DAMPING
if (Math.abs(goal - damped) < 0.0004) damped = goal
if (Math.abs(goal - farDamped) < 0.0004) farDamped = goal
```

兩者最后收斂到同一個 `goal`，所以往前、往回捲算出的都是同一組狀態，不會累積漂移。`0.0004` 的吸附則讓無限逼近的尾巴干脆停住。

## 兩個阻尼常數怎麼做出深度？

慢時鐘讓近處先到、遠處後定，這正是抬頭移動時視差的行為。demo 裡中景值驅動杯子的相機姿勢、特寫量與窗燈亮度；遠景值驅動 SVG 河岸的垂直視差與尾段背景壓暗。快速捲動時，天際線落後約一個視覺拍子，再慢慢補上。

它也改變特寫節奏：`parallaxOffsets(farP, midP, closeup)` 把兩個位移同時乘上 `1 - closeup * 0.5`，所以鏡頭推近杯口時，背景會退讓，不跟咖啡搶注意力。位移量其實很小——遠景 18px、中景 42px——深度訊號來自時間差，不是大搬家。

## 為什麼不要每幀都呼叫 setState？

捲動場景裡貴的是 React commit，不是算術。動畫迴圈跑在 `requestAnimationFrame` 上，但只有任一阻尼值移動達 `0.004`、或正好到兩端點時才呼叫 `setP(value)`：

```ts
if (
  Math.abs(value - lastRenderedP) >= 0.004 ||
  Math.abs(farValue - lastFarP) >= 0.004 ||
  value === 0 ||
  value === 1
) {
  setP(value)
}
```

同一次 commit 裡，迴圈直接把七個 CSS 自訂屬性寫到舞台根元素——`--closeup`、`--closeup-text-scale`、`--story-opacity`、`--parallax-far`、`--parallax-mid`、`--city-glow`、`--backdrop-dim`。SVG 圖層與文字讀變數就好，不必 React 重繪；只有 three.js 場景與敘事文字需要量化後的 `p`。門檻刻意粗到能擋住次像素抖動，又細到慢捲時不會出現梯級。

## 特寫停留與段落停格怎麼保持可逆？

所有衍生曲線都是 `p` 的純函式，倒著捲就會原路退回。`closeupAmount(p)` 是兩個 smoothstep 相減：`0.22`–`0.33` 進場、一路停滿到 `0.56`、`0.67` 前退場。`segmentIndex(p, count)` 讓敘事停在每段中點，只在邊界 ±10% 的窄帶切換，游標停在接縫上時不會在兩句詩之間閃爍。

因為不靠捲動事件累積狀態，十段河岸時刻與畫面時鐘永遠同步，不論你往前讀，還是倒回 15:30 重看。

## 什麼時候不要用雙阻尼？

文件高度會動態變化、或各段編輯權重不均時不要用：單一線性捲動尺會讓手機上拉長的段落分到更多動畫，這時該改用錨點等權重進度（見[〈等權重日照進度〉](/blog/等權重日照進度)）。表單密集或資料密集頁面也別用，視覺延遲會被誤讀成遲鈍。當 `prefers-reduced-motion: reduce` 生效，直接把進度釘在 `0`、顯示靜態構圖，不要跑阻尼迴圈。

想親手拉著同一組快慢時鐘試試，到[〈雙阻尼捲動進度〉](/inspiration/雙阻尼捲動進度)。
