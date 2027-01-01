// src/scene/cameraPose.ts
// 由讀取進度 p 推導杯口特寫與相機軌跡（純函式，可單元測試）。
// 節奏：進場 12%、停留 ≥20%、退場 12%，讓特寫「停下來陪著看」。

export function clamp01(v: number): number {
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 1e-6))
  return t * t * (3 - 2 * t)
}

export function closeupAmount(p: number): number {
  const t = clamp01(p)
  return clamp01(smoothstep(0.22, 0.33, t) - smoothstep(0.56, 0.67, t))
}

/** 特寫時杯跨全寬，左欄詩句淡出；退場再淡入（純函式，可單元測試）。 */
export function closeupStoryOpacity(closeup: number): number {
  const c = clamp01(closeup)
  return clamp01(1 - c / 0.38)
}

export type SegmentSide = 'left' | 'right' | 'center'

/** 詩句浮出位置依段落索引循環：左上 → 右上 → 置中上方，避免連續同側。 */
export function segmentSide(index: number): SegmentSide {
  const i = ((Math.trunc(index) % 3) + 3) % 3
  return i === 0 ? 'left' : i === 1 ? 'right' : 'center'
}

/** 特寫時詩句縮小保留：1 → 0.72，不再完全隱去（純函式，可單元測試）。 */
export function closeupTextScale(closeup: number): number {
  return 1 - 0.28 * clamp01(closeup)
}

export type ScreenPoint = { x: number; y: number }
export type ScreenRect = { left: number; top: number; right: number; bottom: number }

type Vec3 = { x: number; y: number; z: number }
type Vec2 = { x: number; y: number }

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}
function cross3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }
}
function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}
function dot2(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y
}

/** 杯身取樣環（依 CoffeeCupScene outerProfile 半徑 × 高度）。 */
const CUP_SAMPLE_RINGS: { radius: number; y: number }[] = [
  { radius: 0.78, y: 0.02 },
  { radius: 0.88, y: 0.2 },
  { radius: 0.927, y: 0.525 },
  { radius: 0.98, y: 0.85 },
  { radius: 1.0, y: 1.085 },
  { radius: 1.02, y: 1.32 },
  { radius: 0.99, y: 1.36 },
]
const RING_SEGMENTS = 32
/** 杯耳 CatmullRom 控制點（須與 CoffeeCupScene.tsx handleCurve 一致）＋ TubeGeometry 半徑。 */
const CUP_HANDLE_CONTROL_POINTS: Vec3[] = [
  { x: 0.98, y: 1.12, z: 0 },
  { x: 1.42, y: 1.16, z: 0 },
  { x: 1.52, y: 0.78, z: 0 },
  { x: 1.34, y: 0.45, z: 0 },
  { x: 0.9, y: 0.42, z: 0 },
]
const CUP_HANDLE_TUBE_RADIUS = 0.075
const HANDLE_SAMPLES_PER_SEGMENT = 8

/** 向心 Catmull-Rom（Barry–Goldman，alpha=0.5）取樣杯耳中心線，與 THREE CatmullRomCurve3 同曲線族。 */
function catmullRomPoint(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 {
  const spacing = (a: Vec3, b: Vec3) => Math.pow(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 0.5) || 1e-6
  const k0 = 0
  const k1 = k0 + spacing(p0, p1)
  const k2 = k1 + spacing(p1, p2)
  const k3 = k2 + spacing(p2, p3)
  const u = k1 + clamp01(t) * (k2 - k1)
  const mix = (a: Vec3, b: Vec3, w: number): Vec3 => ({
    x: a.x + (b.x - a.x) * w,
    y: a.y + (b.y - a.y) * w,
    z: a.z + (b.z - a.z) * w,
  })
  const a1 = mix(p0, p1, (u - k0) / (k1 - k0))
  const a2 = mix(p1, p2, (u - k1) / (k2 - k1))
  const a3 = mix(p2, p3, (u - k2) / (k3 - k2))
  const b1 = mix(a1, a2, (u - k0) / (k2 - k0))
  const b2 = mix(a2, a3, (u - k1) / (k3 - k1))
  return mix(b1, b2, (u - k1) / (k2 - k1))
}

function sampleHandleCurve(): Vec3[] {
  const pts = CUP_HANDLE_CONTROL_POINTS
  const phantomStart: Vec3 = { x: 2 * pts[0].x - pts[1].x, y: 2 * pts[0].y - pts[1].y, z: 2 * pts[0].z - pts[1].z }
  const last = pts[pts.length - 1]
  const prev = pts[pts.length - 2]
  const phantomEnd: Vec3 = { x: 2 * last.x - prev.x, y: 2 * last.y - prev.y, z: 2 * last.z - prev.z }
  const samples: Vec3[] = []
  for (let seg = 0; seg < pts.length - 1; seg++) {
    const p0 = seg === 0 ? phantomStart : pts[seg - 1]
    const p3 = seg === pts.length - 2 ? phantomEnd : pts[seg + 2]
    for (let j = 0; j < HANDLE_SAMPLES_PER_SEGMENT; j++) {
      samples.push(catmullRomPoint(p0, pts[seg], pts[seg + 1], p3, j / HANDLE_SAMPLES_PER_SEGMENT))
    }
  }
  samples.push(pts[pts.length - 1])
  return samples
}

function dedupeConsecutive(points: ScreenPoint[]): ScreenPoint[] {
  const out: ScreenPoint[] = []
  for (const pt of points) {
    const prevPt = out[out.length - 1]
    if (!prevPt || Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y) > 1e-9) out.push(pt)
  }
  if (out.length > 1) {
    const first = out[0]
    const lastPt = out[out.length - 1]
    if (Math.hypot(first.x - lastPt.x, first.y - lastPt.y) <= 1e-9) out.pop()
  }
  return out
}

/**
 * 第十八輪：杯身凹輪廓＋杯耳 ribbon 雙多邊形（取代第十七輪凸包，鏤空孔洞不填）。
 * 相機：cameraPose(p, false, aspect) + lookAt(CUP_CENTER_X, lookY-0.15, 0)，FIT_FOV_Y 透視。
 * 忽略傾杯（±2.5°）與 yaw：杯身對稱、yaw 僅改杯耳方位，控制點以靜態涵蓋。
 */
export type CupScreenPolygons = { body: ScreenPoint[]; handle: ScreenPoint[] }

export function cupScreenPolygon(p: number, viewportW: number, viewportH: number): CupScreenPolygons {
  const w = Math.max(viewportW, 1)
  const h = Math.max(viewportH, 1)
  const aspect = w / h
  const pose = cameraPose(clamp01(p), false, aspect)
  const eye: Vec3 = { x: pose.x, y: pose.y, z: pose.z }
  const target: Vec3 = { x: CUP_CENTER_X, y: pose.lookY - 0.15, z: 0 }
  const forward = normalize3(sub3(target, eye))
  const right = normalize3(cross3(forward, { x: 0, y: 1, z: 0 }))
  const up = cross3(right, forward)
  const tanHalfY = Math.tan(((FIT_FOV_Y * Math.PI) / 180) / 2)
  const tanHalfX = aspect * tanHalfY

  const project = (pt: Vec3): { point: ScreenPoint; depth: number } | null => {
    const rel = sub3(pt, eye)
    const cx = dot2({ x: rel.x, y: rel.y }, { x: right.x, y: right.y }) + rel.z * right.z
    const cy = rel.x * up.x + rel.y * up.y + rel.z * up.z
    const cz = rel.x * forward.x + rel.y * forward.y + rel.z * forward.z
    if (!(cz > 1e-6)) return null
    const ndcX = cx / (cz * tanHalfX)
    const ndcY = cy / (cz * tanHalfY)
    return { point: { x: ((ndcX + 1) / 2) * w, y: ((1 - ndcY) / 2) * h }, depth: cz }
  }

  // 杯身凹輪廓：底環前緣弧 → 左側影上行 → 杯口背緣弧越頂 → 右側影下行（咖啡面含在內）。
  const ringPoints: ScreenPoint[][] = []
  const ringAngles: number[][] = []
  for (const ring of CUP_SAMPLE_RINGS) {
    const pts: ScreenPoint[] = []
    const angs: number[] = []
    for (let i = 0; i < RING_SEGMENTS; i++) {
      const a = (i / RING_SEGMENTS) * Math.PI * 2
      const s = project({ x: Math.cos(a) * ring.radius, y: ring.y, z: Math.sin(a) * ring.radius })
      if (s) {
        pts.push(s.point)
        angs.push(a)
      }
    }
    ringPoints.push(pts)
    ringAngles.push(angs)
  }
  const topIdx = CUP_SAMPLE_RINGS.length - 1
  const bottomFrontArc: ScreenPoint[] = []
  ringPoints[0].forEach((pt, i) => {
    if (ringAngles[0][i] <= Math.PI + 1e-9) bottomFrontArc.push(pt)
  })
  const leftSide: ScreenPoint[] = []
  const rightSideReversed: ScreenPoint[] = []
  for (let r = 1; r < CUP_SAMPLE_RINGS.length; r++) {
    const pts = ringPoints[r]
    if (!pts.length) continue
    let mn = pts[0]
    let mx = pts[0]
    for (const pt of pts) {
      if (pt.x < mn.x) mn = pt
      if (pt.x > mx.x) mx = pt
    }
    leftSide.push(mn)
    rightSideReversed.unshift(mx)
  }
  const topBackArc: ScreenPoint[] = []
  ringPoints[topIdx].forEach((pt, i) => {
    if (ringAngles[topIdx][i] >= Math.PI - 1e-9) topBackArc.push(pt)
  })
  const body = dedupeConsecutive([...bottomFrontArc, ...leftSide, ...topBackArc, ...rightSideReversed])

  // 杯耳 ribbon：中心線投影＋切線法線 ± 螢幕管徑（深度透視換算），鏤空孔洞在多邊形外。
  const centers: { point: ScreenPoint; depth: number }[] = []
  for (const pt of sampleHandleCurve()) {
    const s = project(pt)
    if (s) centers.push(s)
  }
  const handlePts: ScreenPoint[] = []
  if (centers.length >= 2) {
    const leftEdge: ScreenPoint[] = []
    const rightEdge: ScreenPoint[] = []
    for (let i = 0; i < centers.length; i++) {
      const prevC = centers[Math.max(0, i - 1)].point
      const nextC = centers[Math.min(centers.length - 1, i + 1)].point
      let tx = nextC.x - prevC.x
      let ty = nextC.y - prevC.y
      const len = Math.hypot(tx, ty) || 1
      tx /= len
      ty /= len
      const rPx = (CUP_HANDLE_TUBE_RADIUS * (h / 2)) / Math.max(centers[i].depth * tanHalfY, 1e-6)
      leftEdge.push({ x: centers[i].point.x - ty * rPx, y: centers[i].point.y + tx * rPx })
      rightEdge.push({ x: centers[i].point.x + ty * rPx, y: centers[i].point.y - tx * rPx })
    }
    handlePts.push(...leftEdge, ...rightEdge.reverse())
  }
  const handle = dedupeConsecutive(handlePts)
  return { body, handle }
}

function pointInPolygon(point: ScreenPoint, poly: ScreenPoint[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x
    const yi = poly[i].y
    const xj = poly[j].x
    const yj = poly[j].y
    const intersect = yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

/** 第十八輪：字元矩形中心落在任一杯身多邊形（body/handle）內才算壓杯；退化矩形/空多邊形回 false。 */
export function rectCenterInsidePolygons(rect: ScreenRect, polys: CupScreenPolygons): boolean {
  if (!(rect.right > rect.left) || !(rect.bottom > rect.top)) return false
  const center: ScreenPoint = { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 }
  return [polys.body, polys.handle].some((poly) => poly.length >= 3 && pointInPolygon(center, poly))
}

/** 杯體＋把手需涵蓋的最大半寬（中心 CUP_CENTER_X 0.25，x∈[-1.02, 1.65] → 最大 1.4，再加少量邊距取 1.42）。 */
export const CUP_FIT_HALF_WIDTH = 1.42
/** 杯體幾何中心 x（置中看向此點，窄畫面對稱入框）。 */
export const CUP_CENTER_X = 0.25
/** 鏡頭垂直視野（統一由寬高比推導距離，不再以寬度斷點二分）。 */
export const FIT_FOV_Y = 38

/**
 * 依畫面寬高比計算完整入框所需鏡頭深度：tan(halfHFov) = aspect × tan(fovY/2)（透視正確式），
 * 窄畫面自動退後，寬畫面維持 baseZ 不變（純函式，可單元測試）。
 */
export function fitDistance(baseZ: number, aspect: number, fovYDeg: number): number {
  const a = Math.max(aspect, 1e-6)
  const tanHalf = a * Math.tan(((fovYDeg * Math.PI) / 180) / 2)
  if (!(tanHalf > 0)) return baseZ
  const needed = CUP_FIT_HALF_WIDTH / tanHalf
  return Math.max(baseZ, needed)
}

export type CameraPose = {
  x: number
  y: number
  z: number
  lookY: number
}

const BASE_MOBILE: CameraPose = { x: 0, y: 4.4, z: 6.8, lookY: 0.7 }
const BASE_DESKTOP: CameraPose = { x: 0, y: 4.0, z: 6.0, lookY: 0.7 }
const CLOSEUP_MOBILE: CameraPose = { x: 0, y: 3.55, z: 3.6, lookY: 1.15 }
const CLOSEUP_DESKTOP: CameraPose = { x: 0, y: 3.55, z: 3.6, lookY: 1.15 }
const PULLBACK_MOBILE: CameraPose = { x: 0, y: 4.7, z: 7.2, lookY: 0.7 }
const PULLBACK_DESKTOP: CameraPose = { x: 0, y: 4.3, z: 6.4, lookY: 0.7 }

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpPose(a: CameraPose, b: CameraPose, t: number): CameraPose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    lookY: lerp(a.lookY, b.lookY, t),
  }
}

/** S1 原視角 → 杯口微距 → 略退 → 回位；桌機／手機共用同一 p 曲線。
 *  給定 aspect 時依 fitDistance 拉遠並等比縮放高度，維持俯角，窄畫面杯＋把手完整入框。 */
export function cameraPose(p: number, mobile: boolean, aspect?: number): CameraPose {
  const t = clamp01(p)
  const base = mobile ? BASE_MOBILE : BASE_DESKTOP
  const closeup = mobile ? CLOSEUP_MOBILE : CLOSEUP_DESKTOP
  const pullback = mobile ? PULLBACK_MOBILE : PULLBACK_DESKTOP
  const close = closeupAmount(t)
  const pull = smoothstep(0.62, 0.78, t) - smoothstep(0.82, 0.94, t)
  const pose = lerpPose(lerpPose(base, pullback, pull), closeup, close)
  if (aspect !== undefined && Number.isFinite(aspect) && aspect > 0) {
    // fitDistance 回傳的是鏡頭深度（沿視線軸），需除以俯角斜距因子才是 z 分量；
    // 否則同樣 z 在高俯角下實際深度更大、杯會比預期小一圈。
    const slant = Math.hypot(pose.z, pose.y - pose.lookY) / Math.max(pose.z, 1e-6)
    const fittedDepth = fitDistance(pose.z, aspect, FIT_FOV_Y)
    if (fittedDepth > pose.z * slant) {
      const fittedZ = fittedDepth / slant
      const ratio = fittedZ / pose.z
      return { ...pose, z: fittedZ, y: pose.lookY + (pose.y - pose.lookY) * ratio }
    }
  }
  return pose
}
