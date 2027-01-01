// src/components/RiverbankBackdrop.tsx
// 第七／八輪河岸露台中遠景：DOM SVG 圖層（z2，夾在深咖啡底色與杯 canvas 之間）。
// 遠景：連續岸線（7 棟收緊＋共用岸基，高度比例對齊拉花 shader）＋河面實色帶與
// 窗燈倒影直條＋真懸索橋（雙塔／主索／吊索）＋渡輪＋棲鳥；中景為紙雕欄杆。
// 窗燈與倒影由 --city-glow 驅動（與 uCity 同源）。
// 純呈現元件：無狀態，互動（波浪/驚鳥/渡輪/霧帶）由 App 的 GSAP 以 class 接線。
// 群組分工：far/mid 外層吃 p 視差（CSS translateY）、ptr 內層吃 GSAP quickTo 指標視差。

type RoofKind = 'step' | 'spire' | 'gable'
const BUILDINGS: { x: number; w: number; h: number; roof: RoofKind }[] = [
  { x: 100, w: 160, h: 150, roof: 'gable' },
  { x: 268, w: 150, h: 235, roof: 'step' },
  { x: 426, w: 175, h: 188, roof: 'gable' },
  { x: 609, w: 160, h: 318, roof: 'spire' },
  { x: 777, w: 185, h: 208, roof: 'step' },
  { x: 970, w: 165, h: 262, roof: 'spire' },
  { x: 1143, w: 197, h: 138, roof: 'gable' },
]

const HORIZON_Y = 558
const DECK_Y = 602

// 確定性偽隨機：窗燈落點穩定不隨 render 漂移
function seeded(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

function windowDots(b: { x: number; w: number; h: number }, bi: number) {
  // 第十二輪：每窗 seeded 呼吸參數（週期/負 delay 去同步化），約 10% 為「開關燈」長週期窗
  const dots: { cx: number; cy: number; r: number; dur: number; delay: number; sw: boolean }[] = []
  const cols = Math.max(2, Math.floor(b.w / 26))
  const rows = Math.max(3, Math.floor(b.h / 34))
  for (let c = 0; c < cols; c++) {
    for (let rI = 0; rI < rows; rI++) {
      const s = seeded(bi * 97 + c * 13 + rI * 7)
      if (s < 0.45) continue
      const sDur = seeded(bi * 211 + c * 31 + rI * 17 + 401)
      const sPhase = seeded(bi * 307 + c * 19 + rI * 23 + 907)
      const sSwitch = seeded(bi * 401 + c * 43 + rI * 29 + 1301)
      const sw = sSwitch < 0.1
      const dur = sw ? 9 + sDur * 7 : 2.8 + sDur * 3.7
      dots.push({
        cx: b.x + 14 + c * ((b.w - 28) / Math.max(cols - 1, 1)) + (s - 0.5) * 6,
        cy: HORIZON_Y - b.h + 18 + rI * ((b.h - 30) / Math.max(rows - 1, 1)),
        r: 2.2 + s * 1.6,
        dur,
        delay: -sPhase * dur,
        sw,
      })
    }
  }
  return dots
}

const BIRDS: { x: number; y: number; s: number; tilt: number }[] = [
  { x: 148, y: 574, s: 1.2, tilt: -3 },
  { x: 200, y: 574, s: 1.05, tilt: -1 },
  { x: 252, y: 574, s: 1.3, tilt: 2 },
  { x: 304, y: 574, s: 1.1, tilt: 0 },
  { x: 356, y: 574, s: 1.2, tilt: 3 },
]

// 屋頂變化：step 退台／spire 尖塔／gable 斜頂，同色系填入，去掉平頂柱感
function Roof({ b }: { b: { x: number; w: number; h: number; roof: RoofKind } }) {
  const top = HORIZON_Y - b.h
  const fill = '#241407'
  if (b.roof === 'step') {
    return <rect x={b.x + b.w * 0.22} y={top - 16} width={b.w * 0.5} height={16} fill={fill} opacity={0.62} />
  }
  if (b.roof === 'spire') {
    const cx = b.x + b.w / 2
    return (
      <path
        d={`M${cx - 12} ${top} L${cx} ${top - 34} L${cx + 12} ${top} Z`}
        fill={fill}
        opacity={0.62}
      />
    )
  }
  return (
    <path
      d={`M${b.x - 4} ${top} L${b.x + b.w / 2} ${top - 18} L${b.x + b.w + 4} ${top} Z`}
      fill={fill}
      opacity={0.62}
    />
  )
}

// 窗燈在河面的倒影直條：每棟 2–3 條，落點由 seeded 穩定決定；隨 --city-glow 亮起
function windowReflections(b: { x: number; w: number }, bi: number) {
  const bars: { x: number; y: number; h: number }[] = []
  for (let k = 0; k < 3; k++) {
    const s = seeded(bi * 53 + k * 19 + 101)
    if (s < 0.25) continue
    bars.push({
      x: b.x + 16 + s * (b.w - 32),
      y: 564 + k * 9,
      h: 16 + s * 18,
    })
  }
  return bars
}

// 深色剪影小鳥（第十二輪）：挺立站姿——圓頭＋短三角喙朝右、胸前凸、背斜下收、
// 尾羽向後下斜分明、雙腿直立踩 y=+6 錨點（對應欄杆 y=580）；去白描邊，身體填 #160B03
// 比建築 #241407 更暗建立剪影，折翅以更暗色塊區分。gsap 以 transform 絕對座標驅動。
function Bird({ x, y, s, tilt }: { x: number; y: number; s: number; tilt: number }) {
  const rot = tilt ? ` rotate(${tilt})` : ''
  return (
    <g className="riverbank-bird" data-home={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${s})${rot}`}>
      {/* Hover 命中熱區：透明矩形覆鳥身，父層 pointer-events:none 下唯此形狀接事件 */}
      <rect className="riverbank-bird-hit" x={-23} y={-26} width={46} height={34} fill="transparent" />
      {/* 身體剪影：頭圓、喙尖朝右 (16,-20)、胸前凸 (10,-6)、腹收、斜尾向左下 (-15,0→-19,4) */}
      <path
        d="M5 -22 Q11 -24 13 -19 L19 -17 L13 -14 Q14 -8 10 -4 Q8 1 2 2 Q-6 3 -10 0 L-19 5 L-13 -3 Q-11 -9 -7 -13 Q-2 -20 5 -22 Z"
        fill="#160B03"
        opacity={0.97}
      />
      {/* 翅膀（第十四輪貼身折疊）：肩部 (0,-10) 向左上展開的大翅；靜止以 rotate(-52 0 -10) 折疊貼背，
          起飛時 GSAP 以 svgOrigin '0 -10' 先展開回 0° 再扇動，落地回 -52° 貼背 */}
      <g className="riverbank-bird-wing" transform="rotate(-52 0 -10)">
        <path d="M0 -10 Q-10 -24 -20 -22 Q-12 -10 -2 -7 Z" fill="#0D0602" opacity={0.97} />
        <path d="M0 -10 Q-10 -24 -20 -22" fill="none" stroke="#F5F0E1" strokeOpacity={0.18} strokeWidth={1.1} />
      </g>
      {/* 雙腿直立踩錨點 */}
      <path d="M0 2 L-1 6 M5 2 L5 6" stroke="#160B03" strokeWidth={1.7} />
      <circle cx={10} cy={-19} r={1.2} fill="#FEF3C7" opacity={0.9} />
    </g>
  )
}

export function RiverbankBackdrop() {
  return (
    <div className="riverbank-backdrop" aria-hidden="true">
      <svg
        className="riverbank-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        {/* ---------- 遠景：河＋對岸天際線＋橋（外層吃 p 視差、內層吃指標視差） ---------- */}
        <g className="riverbank-far">
          <g className="riverbank-far-ptr">
            {/* 霧帶：寬度超出畫面，橫移不露邊（Tier 3，唯一常駐循環） */}
            <g className="riverbank-mist">
              <rect x={-320} y={438} width={2080} height={52} fill="#F5F0E1" opacity={0.07} />
              <rect x={-320} y={498} width={2080} height={26} fill="#F5F0E1" opacity={0.05} />
            </g>

            {/* 對岸天際線 7 棟（第八輪收緊連續排列＋屋頂變化；高度比例對齊拉花 shader） */}
            {BUILDINGS.map((b, i) => (
              <g key={i}>
                <rect
                  x={b.x}
                  y={HORIZON_Y - b.h}
                  width={b.w}
                  height={b.h}
                  fill="#241407"
                  opacity={0.62}
                  stroke="#F5F0E1"
                  strokeOpacity={0.13}
                  strokeWidth={1}
                />
                <Roof b={b} />
                {windowDots(b, i).map((d, j) => (
                  <circle
                    key={j}
                    className={`riverbank-window${d.sw ? ' riverbank-window--switcher' : ''}`}
                    data-building={i}
                    cx={d.cx}
                    cy={d.cy}
                    r={d.r}
                    fill="#FEF3C7"
                    style={{ animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }}
                  />
                ))}
              </g>
            ))}

            {/* 共用岸基：壓在建築底緣上，把 7 棟接成一排連續岸線（第八輪） */}
            <rect x={92} y={542} width={1256} height={18} fill="#241407" opacity={0.72} />

            {/* 河面實色帶＋窗燈倒影直條＋波光（第八輪：取代幾乎透明的舊河面） */}
            <rect x={0} y={HORIZON_Y} width={1440} height={DECK_Y - HORIZON_Y + 46} fill="#2E1B0E" opacity={0.9} />
            {BUILDINGS.map((b, i) =>
              windowReflections(b, i).map((r, j) => (
                <rect
                  key={`${i}-${j}`}
                  className="riverbank-window-reflect"
                  x={r.x}
                  y={r.y}
                  width={5}
                  height={r.h}
                  fill="#FEF3C7"
                />
              )),
            )}
            <rect x={180} y={572} width={210} height={5} fill="#FEF3C7" opacity={0.2} />
            <rect x={760} y={620} width={260} height={5} fill="#FEF3C7" opacity={0.18} />
            <rect x={420} y={634} width={170} height={5} fill="#FEF3C7" opacity={0.16} />

            {/* 懸索橋（第八輪）：雙塔＋主索垂曲線＋吊索，取代深拱弧；橋面欄杆保留加深 */}
            <g stroke="#241407">
              {[420, 1020].map((cx) => (
                <g key={cx} fill="#241407" opacity={0.78}>
                  <rect x={cx - 13} y={468} width={26} height={172} />
                  <rect x={cx - 19} y={462} width={38} height={10} />
                </g>
              ))}
              <path d="M120 548 L420 468 Q720 660 1020 468 L1320 548" fill="none" strokeWidth={3} opacity={0.75} />
              {[
                { x: 510, y: 517 },
                { x: 600, y: 548 },
                { x: 720, y: 564 },
                { x: 840, y: 548 },
                { x: 930, y: 517 },
              ].map((h) => (
                <rect key={h.x} x={h.x} y={h.y} width={2.5} height={602 - h.y} opacity={0.6} />
              ))}
            </g>
            <path d="M120 602 L1320 602 L1320 614 L120 614 Z" fill="#180b03" opacity={0.85} />
            {Array.from({ length: 13 }, (_, i) => 160 + i * 95).map((x) => (
              <rect key={x} x={x} y={582} width={5} height={20} fill="#180b03" opacity={0.85} />
            ))}
            <rect x={120} y={580} width={1200} height={4} fill="#180b03" opacity={0.85} />

            {/* 渡輪（Tier 3，第八輪放大下移）：船身落在河面帶；transform 由 App GSAP 驅動（set y=592） */}
            <g className="riverbank-ferry">
              <path d="M0 34 L195 34 L172 54 L23 54 Z" fill="#1d1007" opacity={0.88} />
              <rect x={44} y={10} width={80} height={24} fill="#1d1007" opacity={0.88} />
              <rect x={54} y={16} width={12} height={10} fill="#FEF3C7" className="riverbank-ferry-window" opacity={0.8} />
              <rect x={74} y={16} width={12} height={10} fill="#FEF3C7" className="riverbank-ferry-window" opacity={0.8} />
              <rect x={94} y={16} width={12} height={10} fill="#FEF3C7" className="riverbank-ferry-window" opacity={0.8} />
              <rect x={150} y={-16} width={4} height={50} fill="#1d1007" opacity={0.88} />
              <circle cx={152} cy={-19} r={4} fill="#FEF3C7" className="riverbank-ferry-light" opacity={0.9} />
              <rect x={-34} y={44} width={28} height={4} fill="#FEF3C7" opacity={0.2} className="riverbank-ferry-light" />
            </g>

            {/* 棲鳥：停在遠景欄杆上橫桿（y=580），腳踩橫桿；行動版單層降級時仍可見 */}
            <g className="riverbank-birds">
              {BIRDS.map((b, i) => (
                <Bird key={i} {...b} />
              ))}
            </g>
          </g>
        </g>

        {/* ---------- 中景：紙雕欄杆（外層吃 p 視差、內層吃指標視差） ---------- */}
        <g className="riverbank-mid">
          <g className="riverbank-mid-ptr">
            <path d="M-20 900 L-20 806 L1460 806 L1460 900 Z" fill="#180b03" opacity={0.78} />
            <rect x={-20} y={798} width={1480} height={9} fill="#180b03" opacity={0.85} />
            <rect x={-20} y={852} width={1480} height={5} fill="#F5F0E1" opacity={0.1} />
            {Array.from({ length: 12 }, (_, i) => 40 + i * 122).map((x) => (
              <g key={x}>
                <rect x={x} y={806} width={11} height={94} fill="#180b03" opacity={0.85} />
                <rect x={x - 3} y={800} width={17} height={7} fill="#180b03" opacity={0.85} />
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  )
}
