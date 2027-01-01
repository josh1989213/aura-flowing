// src/scene/CoffeeCupScene.tsx
// 唯一主體：動態 import('three')，杯身 + 液面 + 城市倒影 SDF + 蒸氣全在同一 canvas。
// 由單一 p 驅動，節奏緩慢；離開時完整 dispose。

import { useEffect, useRef } from 'react'
import type * as ThreeNS from 'three'
import gsap from 'gsap'
import {
  CUP_TILT_LIMIT_DEG,
  cityReflectionAmount,
  cupTiltVec2,
  liquidLevelAt,
  liquidSurfaceYVec2,
  latteDispersion,
  sloshStepVec2,
  stepYaw,
  windShieldVec2,
  type CupEvent,
  type ScreenRect,
  type SloshVec2State,
  type Vec2,
} from './cupPhysics'
import { CUP_CENTER_X, FIT_FOV_Y, cameraPose } from './cameraPose'

export type CupSceneHandle = {
  tap: () => void
  setDragTilt: (deg: number) => void
  setDragVec2: (vec: Vec2) => void
  setYawInput: (dir: -1 | 0 | 1) => void
}

export type CoffeeCupSceneProps = {
  progressRef: React.MutableRefObject<number>
  pointerXRef: React.MutableRefObject<number>
  aromaBoostRef: React.MutableRefObject<number>
  textRectRef?: React.MutableRefObject<ScreenRect | null>
  dragRef?: React.MutableRefObject<Vec2>
  onHandleReady: (handle: CupSceneHandle | null) => void
  onReady?: () => void
}

// SDF 拉花 → 城市河畔倒影：uCity 由鬱金香平滑 morph 成橋＋天際線＋欄杆。
// 全部使用低頻連續水波與抗鋸齒 SDF，無 hash/step/fract/mod 高頻方格噪點。
const LATTE_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform float uTime;
uniform vec2 uSloshVec;
uniform float uBeta;
uniform float uLevel;
uniform float uCity;

float sdEllipse(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * min(r.x, r.y);
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// 低頻二維 curl-like 流場：只用 1–2 個週期，特寫下不會碎成像素
vec2 curlFlow(vec2 p, float t) {
  return vec2(
     sin(p.y * 7.5 - t * 0.41) * cos(p.x * 5.5 + t * 0.35),
    -cos(p.y * 6.5 - t * 0.33) * sin(p.x * 6.0 + t * 0.42)
  );
}

void main() {
  vec2 uv = vUv - 0.5;
  float r = length(uv);
  if (r > 0.5) discard;

  float flow = uBeta;
  vec2 curl = curlFlow(uv, uTime);
  // 黏滯拖尾：拉花與倒影共用同一 slosh / curl 流場
  vec2 q = uv;
  q.x -= uSloshVec.x * (0.55 * r + 0.25 * r * r) * cos(uv.y * 3.1 + uTime * 0.4);
  q.y -= uSloshVec.y * (0.28 * r + 0.12 * r * r) * sin(uv.x * 3.4 - uTime * 0.3);
  q += flow * curl * (0.45 + r * 0.65);

  // 寫意水波：二維波紋打破水平相干條紋（純 sin(y) 在平視角會混疊成橫線）
  float ripple = 0.004 * sin(q.y * 14.0 + uTime * 0.7) * sin(q.x * 9.0 - uTime * 0.6)
               + 0.002 * sin(q.y * 23.0 - uTime * 0.5 + q.x * 13.0);
  vec2 cityQ = q;
  cityQ.x += ripple * (0.7 + flow * 3.0) + uSloshVec.x * 0.008 * sin(q.y * 11.0 + uTime * 0.6) * sin(q.x * 7.0);
  cityQ.y += 0.002 * sin(q.x * 11.0 + uTime * 0.45) * cos(q.y * 8.0) + uSloshVec.y * 0.006 * cos(q.x * 9.0 + uTime * 0.5) * sin(q.y * 6.0);

  float aa = max(0.0045 + flow * 0.055, 0.010);

  // 拉花鬱金香：低頻柔和邊緣，無高頻 fbm 扭曲
  float tulip = 1.0;
  tulip = min(tulip, sdEllipse(q - vec2(0.0, -0.16), vec2(0.115, 0.085)));
  tulip = min(tulip, sdEllipse(q - vec2(0.0, -0.035), vec2(0.095, 0.075)));
  tulip = min(tulip, sdEllipse(q - vec2(0.0,  0.055), vec2(0.072, 0.060)));
  tulip = min(tulip, sdEllipse(q - vec2(0.0,  0.125), vec2(0.042, 0.040)));

  float stemX = 0.055 * sin(q.y * 9.0 + uTime * 0.55 + flow * 3.0)
              + 0.035 * curl.x * flow;
  float stemWidth = 0.010 * (1.0 - smoothstep(0.11, 0.22, abs(q.y - 0.005)));
  float stem = abs(q.x - stemX) - stemWidth;
  float stemMask = 1.0 - smoothstep(0.16, 0.21, abs(q.y - 0.005));
  tulip = min(tulip, mix(1.0, stem, stemMask));
  tulip += 0.004 * sin(q.x * 12.0 + uTime * 0.4) * cos(q.y * 10.0 - uTime * 0.3) * (0.5 + flow * 3.0);
  float tulipMask = 1.0 - smoothstep(-aa, aa, tulip);

  // B 高潮：遠岸天際線（7 棟高低不一，抗鋸齒）
  float horizon = 0.02;
  float skyline = 1e5;
  skyline = min(skyline, sdBox(cityQ - vec2(-0.275, horizon + 0.055), vec2(0.030, 0.055)));
  skyline = min(skyline, sdBox(cityQ - vec2(-0.195, horizon + 0.085), vec2(0.026, 0.085)));
  skyline = min(skyline, sdBox(cityQ - vec2(-0.110, horizon + 0.068), vec2(0.032, 0.068)));
  skyline = min(skyline, sdBox(cityQ - vec2(-0.015, horizon + 0.115), vec2(0.028, 0.115)));
  skyline = min(skyline, sdBox(cityQ - vec2( 0.080, horizon + 0.075), vec2(0.034, 0.075)));
  skyline = min(skyline, sdBox(cityQ - vec2( 0.180, horizon + 0.095), vec2(0.026, 0.095)));
  skyline = min(skyline, sdBox(cityQ - vec2( 0.270, horizon + 0.050), vec2(0.030, 0.050)));
  skyline = max(skyline, -(cityQ.y - horizon));
  float skylineMask = 1.0 - smoothstep(-aa, aa, skyline);

  // 橋面與橋拱（清晰連貫的弧形）
  float deck = sdBox(cityQ - vec2(0.0, -0.101), vec2(0.355, 0.012));
  float archOuter = sdEllipse(cityQ - vec2(0.0, -0.115), vec2(0.240, 0.135));
  float archInner = sdEllipse(cityQ - vec2(0.0, -0.115), vec2(0.205, 0.112));
  float arch = max(max(archOuter, -archInner), cityQ.y + 0.112);
  float bridgeMask = (1.0 - smoothstep(-aa, aa, min(deck, arch))) * uCity;

  // 欄杆：9 根明確可數的立柱 + 上橫桿（不用 mod，避免混疊）
  float rail = sdSegment(cityQ, vec2(-0.330, -0.026), vec2(0.330, -0.026)) - 0.004;
  rail = min(rail, sdSegment(cityQ, vec2(-0.300, -0.088), vec2(-0.300, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2(-0.225, -0.088), vec2(-0.225, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2(-0.150, -0.088), vec2(-0.150, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2(-0.075, -0.088), vec2(-0.075, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2( 0.000, -0.088), vec2( 0.000, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2( 0.075, -0.088), vec2( 0.075, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2( 0.150, -0.088), vec2( 0.150, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2( 0.225, -0.088), vec2( 0.225, -0.026)) - 0.0035);
  rail = min(rail, sdSegment(cityQ, vec2( 0.300, -0.088), vec2( 0.300, -0.026)) - 0.0035);
  float railMask = 1.0 - smoothstep(-aa, aa, rail);

  float citySilhouette = max(skylineMask, max(bridgeMask, railMask));
  // 河帶微光：橋下柔和水平波紋，非方格
  float river = (1.0 - smoothstep(-0.125, -0.105, cityQ.y))
              * smoothstep(-0.36, -0.22, cityQ.y)
              * (0.62 + 0.24 * sin(cityQ.y * 34.0 + uTime * 0.5) * sin(cityQ.x * 11.0 - uTime * 0.4));
  // 倒影奶金底色：讓深色城市剪影對比清晰
  float waterField = (1.0 - smoothstep(0.18, 0.42, r))
                   * (0.80 + 0.06 * sin(cityQ.y * 16.0 + uTime * 0.4) * sin(cityQ.x * 10.0 + uTime * 0.3))
                   + river * 0.22;
  float cityMilk = clamp(waterField * (1.0 - citySilhouette * 0.92), 0.0, 1.0);

  float milkSource = mix(tulip, cityMilk, uCity);
  float milk = 1.0 - smoothstep(-aa, aa, 0.5 - milkSource);
  float crema = smoothstep(0.24, 0.5, r);
  float edge = 1.0 - smoothstep(0.45, 0.5, r);

  vec3 espresso = mix(vec3(0.42, 0.21, 0.09), vec3(0.62, 0.36, 0.18), crema);
  vec3 foam = vec3(0.96, 0.94, 0.88);
  float fadeWithLevel = mix(1.0, 0.22, clamp((0.92 - uLevel) / 0.62, 0.0, 1.0));
  vec3 color = mix(espresso, foam, milk * fadeWithLevel);
  // 建築內柔和垂直暖光漸層（非硬邊窗格）
  float windowGlow = skylineMask
                   * smoothstep(horizon, horizon + 0.10, cityQ.y)
                   * (0.45 + 0.35 * sin(cityQ.x * 42.0 + 0.7) * sin(cityQ.y * 20.0));
  color += vec3(0.26, 0.16, 0.06) * windowGlow * uCity * fadeWithLevel;
  color = mix(color, vec3(0.72, 0.44, 0.19), crema * 0.35);
  color += vec3(0.04, 0.03, 0.01) * smoothstep(0.02, 0.08, abs(milkSource - 0.5))
         * (1.0 - smoothstep(0.08, 0.18, abs(milkSource - 0.5))) * fadeWithLevel;

  gl_FragColor = vec4(color, edge);
}
`

const LATTE_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// 蒸氣 Billboard：多張 yaw-facing 平面 + fbm 連續熱氣絲（上升侵蝕消散）。
// 遇文字：在 fragment 以 viewport 歸一化矩形 SDF 提高侵蝕門檻並沿切線平移採樣，
// 使熱氣被推開後沿字緣滑走，而非穿字或撞牆停住。
const STEAM_VERTEX = `
varying vec2 vUv;
varying vec2 vScreen;
void main() {
  vUv = uv;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vScreen = clip.xy / max(clip.w, 1e-4);
  gl_Position = clip;
}
`

const STEAM_FRAGMENT = `
precision mediump float;
varying vec2 vUv;
varying vec2 vScreen;
uniform float uTime;
uniform float uDensity;
uniform float uWind;
uniform float uAroma;
uniform float uSeed;
uniform vec2 uViewport;
uniform vec4 uTextRect;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    a *= 0.55;
  }
  return v;
}
float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 uv = vUv;
  // 屏幕空間（x: -1..1, y: -1..1，y 由下而上）換算至歸一化 viewport
  vec2 scr = (vScreen * 0.5 + 0.5);
  float aspect = uViewport.x / max(uViewport.y, 1.0);

  // 文字矩形 SDF（uTextRect: x0,y0(bottom),x1,y1(top)，歸一化）；
  // w<0 表示無矩形。圓角 SDF + 寬羽化：越靠近字侵蝕越強、越遠越柔，
  // 法向由最近點差值連續推導（角落自然旋轉），切線永遠朝上——熱氣像水流繞字滑走。
  float textFade = 0.0;
  vec2 tangentShift = vec2(0.0);
  if (uTextRect.z > uTextRect.x && uTextRect.w > uTextRect.y) {
    vec2 center = (uTextRect.xy + uTextRect.zw) * 0.5;
    vec2 halfSize = (uTextRect.zw - uTextRect.xy) * 0.5;
    // 以 x 尺度（aspect 修正）量距，避免窄畫面距離失真
    vec2 rel = vec2((scr.x - center.x) * aspect, scr.y - center.y);
    vec2 hs = vec2(halfSize.x * aspect, halfSize.y);
    float sd = sdRoundedBox(rel, hs, 0.05);
    float influence = 1.0 - smoothstep(-0.04, 0.18, sd);
    float wgt = influence * influence;
    if (wgt > 0.001) {
      textFade = wgt;
      // 法向：點到矩形最近點的差值，角落連續旋轉；內部 diff=0 退回最近邊軸向
      vec2 diff = rel - clamp(rel, -hs, hs);
      float len = length(diff);
      vec2 normal;
      if (len > 1e-4) {
        normal = diff / len;
      } else {
        vec2 dEdge = hs - abs(rel);
        normal = dEdge.x < dEdge.y ? vec2(sign(rel.x), 0.0) : vec2(0.0, sign(rel.y));
      }
      vec2 tangent = vec2(-normal.y, normal.x);
      if (tangent.y < 0.0) tangent = -tangent;
      tangentShift = tangent * sin(uTime * 0.7 + uSeed * 13.0) * 0.35 * wgt;
    }
  }

  // 蒸氣柱形狀：底部窄、上部開展；橫向擺動隨高度放大
  float h = uv.y;
  float halfW = mix(0.16, 0.46, pow(h, 0.75));
  float sway = sin(h * 5.0 - uTime * 1.15 + uSeed * 17.0) * 0.10 * h
             + sin(h * 9.0 - uTime * 1.9 + uSeed * 29.0) * 0.045 * h;
  float cx = 0.5 + sway + uWind * h * 0.85;
  float pillar = 1.0 - smoothstep(halfW * 0.35, halfW * 1.05, abs(uv.x - cx));

  // 噪訊座標：縱向上升捲動 + 切線平移（沿字緣滑走）
  vec2 np = vec2(uv.x * 3.0 + uSeed * 31.0, uv.y * 3.6 - uTime * (0.34 + uAroma * 0.9));
  np += tangentShift * vec2(1.0, 2.2);
  np.x += uWind * uv.y * 1.6;
  float n = fbm(np);

  // 門檻隨高度上升 → 頂部自然破碎消散；遇文字改乘法衰減（連續曲線，不產生硬崖割痕）
  float erode = h * 0.52 + textFade * 0.08 + (1.0 - uDensity) * 0.35;
  float body = smoothstep(0.34 + erode * 0.32, 0.86, n + pillar * 0.22);
  float edge = smoothstep(0.0, 0.14, uv.y) * (1.0 - smoothstep(0.72, 1.0, uv.y));
  float sideFade = smoothstep(0.0, 0.12, uv.x) * (1.0 - smoothstep(0.88, 1.0, uv.x));
  float alpha = body * pillar * edge * sideFade;
  alpha *= 1.0 - 0.88 * textFade;
  alpha *= uDensity * (0.55 + uAroma * 0.9);
  gl_FragColor = vec4(vec3(0.98, 0.96, 0.90), clamp(alpha, 0.0, 1.0) * 0.62);
}
`

export function CoffeeCupScene({
  progressRef,
  pointerXRef,
  aromaBoostRef,
  textRectRef,
  dragRef,
  onHandleReady,
  onReady,
}: CoffeeCupSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let cancelled = false
    let raf = 0
    let disposeScene: (() => void) | null = null

    const events: CupEvent[] = []
    let dragVec2: Vec2 = { x: 0, y: 0 }
    let yawInput: -1 | 0 | 1 = 0
    let yawDeg = 0
    let lastP1 = false
    let lastP3 = false
    let slosh: SloshVec2State = { sx: 0, vx: 0, sz: 0, vz: 0 }
    let prevTilt: Vec2 = { x: 0, y: 0 }
    let smoothSloshX = 0
    let smoothSloshZ = 0

    const handle: CupSceneHandle = {
      tap: () => {
        events.push({ time: performance.now() / 1000, amplitude: 1.6 })
        if (events.length > 6) events.shift()
      },
      setDragTilt: (deg: number) => {
        const c = Math.max(-CUP_TILT_LIMIT_DEG, Math.min(CUP_TILT_LIMIT_DEG, deg))
        dragVec2 = { x: c, y: 0 }
      },
      setDragVec2: (vec: Vec2) => {
        const len = Math.hypot(vec.x, vec.y)
        const s = len > CUP_TILT_LIMIT_DEG && len > 0 ? CUP_TILT_LIMIT_DEG / len : 1
        dragVec2 = { x: vec.x * s, y: vec.y * s }
      },
      setYawInput: (dir: -1 | 0 | 1) => {
        yawInput = dir
      },
    }
    onHandleReady(handle)

    import('three')
      .then((THREE) => {
        if (cancelled || !hostRef.current) return
        const container = hostRef.current

        const mobile = window.innerWidth < 768
        const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2))
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFSoftShadowMap
        renderer.domElement.className = 'cup-stage__canvas'
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(FIT_FOV_Y, 1, 0.1, 100)
        const initial = cameraPose(0, mobile)
        camera.position.set(initial.x, initial.y, initial.z)
        camera.lookAt(0, initial.lookY, 0)

        const hemi = new THREE.HemisphereLight(0xfff6e4, 0xd4c4a8, 0.95)
        scene.add(hemi)
        const sun = new THREE.DirectionalLight(0xffd9a0, 1.25)
        sun.position.set(4, 7, 3)
        sun.castShadow = true
        sun.shadow.bias = -0.0005
        sun.shadow.normalBias = 0.02
        const shadowSize = mobile ? 512 : 1024
        sun.shadow.mapSize.set(shadowSize, shadowSize)
        sun.shadow.camera.left = -6
        sun.shadow.camera.right = 6
        sun.shadow.camera.top = 6
        sun.shadow.camera.bottom = -6
        scene.add(sun)
        const rim = new THREE.DirectionalLight(0xd9e8ef, 0.42)
        rim.position.set(-4, 2, -4)
        scene.add(rim)
        const fill = new THREE.DirectionalLight(0xffe7c4, 0.30)
        fill.position.set(-2, 3, 4)
        scene.add(fill)

        const geometries: ThreeNS.BufferGeometry[] = []
        const materials: ThreeNS.Material[] = []

        // 透明接影平面：只承接杯身柔和接觸陰影，不呈現任何桌面或木紋
        const shadowMat = new THREE.ShadowMaterial({ color: 0x3b2618, opacity: 0.24 })
        materials.push(shadowMat)
        const shadowGeo = new THREE.CircleGeometry(1.45, 48)
        geometries.push(shadowGeo)
        const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat)
        shadowPlane.rotation.x = -Math.PI / 2
        shadowPlane.position.y = 0.002
        shadowPlane.receiveShadow = true
        scene.add(shadowPlane)

        // 杯群組（手搖作用點）
        const cupGroup = new THREE.Group()
        cupGroup.rotation.order = 'YXZ'
        cupGroup.position.set(0, 0, 0)
        scene.add(cupGroup)

        const plainCeramicMat = new THREE.MeshStandardMaterial({
          color: 0xf5f0e1, roughness: 0.28, metalness: 0.02, side: THREE.DoubleSide,
        })
        materials.push(plainCeramicMat)
        // 杯面刻店名：2048×448 CanvasTexture，米白底＋深棕印字（第十五輪清晰化）。
        // 畫布比例依杯壁 UV：圓周約 2π×1.0≈6.28 單位 : 高度 1.36 ≈ 4.62:1，
        // texel 兩軸世界密度相等（舊 1024 方形會橫向拉寬約 4.6 倍而模糊變形）。
        // LatheGeometry UV：u=0 為 +Z 正面（朝相機）、u=0.25 為 +X 杯耳面、u=0.5 為背面。
        // offset.x=0.49：畫布中心（u_tex 0.5）經 offset 落到 u_geo≈0.01 = +Z 正面，
        // 再依相機偏角（camera x=0、lookAt x=0.25，基景 Δu≈0.007、特寫≈0.011）微調，使店名正面置中。
        // 主行世界 y≈0.85 → 畫布 y=(1-0.85/1.36)*448≈168、字級≈0.11/1.36*448≈36px；
        // 副行世界 y≈0.72 → ≈211、字級≈15px（flipY：畫布上緣=v1 杯口）。
        // measureText 限寬 ≤530px（約 26% 圓周，舊版 40% 會溢到杯耳側曲面），整行落在正面可見區。
        const cupCanvas = document.createElement('canvas')
        cupCanvas.width = 2048; cupCanvas.height = 448
        const ctx = cupCanvas.getContext('2d')
        if (ctx) {
          ctx.fillStyle = '#F5F0E1'; ctx.fillRect(0, 0, 2048, 448)
          ctx.fillStyle = '#3B2618'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
          const MAX_TEXT_W = 530
          const fitFont = (weight: number, px: number, family: string, text: string) => {
            ctx.font = `${weight} ${px}px ${family}`
            const w = ctx.measureText(text).width
            if (w > MAX_TEXT_W && w > 0) ctx.font = `${weight} ${Math.max(12, Math.floor(px * MAX_TEXT_W / w))}px ${family}`
          }
          const drawText = () => {
            ctx.clearRect(0, 0, 2048, 448)
            ctx.fillStyle = '#F5F0E1'; ctx.fillRect(0, 0, 2048, 448)
            ctx.fillStyle = '#3B2618'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
            fitFont(700, 36, '"Amatic SC", sans-serif', 'Esquerra del Riu')
            ctx.fillText('Esquerra del Riu', 1024, 168)
            fitFont(500, 15, '"JetBrains Mono", sans-serif', 'BARCELONA · LEFT BANK')
            ctx.fillText('BARCELONA · LEFT BANK', 1024, 211)
          }
          drawText()
          try { document.fonts?.load('700 36px "Amatic SC"').then(() => drawText()).catch(() => undefined); document.fonts?.load('500 15px "JetBrains Mono"').then(() => drawText()).catch(() => undefined) } catch { /* fallback */ }
        }
        const cupTexture = new THREE.CanvasTexture(cupCanvas)
        cupTexture.colorSpace = THREE.SRGBColorSpace
        cupTexture.wrapS = THREE.RepeatWrapping
        cupTexture.offset.x = 0.49
        cupTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
        const ceramicMat = new THREE.MeshStandardMaterial({
          map: cupTexture, color: 0xffffff, roughness: 0.28, metalness: 0.02, side: THREE.FrontSide,
        })
        materials.push(ceramicMat)
        // 剖面拆分：外壁套印字貼圖、內壁套純色。外壁在關鍵斜段 (0.88,0.2)→(0.98,0.85)→(1.02,1.32)
        // 插入內插點加密（輪廓不變的直線內插），消除單段 UV 擠壓；內壁起點微縮 0.005 避杯口重疊滲字。
        const outerProfile = [
          new THREE.Vector2(0.0, 0.02),
          new THREE.Vector2(0.78, 0.02),
          new THREE.Vector2(0.88, 0.2),
          new THREE.Vector2(0.903, 0.362),
          new THREE.Vector2(0.927, 0.525),
          new THREE.Vector2(0.95, 0.688),
          new THREE.Vector2(0.98, 0.85),
          new THREE.Vector2(0.99, 0.968),
          new THREE.Vector2(1.0, 1.085),
          new THREE.Vector2(1.01, 1.203),
          new THREE.Vector2(1.02, 1.32),
          new THREE.Vector2(0.99, 1.36),
        ]
        const innerProfile = [
          new THREE.Vector2(0.985, 1.355),
          new THREE.Vector2(0.94, 1.32),
          new THREE.Vector2(0.9, 0.85),
          new THREE.Vector2(0.78, 0.16),
          new THREE.Vector2(0.0, 0.14),
        ]
        const outerGeo = new THREE.LatheGeometry(outerProfile, 64)
        // UV v 依世界高度重映射（0=杯底、1=杯口外緣），取代依點序均分；畫布下移後的印字
        // 落在杯腹中下段（flipY：畫布上緣 = v1 杯口，下緣 = v0 杯底）。
        const outerUv = outerGeo.getAttribute('uv') as ThreeNS.BufferAttribute
        const outerPos = outerGeo.getAttribute('position') as ThreeNS.BufferAttribute
        for (let vi = 0; vi < outerUv.count; vi++) {
          outerUv.setY(vi, outerPos.getY(vi) / 1.36)
        }
        outerUv.needsUpdate = true
        geometries.push(outerGeo)
        const cup = new THREE.Mesh(outerGeo, ceramicMat)
        cup.castShadow = true
        cup.receiveShadow = true
        cupGroup.add(cup)
        const innerGeo = new THREE.LatheGeometry(innerProfile, 64)
        geometries.push(innerGeo)
        const innerCup = new THREE.Mesh(innerGeo, plainCeramicMat)
        innerCup.castShadow = true
        innerCup.receiveShadow = true
        cupGroup.add(innerCup)

        const handleCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.98, 1.12, 0),
          new THREE.Vector3(1.42, 1.16, 0),
          new THREE.Vector3(1.52, 0.78, 0),
          new THREE.Vector3(1.34, 0.45, 0),
          new THREE.Vector3(0.9, 0.42, 0),
        ])
        const handleGeo = new THREE.TubeGeometry(handleCurve, 32, 0.075, 12, false)
        geometries.push(handleGeo)
        const handleMesh = new THREE.Mesh(handleGeo, plainCeramicMat)
        handleMesh.castShadow = true
        cupGroup.add(handleMesh)

        // 12×40 徑向液面 mesh，頂點每幀由 liquidSurfaceY 更新（ShaderMaterial 不需 normal）
        const RADIAL = 12
        const SEGMENTS = 40
        const liquidGeo = new THREE.BufferGeometry()
        const vertexCount = (RADIAL + 1) * (SEGMENTS + 1)
        const positions = new Float32Array(vertexCount * 3)
        const uvs = new Float32Array(vertexCount * 2)
        const indices: number[] = []
        for (let ring = 0; ring <= RADIAL; ring++) {
          const r = ring / RADIAL
          for (let seg = 0; seg <= SEGMENTS; seg++) {
            const phi = (seg / SEGMENTS) * Math.PI * 2
            const idx = ring * (SEGMENTS + 1) + seg
            const radius = 0.92 * r
            positions[idx * 3] = radius * Math.cos(phi)
            positions[idx * 3 + 1] = 1.0
            positions[idx * 3 + 2] = radius * Math.sin(phi)
            uvs[idx * 2] = 0.5 + 0.5 * r * Math.cos(phi)
            uvs[idx * 2 + 1] = 0.5 + 0.5 * r * Math.sin(phi)
            if (ring < RADIAL && seg < SEGMENTS) {
              const a = idx
              const b = idx + 1
              const c = idx + SEGMENTS + 1
              const d = c + 1
              indices.push(a, c, b, b, c, d)
            }
          }
        }
        liquidGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        liquidGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
        liquidGeo.setIndex(indices)
        geometries.push(liquidGeo)

        const latteUniforms = {
          uTime: { value: 0 },
          uSloshVec: { value: new THREE.Vector2(0, 0) },
          uBeta: { value: latteDispersion(0) },
          uLevel: { value: liquidLevelAt(0) },
          uCity: { value: 0 },
        }
        const latteMat = new THREE.ShaderMaterial({
          vertexShader: LATTE_VERTEX,
          fragmentShader: LATTE_FRAGMENT,
          uniforms: latteUniforms,
          transparent: true,
          side: THREE.DoubleSide,
        })
        materials.push(latteMat)
        const liquidMesh = new THREE.Mesh(liquidGeo, latteMat)
        cupGroup.add(liquidMesh)

        // 蒸氣 Billboard：3 張（手機 2 張）yaw-facing 平面 + fbm 熱氣絲。
        // GSAP 只控制 density 包絡；wind/aroma 由既有搖桿/點擊來源餵 uniform。
        // 文字避讓在 fragment 層以 uTextRect 的 SDF 侵蝕 + 切線平移實現（見 STEAM_FRAGMENT）。
        const steamParams = { density: 0.3 }
        let steamTween: ReturnType<typeof gsap.to> | null = null
        let lastSteamDensityTarget = -1
        const steamUniformsList: { uTime: { value: number }; uDensity: { value: number }; uWind: { value: number }; uAroma: { value: number }; uSeed: { value: number }; uViewport: { value: ThreeNS.Vector2 }; uTextRect: { value: ThreeNS.Vector4 } }[] = []
        const steamMeshes: ThreeNS.Mesh[] = []
        const steamOffsets: [number, number, number][] = mobile
          ? [[-0.12, 2.0, 0.12], [0.14, 2.12, -0.12]]
          : [[-0.22, 2.02, -0.15], [0, 2.18, 0.1], [0.22, 2.02, 0.18]]
        for (let si = 0; si < steamOffsets.length; si++) {
          const uniforms = {
            uTime: { value: 0 },
            uDensity: { value: 0.3 },
            uWind: { value: 0 },
            uAroma: { value: 0 },
            uSeed: { value: si * 1.37 + 0.61 },
            uViewport: { value: new THREE.Vector2(1, 1) },
            uTextRect: { value: new THREE.Vector4(0, 0, -1, -1) },
          }
          steamUniformsList.push(uniforms)
          const mat = new THREE.ShaderMaterial({
            vertexShader: STEAM_VERTEX,
            fragmentShader: STEAM_FRAGMENT,
            uniforms,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
          materials.push(mat)
          const geo = new THREE.PlaneGeometry(1.1, 1.6)
          geometries.push(geo)
          const mesh = new THREE.Mesh(geo, mat)
          const [ox, oy, oz] = steamOffsets[si]
          mesh.position.set(ox, oy, oz)
          mesh.renderOrder = 10 + si
          mesh.frustumCulled = false
          scene.add(mesh)
          steamMeshes.push(mesh)
        }

        let lastW = 0
        let lastH = 0
        let resizeRaf = 0
        const resize = () => {
          const rect = container.getBoundingClientRect()
          const w = Math.max(Math.round(rect.width), 1)
          const h = Math.max(Math.round(rect.height), 1)
          if (Math.abs(w - lastW) < 1 && Math.abs(h - lastH) < 1) return
          lastW = w
          lastH = h
          renderer.setSize(w, h, false)
          camera.aspect = w / h
          camera.updateProjectionMatrix()
        }
        const scheduleResize = () => {
          if (resizeRaf) return
          resizeRaf = requestAnimationFrame(() => {
            resizeRaf = 0
            resize()
          })
        }
        resize()
        const observer = new ResizeObserver(scheduleResize)
        observer.observe(container)

        const start = performance.now() / 1000
        let lastTickT = start
        const tick = () => {
          if (cancelled) return
          raf = requestAnimationFrame(tick)
          const now = performance.now() / 1000
          const t = now - start
          const p = progressRef.current
          const dt = Math.min(Math.max(now - lastTickT, 0), 1 / 30)
          lastTickT = now

          // 相同 p 觸發 P1（S3 落桌）與 P3（S5 河風），只觸發一次（可逆）
          const inP1 = p >= 0.34 && p < 0.5
          if (inP1 && !lastP1) events.push({ time: t, amplitude: 2.2 })
          lastP1 = inP1
          const inP3 = p >= 0.68 && p < 0.84
          if (inP3 && !lastP3) events.push({ time: t, amplitude: 1.4 })
          lastP3 = inP3
          if (events.length > 8) events.splice(0, events.length - 8)

          const effectiveDrag: Vec2 = dragRef?.current ?? dragVec2
          const tilt = cupTiltVec2(t, events, effectiveDrag)
          const stepDt = Math.max(dt, 1e-4)
          const accel: Vec2 = {
            x: (tilt.x - prevTilt.x) / stepDt,
            y: (tilt.y - prevTilt.y) / stepDt,
          }
          prevTilt = tilt
          slosh = sloshStepVec2(slosh, stepDt, accel)
          smoothSloshX += (slosh.sx - smoothSloshX) * 0.14
          smoothSloshZ += (slosh.sz - smoothSloshZ) * 0.14

          yawDeg = stepYaw(yawDeg, yawInput, stepDt)
          cupGroup.rotation.y = (yawDeg * Math.PI) / 180
          cupGroup.rotation.z = (-tilt.x * Math.PI) / 180
          cupGroup.rotation.x = (tilt.y * Math.PI) / 180
          cupGroup.position.x = (tilt.x / CUP_TILT_LIMIT_DEG) * 0.012
          cupGroup.position.z = (tilt.y / CUP_TILT_LIMIT_DEG) * 0.012

          const y0 = liquidLevelAt(p)
          const posAttr = liquidGeo.getAttribute('position') as ThreeNS.BufferAttribute
          const arr = posAttr.array as Float32Array
          for (let ring = 0; ring <= RADIAL; ring++) {
            const r = ring / RADIAL
            for (let seg = 0; seg <= SEGMENTS; seg++) {
              const phi = (seg / SEGMENTS) * Math.PI * 2
              const idx = ring * (SEGMENTS + 1) + seg
              arr[idx * 3 + 1] =
                0.14 + y0 * 1.16 + (liquidSurfaceYVec2(r, phi, y0, { sx: slosh.sx, sz: slosh.sz }, t) - y0)
            }
          }
          posAttr.needsUpdate = true

          // 拉花 UV warp 與 B 城市倒影（由 uniform IDs 與 cupPhysics 同步）
          const shield = windShieldVec2(effectiveDrag)
          latteUniforms.uTime.value = t
          latteUniforms.uSloshVec.value.set(smoothSloshX * shield, smoothSloshZ * shield)
          latteUniforms.uBeta.value = latteDispersion(p)
          latteUniforms.uLevel.value = y0
          latteUniforms.uCity.value = cityReflectionAmount(p)

          const pointer = pointerXRef.current
          const aroma = aromaBoostRef.current
          const wind = (pointer * 0.45 + p * 0.2) * shield
          const steamBase = p < 0.167 ? 0.3 : p < 0.333 ? 0.3 + 0.5 * ((p - 0.167) / 0.166) : 0.9
          const steamEnd = p > 0.833 ? Math.max(0, 1 - (p - 0.833) / 0.167) : 1
          const densityTarget = Math.min(1, steamBase * steamEnd + aroma)
          if (Math.abs(densityTarget - lastSteamDensityTarget) > 0.02) {
            lastSteamDensityTarget = densityTarget
            steamTween?.kill()
            steamTween = gsap.to(steamParams, { density: densityTarget, duration: 0.9, ease: 'power2.out', overwrite: 'auto' })
          }
          for (const m of steamMeshes) m.visible = steamParams.density > 0.01

          // 相機姿態先行；蒸氣避讓改 fragment 層（uTextRect SDF），CPU 不再逐粒子推開
          const pose = cameraPose(p, false, camera.aspect)
          camera.position.set(pose.x, pose.y, pose.z)
          camera.lookAt(CUP_CENTER_X, pose.lookY - 0.15, 0)
          camera.updateMatrixWorld()

          // 文字矩形 → viewport 歸一化（y 由下而上；gl_FragCoord 對應 canvas 像素）
          const canvasRect = container.getBoundingClientRect()
          const tr = textRectRef?.current ?? null
          let textRectVec: [number, number, number, number] = [0, 0, -1, -1]
          if (tr && canvasRect.width > 0 && canvasRect.height > 0) {
            const x0 = (tr.x - canvasRect.left) / canvasRect.width
            const x1 = (tr.x + tr.w - canvasRect.left) / canvasRect.width
            const yTop = 1 - (tr.y - canvasRect.top) / canvasRect.height
            const yBot = 1 - (tr.y + tr.h - canvasRect.top) / canvasRect.height
            textRectVec = [x0, yBot, x1, yTop]
          }
          for (const u of steamUniformsList) {
            u.uTime.value = t
            u.uDensity.value = steamParams.density
            u.uWind.value = wind
            u.uAroma.value = aroma
            u.uViewport.value.set(Math.max(lastW, 1), Math.max(lastH, 1))
            u.uTextRect.value.set(textRectVec[0], textRectVec[1], textRectVec[2], textRectVec[3])
          }
          for (const m of steamMeshes) {
            m.lookAt(camera.position.x, m.position.y, camera.position.z)
          }

          sun.position.x = 4 + pointer * 1.4
          sun.intensity = 1.25 - p * 0.18
          renderer.render(scene, camera)
        }
        tick()
        onReady?.()

        disposeScene = () => {
          cancelAnimationFrame(raf)
          cancelAnimationFrame(resizeRaf)
          observer.disconnect()
          steamTween?.kill()
          cupTexture.dispose()
          for (const g of geometries) g.dispose()
          for (const m of materials) m.dispose()
          renderer.dispose()
          renderer.domElement.remove()
        }
      })
      .catch(() => {
        // WebGL 不可用時由 CupStatic 接手（降級不崩）
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      disposeScene?.()
      onHandleReady(null)
    }
  }, [progressRef, pointerXRef, aromaBoostRef, textRectRef, dragRef, onHandleReady, onReady])

  return <div className="cup-stage__canvas cup-stage__webgl" ref={hostRef} aria-hidden="true" />
}
