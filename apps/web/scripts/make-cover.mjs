/**
 * Draw a blog cover for a post, as SVG, then hand it to the optimiser so the
 * same source yields the 21:9, 16:10 and OG crops.
 *
 * A cover is the post's subject made visual, plus the vermilion seal (always
 * present). Each theme names a drawing motif - `ink` is the wash-and-rings
 * branch, `line` is the process diagram - and a new subject should get a new
 * branch here rather than another set of ink parameters.
 *
 * Why draw it instead of screenshotting the hero: the shader needs a browser,
 * a GPU and eight seconds of animation to reach a good frame, and the result
 * differs per machine. An SVG is deterministic, diffable and regenerable.
 * It speaks the same language (indigo ink blooming on washi, a vermilion
 * stamp) without pretending to be the live scene.
 *
 * Colours are read from app/tokens.css at runtime, so the single source of
 * truth stays the token file: change a token and the next generated cover
 * follows. This script runs in plain Node, outside CSS, so it parses the
 * custom properties itself instead of inlining hex values.
 *
 * Usage:
 *   node scripts/make-cover.mjs --slug ink-ring-to-seal [--seed 7]
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { optimizePresets } from './optimize-media.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

/** Read the light-mode custom properties from tokens.css. */
function readTokens() {
  const css = readFileSync(join(ROOT, 'apps', 'web', 'app', 'tokens.css'), 'utf8')
  const want = ['--washi', '--sumi-900', '--indigo-900', '--indigo-800', '--indigo-300', '--vermilion']
  const tokens = {}
  for (const name of want) {
    const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{3,8})`))
    if (!match) throw new Error(`Token ${name} not found in tokens.css`)
    tokens[name] = match[1]
  }
  return tokens
}

const TOKENS = readTokens()
const TOKEN = {
  washi: TOKENS['--washi'],
  sumi: TOKENS['--sumi-900'],
  indigo900: TOKENS['--indigo-900'],
  indigo800: TOKENS['--indigo-800'],
  indigo300: TOKENS['--indigo-300'],
  vermilion: TOKENS['--vermilion'],
}

const W = 2520
const H = 1080

/** Deterministic PRNG (mulberry32) so a slug + seed always draws the same cover. */
function prng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * The subject lives in the central 16:10 window (1728 x 1080) so the 16:10
 * card crop and the 21:9 article crop show the same thing. The seal sits at
 * the right edge of that window, not the right edge of the 21:9 canvas.
 */
const SAFE_W = 1728
const SAFE_X0 = (W - SAFE_W) / 2

/**
 * Per-post compositions.
 *
 * Every cover used to draw the same picture: seven blots, five rings, the
 * seal at the right edge. Only the blot positions moved with the slug, so
 * four posts looked like one image with slight drift. A theme changes the
 * actual composition, not just the jitter: how many blots, how tight the
 * rings, whether the ink is a streak or a scatter, and where the seal sits.
 *
 * Unknown slugs pick a theme from hash(slug), so a new post never inherits
 * the previous one's look.
 */
const THEMES = {
  // Every theme names its drawing motif. `ink` is the wash-and-rings branch;
  // a post whose subject is not ink should get its own branch (see `line`)
  // rather than another set of ink parameters. The seal is drawn for every
  // motif: a cover always carries it.
  'ink-ring-to-seal': {
    motif: 'ink',
    blots: 4,
    rings: 7,
    spreadX: 0.24,
    spreadY: 0.26,
    radius: [0.2, 0.34],
    squish: [0.85, 1.05],
    seal: 'top-right',
  },
  // The post is about a ring turning into a blot, so the cover reuses the ink
  // motif but leans on the rings: more rings than blots, one dense centre.
  'ring-to-ink': {
    motif: 'ink',
    blots: 3,
    rings: 9,
    spreadX: 0.22,
    spreadY: 0.24,
    radius: [0.22, 0.36],
    squish: [0.9, 1.1],
    seal: 'top-right',
  },
  'payload-on-workers': {
    motif: 'ink',
    blots: 9,
    rings: 2,
    spreadX: 0.34,
    spreadY: 0.38,
    radius: [0.1, 0.18],
    squish: [0.95, 1.1],
    seal: 'bottom-right',
  },
  'ink-scene-threejs': {
    motif: 'ink',
    blots: 14,
    rings: 4,
    spreadX: 0.4,
    spreadY: 0.34,
    radius: [0.05, 0.13],
    squish: [0.6, 0.95],
    seal: 'center-right',
  },
  'scroll-driven-motion': {
    motif: 'ink',
    blots: 5,
    rings: 3,
    spreadX: 0.42,
    spreadY: 0.14,
    radius: [0.14, 0.26],
    squish: [0.35, 0.55],
    seal: 'bottom-left',
  },
  // The post is about a hamburger menu that toggles, so the cover is the
  // icon itself in ink - three ragged bars over a ghost X - with a light wash
  // behind it and the seal bottom-right like the closed panel's corner.
  'mobile-menu-motion': {
    motif: 'menu',
    blots: 2,
    rings: 1,
    spreadX: 0.46,
    spreadY: 0.3,
    radius: [0.12, 0.2],
    squish: [0.3, 0.45],
    seal: 'bottom-right',
  },
  // The post is about one 1px line drawn on scroll, so the cover is the same
  // diagram the home page shows: a vertical spine, ticks, four numbered
  // nodes. Not ink - the subject is the line itself.
  'process-line-draw': {
    motif: 'line',
    steps: 4,
    ticks: 5,
    spineX: 0.44,
    spineTop: 0.16,
    spineBottom: 0.84,
    // How far down the spine has been drawn: the cover is the scroll state
    // mid-way, not a finished rule.
    progress: 0.6,
    seal: 'bottom-right',
  },
  // The post is about the vermilion light that crosses an action button, so
  // the cover is that moment frozen: a dark button frame, the two-layer
  // vermilion band midway across it, and the seal in the corner.
  'vermilion-sweep': {
    motif: 'sweep',
    band: 0.52,
    seal: 'bottom-right',
  },
  // The principle card stack: five offset frames with only the top card's copy
  // readable. Not ink - the subject is the layered outline itself.
  'principle-card-stack': {
    motif: 'stack',
    cards: 5,
    seal: 'bottom-right',
  },
  // The 3D sticky card stack: five cards in perspective, the nearest one
  // carrying a numbered seal. Not the flat `stack` - the subject is depth.
  'card-stack-3d': {
    motif: 'deck',
    cards: 5,
    seal: 'top-right',
  },
  // Three architecture daylight covers. Each names its own motif rather than
  // reusing the ink wash: sunpath (equal-weight bands), shadow-plan (tower
  // elevation + ground sweep) and dusk-band (luminance floor at dusk).
  'section-weighted-daylight': {
    motif: 'sunpath',
    steps: 5,
    seal: 'bottom-right',
    wash: 0.25,
  },
  'tower-yaw-shadow-sweep': {
    motif: 'shadow-plan',
    steps: 5,
    seal: 'bottom-right',
    wash: 0.2,
  },
  'dusk-visibility': {
    motif: 'dusk-band',
    steps: 5,
    seal: 'bottom-right',
    wash: 0.15,
  },
  // Two coffee covers: the cup seen in cross-section (lathe profile + tilted
  // crema surface) for the making-of post, and a joystick-to-slosh diagram
  // for the inspiration entry. Both share the `coffee` branch.
  'coffee-cup-threejs': {
    motif: 'coffee',
    tilt: 0.11,
    seal: 'top-right',
    wash: 0.2,
  },
  'joystick-cup-slosh': {
    motif: 'coffee',
    tilt: -0.13,
    showJoystick: true,
    seal: 'bottom-right',
    wash: 0.16,
  },
  // Two dual-damping covers: one scroll target, two response curves arriving
  // at different times. The motif draws a step input plus fast/slow damping
  // traces and section ticks; the two slugs differ in seal corner and tilt.
  'dual-damping-scroll-progress': {
    motif: 'dual-damping',
    tilt: 0.09,
    seal: 'top-right',
    wash: 0.18,
  },
  'dual-damping-progress': {
    motif: 'dual-damping',
    tilt: -0.06,
    seal: 'bottom-right',
    wash: 0.14,
  },
}

const THEME_NAMES = Object.keys(THEMES)

function themeFor(slug) {
  if (THEMES[slug]) return { name: slug, ...THEMES[slug] }
  const name = THEME_NAMES[hash(slug) % THEME_NAMES.length]
  return { name, ...THEMES[name] }
}

/** Seal position inside the 16:10 safe window, anchored by corner. */
function sealOrigin(anchor, sealSize) {
  const inset = 210
  const midY = H / 2 - sealSize / 2
  switch (anchor) {
    case 'top-right':
      return { x: SAFE_X0 + SAFE_W - sealSize - inset, y: H * 0.22 }
    case 'bottom-right':
      return { x: SAFE_X0 + SAFE_W - sealSize - inset, y: H * 0.78 - sealSize }
    case 'bottom-left':
      return { x: SAFE_X0 + inset, y: H * 0.78 - sealSize }
    case 'center-right':
    default:
      return { x: SAFE_X0 + SAFE_W - sealSize - inset, y: midY }
  }
}

function inkBlobs(rand, theme) {
  const blobs = []
  for (let i = 0; i < theme.blots; i++) {
    const cx = SAFE_X0 + SAFE_W * (0.5 - theme.spreadX / 2 + rand() * theme.spreadX)
    const cy = H * (0.5 - theme.spreadY / 2 + rand() * theme.spreadY)
    const r =
      H * (theme.radius[0] + rand() * (theme.radius[1] - theme.radius[0]))
    const o = 0.16 + rand() * 0.2
    const squish =
      theme.squish[0] + rand() * (theme.squish[1] - theme.squish[0])
    blobs.push({ cx, cy, r, o, squish })
  }
  return blobs
}

/** The ink motif: overlapping wash blots plus distance-field rings. */
function inkLayers(theme, rand) {
  const blobs = inkBlobs(rand, theme)

  const blobEls = blobs
    .map(
      (b) => `
    <ellipse cx="${b.cx.toFixed(1)}" cy="${b.cy.toFixed(1)}"
      rx="${b.r.toFixed(1)}" ry="${(b.r * b.squish).toFixed(1)}"
      fill="url(#ink)" opacity="${b.o.toFixed(2)}" filter="url(#ragged)"/>`,
    )
    .join('')

  // Thin concentric rings echo the hero: distance-field rings around the
  // densest blob before the wash swallows them. The theme decides how many,
  // so a ring-led post reads differently from a scatter-led one.
  const ringCentre = blobs[0]
  const rings = Array.from({ length: theme.rings }, (_, i) => i)
    .map((i) => {
      const r = ringCentre.r * (0.5 + i * 0.16)
      return `<circle cx="${ringCentre.cx.toFixed(1)}" cy="${ringCentre.cy.toFixed(1)}" r="${r.toFixed(1)}"
        fill="none" stroke="${TOKEN.indigo800}" stroke-width="${i === 0 ? 2.5 : 1.4}"
        opacity="${(0.28 - i * 0.045).toFixed(3)}" filter="url(#ragged)"/>`
    })
    .join('')

  return `  <g>${blobEls}
  </g>
  <g>${rings}
  </g>`
}

/**
 * The line motif: the home page's process diagram, flattened.
 *
 * A vertical spine with ticks and numbered nodes, drawn only part of the way
 * down (theme.progress). The post is about stroke-dashoffset, so the cover is
 * the line caught mid-draw: solid above the front, faint nodes below it.
 */
function lineLayers(theme, rand) {
  const spineX = SAFE_X0 + SAFE_W * theme.spineX
  const y0 = H * theme.spineTop
  const y1 = H * theme.spineBottom
  const span = y1 - y0
  const progress = theme.progress ?? 1
  const front = y0 + span * progress

  const ticks = Array.from({ length: theme.ticks }, (_, i) => {
    const t = (i + 0.5) / theme.ticks
    const y = y0 + span * t
    if (y > front) return ''
    const len = 70 + rand() * 40
    return `<line x1="${spineX.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(spineX + len).toFixed(1)}" y2="${y.toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="2" opacity="${(0.35 - t * 0.2).toFixed(3)}" filter="url(#raggedFine)"/>`
  }).join('\n    ')

  const nodes = Array.from({ length: theme.steps }, (_, i) => {
    const t = theme.steps === 1 ? 0 : i / (theme.steps - 1)
    const y = y0 + span * t
    const n = String(i + 1).padStart(2, '0')
    // Steps the front has not reached yet stay visible but faint: the list
    // exists, the line just has not drawn to them.
    const reached = y <= front
    const opacity = reached ? 1 : 0.25
    return `<g filter="url(#raggedFine)" opacity="${opacity}">
      <rect x="${(spineX - 9).toFixed(1)}" y="${(y - 9).toFixed(1)}" width="18" height="18" fill="${TOKEN.indigo800}"/>
      <text x="${(spineX + 52).toFixed(1)}" y="${(y + 10).toFixed(1)}"
        font-family="Consolas, 'Courier New', monospace" font-size="34"
        letter-spacing="6" fill="${TOKEN.indigo800}" opacity="0.75">${n}</text>
    </g>`
  }).join('\n    ')

  // Solid above the front, fading out over the last few pixels: the wet edge
  // of a stroke still being drawn.
  return `  <defs>
    <linearGradient id="spine" x1="0" y1="${y0.toFixed(1)}" x2="0" y2="${front.toFixed(1)}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${TOKEN.indigo800}" stop-opacity="0.8"/>
      <stop offset="88%" stop-color="${TOKEN.indigo800}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${TOKEN.indigo800}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g>
    <line x1="${spineX.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${spineX.toFixed(1)}" y2="${front.toFixed(1)}"
      stroke="url(#spine)" stroke-width="3" filter="url(#raggedFine)"/>
    ${ticks}
    ${nodes}
  </g>`
}

/**
 * The menu motif: the hamburger itself, drawn as ink.
 *
 * Three ragged horizontal strokes - the closed state - with a faint X behind
 * them, the open state, so the image reads as a thing that toggles. Widths
 * jitter per bar and the middle one is shorter, the way a hand-inked menu
 * icon is never three identical rules. Everything stays inside the 16:10 safe
 * window so all three crops keep the subject.
 */
function menuLayers(theme, rand) {
  const x0 = SAFE_X0 + SAFE_W * 0.2
  // Kept clear of the seal's left edge (SAFE_X0 + SAFE_W - 510): the bars are
  // the subject, the seal is a stamp in the corner, not something they run
  // underneath.
  const maxW = SAFE_W * 0.44

  const bars = [0, 1, 2]
    .map((i) => {
      const w = maxW * (0.82 + rand() * 0.18) * (i === 1 ? 0.74 : 1)
      const x = x0 + (i === 1 ? maxW * 0.06 : 0)
      const y = H * (0.36 + i * 0.1)
      const h = H * (0.045 + rand() * 0.012)
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"
        fill="url(#inkBar)" opacity="${(0.92 - i * 0.14).toFixed(2)}" filter="url(#ragged)"/>`
    })
    .join('\n    ')

  // Ghost of the open state: the same strokes crossed into an X.
  const cx = x0 + maxW * 0.42
  const cy = H * 0.5
  const arm = H * 0.13
  const ghost = `<g opacity="0.1" stroke="${TOKEN.indigo900}" stroke-width="${(H * 0.018).toFixed(1)}" filter="url(#raggedFine)">
      <line x1="${(cx - arm).toFixed(1)}" y1="${(cy - arm).toFixed(1)}" x2="${(cx + arm).toFixed(1)}" y2="${(cy + arm).toFixed(1)}"/>
      <line x1="${(cx - arm).toFixed(1)}" y1="${(cy + arm).toFixed(1)}" x2="${(cx + arm).toFixed(1)}" y2="${(cy - arm).toFixed(1)}"/>
    </g>`

  return `  <g>
    ${ghost}
    ${bars}
  </g>`
}

/**
 * The sweep motif: the action button caught mid-light.
 *
 * A dark panel with a hairline indigo frame stands in for the button, and the
 * vermilion band crosses it: a narrow 20% core over a wide 10% halo, the same
 * two layers the CSS uses. `theme.band` is where the core sits horizontally
 * (0 = entering from the left, 1 = fully out to the right), so the frozen
 * frame shows the light in motion rather than at rest.
 */
function sweepLayers(theme) {
  const panelX = SAFE_X0 + SAFE_W * 0.14
  const panelY = H * 0.3
  const panelW = SAFE_W * 0.56
  const panelH = H * 0.36
  const band = theme.band ?? 0.5
  const coreX = panelX + panelW * band
  // Slight tilt so the band matches the 105deg light on the site.
  const skew = 0.28

  const bandPath = (width, opacity) => {
    const half = width / 2
    const top = panelY - H * 0.08
    const bottom = panelY + panelH + H * 0.08
    const offset = (bottom - top) * skew
    return `<path d="M ${(coreX - half - offset).toFixed(1)} ${top.toFixed(1)}
      L ${(coreX + half - offset).toFixed(1)} ${top.toFixed(1)}
      L ${(coreX + half).toFixed(1)} ${bottom.toFixed(1)}
      L ${(coreX - half).toFixed(1)} ${bottom.toFixed(1)} Z"
      fill="${TOKEN.vermilion}" opacity="${opacity}"/>`
  }

  return `  <g>
    <rect x="${panelX.toFixed(1)}" y="${panelY.toFixed(1)}" width="${panelW.toFixed(1)}" height="${panelH.toFixed(1)}"
      fill="${TOKEN.sumi}" opacity="0.92"/>
    <rect x="${panelX.toFixed(1)}" y="${panelY.toFixed(1)}" width="${panelW.toFixed(1)}" height="${panelH.toFixed(1)}"
      fill="none" stroke="${TOKEN.indigo300}" stroke-width="3"/>
    <text x="${(panelX + panelW * 0.08).toFixed(1)}" y="${(panelY + panelH * 0.62).toFixed(1)}"
      font-family="Consolas, 'Courier New', monospace" font-size="52" letter-spacing="12"
      fill="${TOKEN.washi}" opacity="0.85">ALL WORKS</text>
    ${bandPath(panelW * 0.85, 0.1)}
    ${bandPath(panelW * 0.32, 0.2)}
  </g>`
}

/**
 * The stack motif: the principle cards, frozen one layer deep.
 *
 * Five offset frames - outline only, each fainter than the one above - so the
 * image reads as depth without any fill. Only the top card carries content: a
 * vertical rule and a short line of copy, the same left/middle/right split the
 * component uses. The seal is the stamp in the corner, as on every cover.
 */
function stackLayers(theme, rand) {
  const count = theme.cards ?? 5
  const step = 26
  const cardW = SAFE_W * 0.52
  const cardH = H * 0.4
  const x0 = SAFE_X0 + SAFE_W * 0.12
  const y0 = H * 0.3

  // Back to front: the deepest card is drawn first and sits lowest.
  const frames = Array.from({ length: count }, (_, i) => i)
    .reverse()
    .map((depth) => {
      const x = x0 + depth * step * 0.35
      const y = y0 + depth * step
      const opacity = (0.4 - depth * 0.06).toFixed(3)
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}"
        fill="none" stroke="${TOKEN.sumi}" stroke-width="2" opacity="${opacity}" filter="url(#raggedFine)"/>`
    })
    .join('\n    ')

  // Top card content: index tick, the character block, a vertical rule, copy.
  const tx = x0
  const ty = y0
  const ruleX = tx + cardW * 0.33
  const content = `<g opacity="0.85">
    <line x1="${ruleX.toFixed(1)}" y1="${(ty + cardH * 0.22).toFixed(1)}" x2="${ruleX.toFixed(1)}" y2="${(ty + cardH * 0.78).toFixed(1)}"
      stroke="${TOKEN.sumi}" stroke-width="2" opacity="0.55" filter="url(#raggedFine)"/>
    <rect x="${(tx + cardW * 0.08).toFixed(1)}" y="${(ty + cardH * 0.24).toFixed(1)}" width="${(cardW * 0.16).toFixed(1)}" height="${(cardH * 0.3).toFixed(1)}"
      fill="${TOKEN.indigo900}" opacity="0.8" filter="url(#ragged)"/>
    <line x1="${(tx + cardW * 0.4).toFixed(1)}" y1="${(ty + cardH * 0.34).toFixed(1)}" x2="${(tx + cardW * (0.72 + rand() * 0.12)).toFixed(1)}" y2="${(ty + cardH * 0.34).toFixed(1)}"
      stroke="${TOKEN.indigo900}" stroke-width="6" opacity="0.7" filter="url(#raggedFine)"/>
    <line x1="${(tx + cardW * 0.4).toFixed(1)}" y1="${(ty + cardH * 0.5).toFixed(1)}" x2="${(tx + cardW * (0.78 + rand() * 0.06)).toFixed(1)}" y2="${(ty + cardH * 0.5).toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="3" opacity="0.5" filter="url(#raggedFine)"/>
    <line x1="${(tx + cardW * 0.4).toFixed(1)}" y1="${(ty + cardH * 0.6).toFixed(1)}" x2="${(tx + cardW * (0.62 + rand() * 0.1)).toFixed(1)}" y2="${(ty + cardH * 0.6).toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="3" opacity="0.4" filter="url(#raggedFine)"/>
  </g>`

  return `  <g>
    ${frames}
    ${content}
  </g>`
}

/**
 * The deck motif: the 3D card stack seen in perspective.
 *
 * Unlike `stack`, where frames sit offset in one plane, the cards here recede:
 * each deeper card is smaller, higher and further right, as if the stack were
 * tilted away from the viewer. The nearest card is drawn last and carries the
 * numbered seal plus a short line of copy, mirroring the demo's card. The AF
 * stamp stays in the corner as on every cover.
 */
function deckLayers(theme, rand) {
  const count = theme.cards ?? 5
  const cardW = SAFE_W * 0.46
  const cardH = H * 0.36
  // The front card (02, after 01 leaves) sits low-left; the rest recede.
  const baseX = SAFE_X0 + SAFE_W * 0.16
  const baseY = H * 0.46
  const stepX = 18
  const stepY = 30
  const shrink = 0.05

  // Cards 03..05 and then 02: the front card is index 1 (02), deeper ones
  // follow it. Drawn deepest first so each overlaps the one behind.
  const behind = Array.from({ length: count - 1 }, (_, i) => count - 1 - i)
    .filter((n) => n >= 2)
    .map((n) => {
      const depth = n - 1
      const scale = 1 - depth * shrink
      const w = cardW * scale
      const h = cardH * scale
      const x = baseX + depth * stepX
      const y = baseY - depth * stepY
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"
        fill="${TOKEN.washi}" fill-opacity="0.35" stroke="${TOKEN.indigo800}" stroke-width="2"
        opacity="${(0.5 - depth * 0.06).toFixed(3)}" filter="url(#raggedFine)"/>`
    })
    .join('\n    ')

  // The front card (02): the one that stepped up into 01's place.
  const front = `<rect x="${baseX.toFixed(1)}" y="${baseY.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}"
    fill="${TOKEN.washi}" fill-opacity="0" stroke="${TOKEN.sumi}" stroke-width="3"
    opacity="0.85" filter="url(#raggedFine)"/>`

  // The big numbered seal, dead centre on the front card.
  const sealSize = H * 0.14
  const cx = baseX + cardW / 2
  const cy = baseY + cardH / 2
  const seal = `<g transform="rotate(-3 ${cx.toFixed(1)} ${cy.toFixed(1)})" filter="url(#raggedFine)">
    <rect x="${(cx - sealSize / 2).toFixed(1)}" y="${(cy - sealSize / 2).toFixed(1)}"
      width="${sealSize.toFixed(1)}" height="${sealSize.toFixed(1)}" fill="${TOKEN.vermilion}" opacity="0.92"/>
    <rect x="${(cx - sealSize / 2 + 10).toFixed(1)}" y="${(cy - sealSize / 2 + 10).toFixed(1)}"
      width="${(sealSize - 20).toFixed(1)}" height="${(sealSize - 20).toFixed(1)}"
      fill="none" stroke="${TOKEN.washi}" stroke-width="3" opacity="0.8"/>
    <text x="${cx.toFixed(1)}" y="${(cy + sealSize * 0.18).toFixed(1)}" text-anchor="middle"
      font-family="Consolas, 'Courier New', monospace" font-size="${(sealSize * 0.5).toFixed(1)}"
      font-weight="700" fill="${TOKEN.washi}">02</text>
  </g>`

  // Two faint copy rules near the bottom, kept clear of the seal.
  const rules = `<g opacity="0.5">
    <line x1="${(baseX + cardW * 0.08).toFixed(1)}" y1="${(baseY + cardH * 0.86).toFixed(1)}"
      x2="${(baseX + cardW * (0.5 + rand() * 0.12)).toFixed(1)}" y2="${(baseY + cardH * 0.86).toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="3" filter="url(#raggedFine)"/>
    <line x1="${(baseX + cardW * 0.08).toFixed(1)}" y1="${(baseY + cardH * 0.92).toFixed(1)}"
      x2="${(baseX + cardW * (0.32 + rand() * 0.1)).toFixed(1)}" y2="${(baseY + cardH * 0.92).toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="3" opacity="0.7" filter="url(#raggedFine)"/>
  </g>`

  // Card 01, caught leaving: lifted up and right, tilted, faded.
  const exitX = baseX + cardW * 0.62
  const exitY = baseY - cardH * 0.74
  const exitScale = 0.92
  const exitW = cardW * exitScale
  const exitH = cardH * exitScale
  const leaving = `<g transform="rotate(10 ${(exitX + exitW / 2).toFixed(1)} ${(exitY + exitH / 2).toFixed(1)})" opacity="0.38">
    <rect x="${exitX.toFixed(1)}" y="${exitY.toFixed(1)}" width="${exitW.toFixed(1)}" height="${exitH.toFixed(1)}"
      fill="${TOKEN.washi}" fill-opacity="0.2" stroke="${TOKEN.indigo900}" stroke-width="2" filter="url(#raggedFine)"/>
    <text x="${(exitX + 34).toFixed(1)}" y="${(exitY + 62).toFixed(1)}"
      font-family="Consolas, 'Courier New', monospace" font-size="34"
      font-weight="700" fill="${TOKEN.indigo900}">01</text>
  </g>`

  // Arrow: where 01 was, to where it is going. Indigo, never vermilion, and it
  // starts to the right of the central seal so the two never overlap.
  const ax0 = baseX + cardW * 0.8
  const ay0 = baseY + cardH * 0.62
  const ax1 = exitX + exitW * 0.28
  const ay1 = exitY + exitH * 0.82
  const midX = (ax0 + ax1) / 2 + 60
  const midY = (ay0 + ay1) / 2
  const arrow = `<path d="M ${ax0.toFixed(1)} ${ay0.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${ax1.toFixed(1)} ${ay1.toFixed(1)}"
    fill="none" stroke="${TOKEN.indigo800}" stroke-width="4" opacity="0.55"
    marker-end="url(#deckArrow)"/>`

  return `  <g>
    ${behind}
    ${front}
    ${rules}
    ${seal}
    ${leaving}
    ${arrow}
  </g>`
}

/**
 * The sunpath motif: five equal-weight section ticks along a spine, a dotted
 * sun arc rising from 18° to 60°, and progressively angled ground shadows.
 * The cover is the section map itself, not an ink wash.
 */
function sunpathLayers(theme) {
  const count = theme.steps ?? 5
  const spineX = SAFE_X0 + SAFE_W * 0.14
  const x1 = SAFE_X0 + SAFE_W * 0.82
  const y0 = H * 0.2
  const y1 = H * 0.8

  const ticks = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const y = y0 + (y1 - y0) * t
    const len = 90 + (1 - Math.sin(Math.PI * t)) * 120
    return `<g filter="url(#raggedFine)">
      <line x1="${spineX.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y.toFixed(1)}"
        stroke="${TOKEN.indigo800}" stroke-width="1.5" opacity="${(0.35 + t * 0.35).toFixed(3)}"/>
      <text x="${(spineX - 74).toFixed(1)}" y="${(y + 11).toFixed(1)}"
        font-family="Consolas, 'Courier New', monospace" font-size="30" letter-spacing="4"
        fill="${TOKEN.indigo900}" opacity="0.8">${String(i + 1).padStart(2, '0')}</text>
      <rect x="${(spineX + 180 + t * 360).toFixed(1)}" y="${(y + 12).toFixed(1)}"
        width="${len.toFixed(1)}" height="3" fill="${TOKEN.indigo800}" opacity="0.45"/>
    </g>`
  }).join('\n    ')

  const arcPoints = Array.from({ length: 28 }, (_, i) => {
    const t = i / 27
    const x = spineX + 120 + t * (x1 - spineX - 180)
    const y = H * (0.62 - 0.42 * Math.sin(Math.PI * t))
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

  return `  <g>
    <polyline points="${arcPoints}" fill="none" stroke="${TOKEN.indigo300}" stroke-width="5"
      stroke-dasharray="14 12" opacity="0.85" filter="url(#raggedFine)"/>
    ${ticks}
  </g>`
}

/**
 * The shadow-plan motif: a gridded tower elevation above five ground shadow
 * bands sweeping across the plane as p goes 0..1.
 */
function shadowPlanLayers(theme) {
  const count = theme.steps ?? 5
  const cx = SAFE_X0 + SAFE_W * 0.44
  const towerW = SAFE_W * 0.18
  const towerTop = H * 0.16
  const groundY = H * 0.58

  const grid = Array.from({ length: 9 }, (_, i) => {
    const y = towerTop + ((groundY - towerTop) * i) / 8
    return `<line x1="${(cx - towerW / 2).toFixed(1)}" y1="${y.toFixed(1)}"
      x2="${(cx + towerW / 2).toFixed(1)}" y2="${y.toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="2" opacity="0.55"/>`
  }).join('\n    ')
  const mullions = [-0.25, 0, 0.25]
    .map((q) => {
      const x = cx + towerW * q
      return `<line x1="${x.toFixed(1)}" y1="${towerTop.toFixed(1)}" x2="${x.toFixed(1)}" y2="${groundY.toFixed(1)}"
        stroke="${TOKEN.indigo900}" stroke-width="1.5" opacity="0.45"/>`
    })
    .join('\n    ')

  const shadows = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const y = groundY + 55 + i * 62
    const shift = (0.5 - t) * SAFE_W * 0.56
    const x0 = cx + shift - 90
    return `<rect x="${x0.toFixed(1)}" y="${y.toFixed(1)}" width="180" height="5"
      fill="${TOKEN.indigo800}" opacity="${(0.25 + t * 0.45).toFixed(3)}" filter="url(#raggedFine)"/>`
  }).join('\n    ')

  return `  <g filter="url(#raggedFine)">
    <rect x="${(cx - towerW / 2).toFixed(1)}" y="${towerTop.toFixed(1)}"
      width="${towerW.toFixed(1)}" height="${(groundY - towerTop).toFixed(1)}"
      fill="none" stroke="${TOKEN.sumi}" stroke-width="3" opacity="0.8"/>
    ${grid}
    ${mullions}
    <line x1="${(SAFE_X0 + SAFE_W * 0.08).toFixed(1)}" y1="${groundY.toFixed(1)}"
      x2="${(SAFE_X0 + SAFE_W * 0.84).toFixed(1)}" y2="${groundY.toFixed(1)}"
      stroke="${TOKEN.sumi}" stroke-width="2" opacity="0.6"/>
    ${shadows}
  </g>`
}

/**
 * The dusk-band motif: a muted horizon, a crisp indigo-outlined tower and five
 * luminance bands encoding the visibility floor at p = 1. No orange wash —
 * the subject is precisely what stays readable when dusk settles.
 */
function duskBandLayers(theme) {
  const count = theme.steps ?? 5
  const horizonY = H * 0.72
  const cx = SAFE_X0 + SAFE_W * 0.4
  const towerW = SAFE_W * 0.16
  const towerTop = H * 0.2

  const bands = Array.from({ length: count }, (_, i) => {
    const y = H * (0.28 + i * 0.1)
    return `<rect x="${(SAFE_X0 + SAFE_W * 0.68).toFixed(1)}" y="${y.toFixed(1)}"
      width="${(SAFE_W * 0.2).toFixed(1)}" height="4"
      fill="${TOKEN.indigo800}" opacity="${(0.2 + i * 0.12).toFixed(3)}"/>`
  }).join('\n    ')

  return `  <g filter="url(#raggedFine)">
    <rect x="${(SAFE_X0 + SAFE_W * 0.04).toFixed(1)}" y="${horizonY.toFixed(1)}"
      width="${(SAFE_W * 0.82).toFixed(1)}" height="3" fill="${TOKEN.sumi}" opacity="0.55"/>
    <rect x="${(cx - towerW / 2).toFixed(1)}" y="${towerTop.toFixed(1)}"
      width="${towerW.toFixed(1)}" height="${(horizonY - towerTop).toFixed(1)}"
      fill="${TOKEN.sumi}" opacity="0.28"/>
    <rect x="${(cx - towerW / 2).toFixed(1)}" y="${towerTop.toFixed(1)}"
      width="${towerW.toFixed(1)}" height="${(horizonY - towerTop).toFixed(1)}"
      fill="none" stroke="${TOKEN.indigo300}" stroke-width="4" opacity="0.95"/>
    ${bands}
  </g>`
}

/**
 * The coffee motif: the cup itself in elevation, drawn as an ink cross-section.
 *
 * The outer and inner profiles are the same silhouette family as the demo's
 * LatheGeometry, with a tilted liquid line + concentric ripple rings inside.
 * The handle is a single continuous curve to the right. When `showJoystick`
 * is set, a small 360-degree stick control appears lower left with an indigo
 * vector pointing into the cup — the subject of the inspiration entry.
 */
function coffeeLayers(theme, rand) {
  const cx = SAFE_X0 + SAFE_W * 0.42
  const cy = H * 0.52
  const tilt = theme.tilt ?? 0.1
  const cupTop = cy - H * 0.23
  const cupBottom = cy + H * 0.24
  const topRx = H * 0.24
  const botRx = H * 0.17
  const wall = 10

  const outerPath = `M ${(cx - topRx).toFixed(1)} ${cupTop.toFixed(1)}
    C ${(cx - topRx * 0.94).toFixed(1)} ${(cy + H * 0.04).toFixed(1)},
      ${(cx - botRx * 1.1).toFixed(1)} ${(cupBottom - H * 0.05).toFixed(1)},
      ${(cx - botRx).toFixed(1)} ${cupBottom.toFixed(1)}
    L ${(cx + botRx).toFixed(1)} ${cupBottom.toFixed(1)}
    C ${(cx + botRx * 1.1).toFixed(1)} ${(cupBottom - H * 0.05).toFixed(1)},
      ${(cx + topRx * 0.94).toFixed(1)} ${(cy + H * 0.04).toFixed(1)},
      ${(cx + topRx).toFixed(1)} ${cupTop.toFixed(1)}`
  const innerPath = `M ${(cx - topRx + wall).toFixed(1)} ${(cupTop + 8).toFixed(1)}
    C ${(cx - topRx * 0.9 + wall).toFixed(1)} ${(cy + H * 0.04).toFixed(1)},
      ${(cx - botRx * 1.05 + wall).toFixed(1)} ${(cupBottom - H * 0.06).toFixed(1)},
      ${(cx - botRx + wall).toFixed(1)} ${(cupBottom - 8).toFixed(1)}
    L ${(cx + botRx - wall).toFixed(1)} ${(cupBottom - 8).toFixed(1)}
    C ${(cx + botRx * 1.05 - wall).toFixed(1)} ${(cupBottom - H * 0.06).toFixed(1)},
      ${(cx + topRx * 0.9 - wall).toFixed(1)} ${(cy + H * 0.04).toFixed(1)},
      ${(cx + topRx - wall).toFixed(1)} ${(cupTop + 8).toFixed(1)}`

  // The liquid surface is an ellipse tilted by `tilt` radians; ripples echo
  // the low-frequency travelling + standing waves of liquidSurfaceYVec2.
  const surfaceY = cupTop + H * 0.09
  const surfaceRx = topRx - wall - 4
  const surfaceRy = H * 0.037
  const ripples = Array.from({ length: 4 }, (_, i) => {
    const s = 0.82 - i * 0.2
    return `<ellipse cx="0" cy="0" rx="${(surfaceRx * s).toFixed(1)}" ry="${(surfaceRy * s).toFixed(1)}"
      fill="none" stroke="${TOKEN.washi}" stroke-width="${i === 0 ? 3 : 1.6}"
      opacity="${(0.65 - i * 0.12).toFixed(2)}" filter="url(#raggedFine)"/>`
  }).join('\n      ')

  const handlePath = `M ${(cx + topRx - 16).toFixed(1)} ${(cupTop + H * 0.075).toFixed(1)}
    C ${(cx + topRx + H * 0.22).toFixed(1)} ${(cupTop + H * 0.05).toFixed(1)},
      ${(cx + topRx + H * 0.24).toFixed(1)} ${(cy + H * 0.15).toFixed(1)},
      ${(cx + topRx - 26).toFixed(1)} ${(cy + H * 0.16).toFixed(1)}`

  // Steam: three rising indigo hairlines, no orange wash.
  const steam = [-0.4, 0, 0.4]
    .map((q, i) => {
      const sx = cx + topRx * q
      const sy = cupTop - H * 0.03
      const bend = (rand() - 0.5) * 46
      return `<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)}
        Q ${(sx + bend).toFixed(1)} ${(sy - H * 0.08).toFixed(1)},
          ${(sx - bend * 0.6).toFixed(1)} ${(sy - H * 0.16).toFixed(1)}"
        fill="none" stroke="${TOKEN.indigo300}" stroke-width="3"
        opacity="${(0.55 - i * 0.08).toFixed(2)}" filter="url(#raggedFine)"/>`
    })
    .join('\n    ')

  const joystick = theme.showJoystick
    ? (() => {
        const jx = SAFE_X0 + SAFE_W * 0.14
        const jy = H * 0.72
        const jr = H * 0.12
        const knobX = jx + jr * 0.62
        const knobY = jy - jr * 0.28
        return `<g filter="url(#raggedFine)">
      <circle cx="${jx.toFixed(1)}" cy="${jy.toFixed(1)}" r="${jr.toFixed(1)}"
        fill="none" stroke="${TOKEN.indigo800}" stroke-width="2" opacity="0.65"/>
      <line x1="${jx.toFixed(1)}" y1="${jy.toFixed(1)}" x2="${knobX.toFixed(1)}" y2="${knobY.toFixed(1)}"
        stroke="${TOKEN.indigo900}" stroke-width="5" opacity="0.85"/>
      <circle cx="${knobX.toFixed(1)}" cy="${knobY.toFixed(1)}" r="22"
        fill="${TOKEN.indigo900}" opacity="0.9"/>
      <path d="M ${(knobX + 36).toFixed(1)} ${(knobY - 18).toFixed(1)}
        Q ${(cx - topRx - 80).toFixed(1)} ${(surfaceY - 60).toFixed(1)},
          ${(cx - topRx + 40).toFixed(1)} ${(surfaceY + 6).toFixed(1)}"
        fill="none" stroke="${TOKEN.indigo800}" stroke-width="3"
        stroke-dasharray="14 12" opacity="0.6" marker-end="url(#deckArrow)"/>
    </g>`
      })()
    : ''

  return `  <g transform="rotate(${(tilt * 180 / Math.PI).toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})">
    ${steam}
    <path d="${outerPath} Z" fill="${TOKEN.washi}" fill-opacity="0.35"
      stroke="${TOKEN.sumi}" stroke-width="7" opacity="0.9" filter="url(#raggedFine)"/>
    <path d="${innerPath}" fill="none" stroke="${TOKEN.indigo800}" stroke-width="3"
      opacity="0.65" filter="url(#raggedFine)"/>
    <path d="${handlePath}" fill="none" stroke="${TOKEN.sumi}" stroke-width="10"
      opacity="0.9" filter="url(#raggedFine)"/>
    <ellipse cx="${cx.toFixed(1)}" cy="${cupTop.toFixed(1)}" rx="${topRx.toFixed(1)}" ry="${surfaceRy.toFixed(1)}"
      fill="none" stroke="${TOKEN.sumi}" stroke-width="4" opacity="0.85" filter="url(#raggedFine)"/>
    <g transform="rotate(${(tilt * 180 / Math.PI * 1.4).toFixed(2)} ${cx.toFixed(1)} ${surfaceY.toFixed(1)})">
      <ellipse cx="${cx.toFixed(1)}" cy="${surfaceY.toFixed(1)}" rx="${surfaceRx.toFixed(1)}" ry="${surfaceRy.toFixed(1)}"
        fill="${TOKEN.indigo900}" opacity="0.88"/>
      <g transform="translate(${cx.toFixed(1)} ${surfaceY.toFixed(1)})">
        ${ripples}
      </g>
    </g>
    <line x1="${(cx - botRx - 70).toFixed(1)}" y1="${(cupBottom + 34).toFixed(1)}"
      x2="${(cx + botRx + 70).toFixed(1)}" y2="${(cupBottom + 34).toFixed(1)}"
      stroke="${TOKEN.indigo800}" stroke-width="3" opacity="0.6"/>
  </g>
  ${joystick}`
}

/**
 * The dual-damping motif: one stepped scroll target and two damped response
 * curves (fast mid 0.07, slow far 0.035) arriving at different times, over
 * five section ticks. The composition visualizes the lag itself.
 */
function dualDampingLayers(theme) {
  const x0 = SAFE_X0 + SAFE_W * 0.1
  const span = SAFE_W * 0.74
  const baseY = H * 0.76
  const amp = H * 0.44
  const tilt = theme.tilt ?? 0.08

  // Five equal section ticks along the baseline.
  let ticks = ''
  for (let i = 0; i <= 4; i++) {
    const x = x0 + (span * i) / 4
    ticks += `
    <line x1="${x.toFixed(1)}" y1="${(baseY - amp * 1.12).toFixed(1)}"
      x2="${x.toFixed(1)}" y2="${(baseY + 26).toFixed(1)}"
      stroke="${TOKEN.indigo300}" stroke-width="2" opacity="${i === 0 || i === 4 ? '0.55' : '0.28'}"/>
    <text x="${(x - 12).toFixed(1)}" y="${(baseY + 56).toFixed(1)}"
      fill="${TOKEN.indigo800}" font-family="monospace" font-size="24" opacity="0.7">0${i * 25}</text>`
  }

  // Dashed target step: where the scroll wants both layers to be.
  const targetX = x0 + span * (0.62 + tilt)
  const targetStep = `
    <line x1="${x0.toFixed(1)}" y1="${baseY.toFixed(1)}"
      x2="${targetX.toFixed(1)}" y2="${baseY.toFixed(1)}"
      stroke="${TOKEN.sumi}" stroke-width="4" opacity="0.7"/>
    <line x1="${targetX.toFixed(1)}" y1="${baseY.toFixed(1)}"
      x2="${targetX.toFixed(1)}" y2="${(baseY - amp).toFixed(1)}"
      stroke="${TOKEN.sumi}" stroke-width="4" stroke-dasharray="12 12" opacity="0.85"/>
    <line x1="${targetX.toFixed(1)}" y1="${(baseY - amp).toFixed(1)}"
      x2="${(x0 + span).toFixed(1)}" y2="${(baseY - amp).toFixed(1)}"
      stroke="${TOKEN.sumi}" stroke-width="4" stroke-dasharray="12 12" opacity="0.85"/>`

  // Two exponential responses starting at the step: mid 0.07, far 0.035.
  const curve = (damping, color, width, opacity) => {
    const pts = []
    const steps = 56
    for (let i = 0; i <= steps; i++) {
      const q = i / steps
      const dx = (targetX - x0) * q
      const response = 1 - Math.exp(-damping * 80 * q)
      const x = x0 + dx
      const y = baseY - amp * response
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
    }
    return `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}"
      stroke-width="${width}" opacity="${opacity}" stroke-linecap="square"/>`
  }

  return `
  <g filter="url(#raggedFine)">
    ${ticks}
    <line x1="${x0.toFixed(1)}" y1="${baseY.toFixed(1)}"
      x2="${(x0 + span).toFixed(1)}" y2="${baseY.toFixed(1)}"
      stroke="${TOKEN.indigo900}" stroke-width="3" opacity="0.6"/>
    ${targetStep}
    ${curve(0.035, TOKEN.indigo800, 9, '0.65')}
    ${curve(0.07, TOKEN.indigo300, 12, '0.95')}
  </g>`
}

export function coverSvg({ slug, seed = 0, theme: themeOverride }) {
  const rand = prng(hash(slug) ^ (seed * 2654435761))
  const theme = themeOverride
    ? { name: themeOverride, ...(THEMES[themeOverride] ?? themeFor(slug)) }
    : themeFor(slug)
  const motif = theme.motif ?? 'ink'

  const sealSize = 300
  const { x: sealX, y: sealY } = sealOrigin(theme.seal, sealSize)

  // Shared wash gradient; the line motif keeps it faint so the diagram reads.
  const washDef = `<radialGradient id="wash" cx="38%" cy="46%" r="62%">
      <stop offset="0%" stop-color="${TOKEN.indigo900}" stop-opacity="0.5"/>
      <stop offset="70%" stop-color="${TOKEN.washi}" stop-opacity="0"/>
    </radialGradient>`
  const grainDef = `<filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${seed + 11}"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.06"/></feComponentTransfer>
    </filter>`
  const sealEdgeDef = `<filter id="sealEdge" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="${seed + 5}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`

  let defs
  let subject
  let washOpacity = 1

  if (motif === 'line') {
    // Hairline displacement: enough to look hand-drawn, far from the 70 the
    // ink wash uses (that scale would tear a 3px stroke apart).
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 3}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = lineLayers(theme, rand)
    washOpacity = 0.25
  } else if (motif === 'menu') {
    // The menu is a graphic subject, not a wash: a fine displacement keeps
    // the strokes inked rather than vector-clean, and a vertical gradient
    // gives each bar a dense centre that fades at its ends.
    defs = `${washDef}
    <linearGradient id="inkBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${TOKEN.indigo900}" stop-opacity="0.25"/>
      <stop offset="30%" stop-color="${TOKEN.sumi}" stop-opacity="0.95"/>
      <stop offset="75%" stop-color="${TOKEN.indigo900}" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="${TOKEN.indigo800}" stop-opacity="0.15"/>
    </linearGradient>
    <filter id="ragged" x="-30%" y="-30%" width="160%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="${seed + 3}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = menuLayers(theme, rand)
    washOpacity = 0.35
  } else if (motif === 'sweep') {
    // No wash: the panel is the subject and needs a clean ground so the
    // band's two opacities read as two distinct layers.
    defs = `${washDef}
    ${grainDef}
    ${sealEdgeDef}`
    subject = sweepLayers(theme)
    washOpacity = 0
  } else if (motif === 'stack') {
    // Outline subject: a fine displacement keeps the frames hand-drawn, and
    // the wash stays faint so the hairlines survive it.
    defs = `${washDef}
    <filter id="ragged" x="-30%" y="-30%" width="160%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="${seed + 3}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = stackLayers(theme, rand)
    washOpacity = 0.3
  } else if (motif === 'deck') {
    // Outline subject like `stack`, but the frames recede: a fine displacement
    // keeps them hand-drawn and the wash stays faint so the hairlines survive.
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <marker id="deckArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${TOKEN.indigo800}" opacity="0.55"/>
    </marker>
    ${grainDef}
    ${sealEdgeDef}`
    subject = deckLayers(theme, rand)
    washOpacity = 0.3
  } else if (motif === 'sunpath') {
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = sunpathLayers(theme)
    washOpacity = theme.wash ?? 0.25
  } else if (motif === 'shadow-plan') {
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = shadowPlanLayers(theme)
    washOpacity = theme.wash ?? 0.2
  } else if (motif === 'dusk-band') {
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = duskBandLayers(theme)
    washOpacity = theme.wash ?? 0.15
  } else if (motif === 'coffee') {
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="objectBoundingBox" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <marker id="deckArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${TOKEN.indigo800}" opacity="0.6"/>
    </marker>
    ${grainDef}
    ${sealEdgeDef}`
    subject = coffeeLayers(theme, rand)
    washOpacity = theme.wash ?? 0.2
  } else if (motif === 'dual-damping') {
    defs = `${washDef}
    <filter id="raggedFine" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = dualDampingLayers(theme)
    washOpacity = theme.wash ?? 0.16
  } else {
    defs = `<radialGradient id="ink" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${TOKEN.sumi}" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="${TOKEN.indigo900}" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="${TOKEN.indigo800}" stop-opacity="0"/>
    </radialGradient>
    ${washDef}
    <filter id="ragged" x="-30%" y="-30%" width="160%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="${seed + 3}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    ${grainDef}
    ${sealEdgeDef}`
    subject = inkLayers(theme, rand)
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    ${defs}
  </defs>

  <rect width="${W}" height="${H}" fill="${TOKEN.washi}"/>
  <rect width="${W}" height="${H}" fill="url(#wash)"${washOpacity === 1 ? '' : ` opacity="${washOpacity}"`}/>

${subject}

  <g transform="translate(${sealX} ${sealY}) rotate(-3 ${sealSize / 2} ${sealSize / 2})" filter="url(#sealEdge)">
    <rect width="${sealSize}" height="${sealSize}" fill="${TOKEN.vermilion}" opacity="0.94"/>
    <rect x="14" y="14" width="${sealSize - 28}" height="${sealSize - 28}" fill="none"
      stroke="${TOKEN.washi}" stroke-width="6" opacity="0.85"/>
    <text x="${sealSize / 2}" y="${sealSize / 2 + 46}" text-anchor="middle"
      font-family="Georgia, 'Times New Roman', serif" font-size="150" font-weight="700"
      fill="${TOKEN.washi}" letter-spacing="2">AF</text>
  </g>

  <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.5"/>
</svg>`
}

// CLI
const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isCli) {
  const args = process.argv.slice(2)
  const slugFlag = args.indexOf('--slug')
  const seedFlag = args.indexOf('--seed')
  const slug = slugFlag >= 0 ? args[slugFlag + 1] : 'untitled'
  const seed = seedFlag >= 0 ? Number(args[seedFlag + 1]) : 0
  const themeFlag = args.indexOf('--theme')
  const theme = themeFlag >= 0 ? args[themeFlag + 1] : undefined

  const svg = Buffer.from(coverSvg({ slug, seed, theme }))
  const results = await optimizePresets(svg, slug)
  for (const [name, r] of Object.entries(results)) {
    console.log(`${name}: ${r.width}x${r.height} ${(r.bytes / 1024).toFixed(1)} KB (q${r.quality}) -> ${r.file}`)
  }
}
