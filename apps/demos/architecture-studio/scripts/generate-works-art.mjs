#!/usr/bin/env node
/**
 * Deterministic pixel-art generator for the six "Selected Works" completed
 * buildings in the architecture-studio demo.
 *
 * Renders a logical pixel grid into a crisp-edged SVG, then rasterises it with
 * sharp to a small, lossless-edged WebP in src/assets/works/. No external API,
 * no new dependency, reproducible byte-for-byte.
 *
 * Usage: node scripts/generate-works-art.mjs
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const sharp = require('sharp')

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(HERE, '..', 'src', 'assets', 'works')

export const WORKS_ART_WIDTH = 128
export const WORKS_ART_HEIGHT = 96
export const PIXEL_SCALE = 4
export const WORKS_ART_SLUGS = [
  'monolith',
  'terraced',
  'brutal-tower',
  'timber-pavilion',
  'cantilever',
  'courtyard',
]

// Shared studio palette: concrete greys, marker orange accent, sky, foliage, timber, glass.
const P = {
  skyDawn: '#C7B8A8',
  skyDay: '#A8B6C4',
  skyDusk: '#C99E84',
  skyPale: '#D9CFBE',
  sun: '#FF6B35',
  sunGlow: '#F2A06B',
  ground: '#4A4A4A',
  groundDark: '#333333',
  concreteLight: '#CFCBC2',
  concrete: '#A5A29B',
  concreteMid: '#7F7D78',
  concreteDark: '#5C5B57',
  concreteDeep: '#3A3A3A',
  shadow: '#2A2A2A',
  glass: '#4E667A',
  glassLight: '#7E9AB0',
  warmLight: '#F0C789',
  foliage: '#4E7450',
  foliageLight: '#6F9664',
  timber: '#9E6B42',
  timberLight: '#C08A58',
  timberDark: '#6B452A',
  water: '#5E7F91',
  rock: '#67645E',
}

const HEX = /^#[0-9A-Fa-f]{6}$/

/** Create an empty W x H grid filled with a single colour. */
const blank = (fill) =>
  Array.from({ length: WORKS_ART_HEIGHT }, () => Array(WORKS_ART_WIDTH).fill(fill))

/** Paint an axis-aligned rectangle, clipping to the canvas. */
const rect = (grid, x, y, w, h, color) => {
  for (let row = Math.max(0, y); row < Math.min(WORKS_ART_HEIGHT, y + h); row++) {
    for (let col = Math.max(0, x); col < Math.min(WORKS_ART_WIDTH, x + w); col++) {
      grid[row][col] = color
    }
  }
  return grid
}

/** Paint a single pixel if in bounds. */
const px = (grid, x, y, color) => rect(grid, x, y, 1, 1, color)

/** Fill a horizontal band with a sky gradient using discrete pixel steps. */
const sky = (grid, top, bottom, stops) => {
  const height = bottom - top
  for (let y = top; y < bottom; y++) {
    const ratio = (y - top) / Math.max(1, height - 1)
    const band = Math.min(stops.length - 1, Math.floor(ratio * stops.length))
    rect(grid, 0, y, WORKS_ART_WIDTH, 1, stops[band])
  }
  return grid
}

/** Add a dithered shadow / concrete formwork seam pattern. */
const dither = (grid, x, y, w, h, color, step = 2) => {
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) {
      if ((row + col) % step === 0) px(grid, col, row, color)
    }
  }
  return grid
}

/** Ground plane with a horizon line and sparse pixel rubble. */
const ground = (grid, horizon, color = P.ground, dark = P.groundDark) => {
  rect(grid, 0, horizon, WORKS_ART_WIDTH, WORKS_ART_HEIGHT - horizon, color)
  rect(grid, 0, horizon, WORKS_ART_WIDTH, 1, dark)
  for (let x = 3; x < WORKS_ART_WIDTH; x += 11) {
    px(grid, x, horizon + 2 + (x % 3), dark)
  }
  return grid
}

// 1. Monolith — cantilevered raw concrete block with deep recessed windows, dawn sun.
const monolith = () => {
  const g = blank(P.skyDawn)
  sky(g, 0, 74, [P.skyDay, P.skyPale, P.skyDawn])
  rect(g, 98, 14, 12, 12, P.sunGlow)
  rect(g, 101, 17, 6, 6, P.sun)
  ground(g, 74)
  // Podium & recessed base
  rect(g, 18, 64, 92, 10, P.concreteDark)
  rect(g, 22, 60, 84, 4, P.concreteMid)
  // Main cantilevered mass
  rect(g, 26, 24, 78, 36, P.concrete)
  rect(g, 26, 24, 78, 3, P.concreteLight) // top sunlit lip
  rect(g, 98, 24, 6, 36, P.concreteDark) // shaded right face
  rect(g, 26, 24, 4, 36, P.concreteLight) // lit left face
  rect(g, 18, 28, 10, 24, P.concreteMid) // left cantilever soffit
  rect(g, 18, 28, 10, 2, P.concreteLight)
  // Formwork seams
  for (let y = 32; y < 60; y += 8) rect(g, 30, y, 68, 1, P.concreteMid)
  for (let x = 42; x < 94; x += 16) rect(g, x, 27, 1, 7, P.concreteMid)
  // Deep recessed windows
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 34 + col * 15
      const y = 35 + row * 12
      rect(g, x, y, 10, 7, P.shadow)
      rect(g, x + 1, y + 1, 8, 5, P.glass)
      rect(g, x + 1, y + 1, 3, 5, P.glassLight)
      rect(g, x, y + 6, 10, 1, P.concreteDeep)
    }
  }
  // Orange marker light at entrance
  rect(g, 60, 62, 4, 2, P.sun)
  dither(g, 26, 64, 20, 10, P.concreteDeep, 3)
  return g
}

// 2. Terraced — stepped green atrium with skywell and pixel planting.
const terraced = () => {
  const g = blank(P.skyDay)
  sky(g, 0, 76, [P.skyDay, P.skyPale])
  ground(g, 76)
  const steps = [
    { x: 14, y: 54, w: 100, h: 22 },
    { x: 24, y: 42, w: 80, h: 12 },
    { x: 36, y: 30, w: 56, h: 12 },
    { x: 50, y: 20, w: 28, h: 10 },
  ]
  for (const s of steps) {
    rect(g, s.x, s.y, s.w, s.h, P.concrete)
    rect(g, s.x, s.y, s.w, 2, P.concreteLight)
    rect(g, s.x + s.w - 5, s.y + 2, 5, s.h - 2, P.concreteDark)
    // planter band
    rect(g, s.x + 3, s.y - 3, s.w - 10, 3, P.foliage)
    for (let x = s.x + 5; x < s.x + s.w - 9; x += 6) {
      px(g, x, s.y - 4, P.foliageLight)
      px(g, x + 1, s.y - 5, P.foliageLight)
    }
    // recessed glazing
    for (let x = s.x + 6; x < s.x + s.w - 10; x += 12) {
      rect(g, x, s.y + 5, 8, Math.min(6, s.h - 7), P.glass)
      rect(g, x, s.y + 5, 2, Math.min(6, s.h - 7), P.glassLight)
    }
  }
  // Central skywell light shaft
  rect(g, 62, 2, 4, 18, P.skyPale)
  px(g, 63, 8, P.sun)
  px(g, 63, 12, P.sunGlow)
  return g
}

// 3. Brutal tower — projecting slabs + vertical fins, dusk side light.
const brutalTower = () => {
  const g = blank(P.skyDusk)
  sky(g, 0, 80, [P.skyDusk, P.skyPale, P.skyDawn])
  rect(g, 14, 16, 10, 10, P.sunGlow)
  rect(g, 16, 18, 6, 6, P.sun)
  ground(g, 80)
  // Core
  rect(g, 46, 8, 36, 72, P.concreteDeep)
  rect(g, 46, 8, 4, 72, P.concreteMid) // dusk-lit west edge
  // Projecting slabs every 9px
  for (let y = 10; y < 78; y += 9) {
    rect(g, 38, y, 54, 3, P.concreteLight)
    rect(g, 38, y + 3, 54, 1, P.concreteDark)
    rect(g, 38, y + 4, 44, 4, P.shadow) // under-slab shadow
  }
  // Vertical fins
  for (let x = 42; x < 88; x += 7) {
    rect(g, x, 8, 2, 72, P.concreteMid)
    rect(g, x, 8, 1, 72, P.concreteLight)
  }
  // Glazing bands peeking through
  for (let y = 14; y < 76; y += 9) {
    for (let x = 48; x < 84; x += 7) {
      px(g, x, y, P.glass)
      px(g, x + 1, y, P.glassLight)
    }
  }
  // Antenna & beacon
  rect(g, 63, 2, 2, 6, P.concreteDark)
  px(g, 63, 1, P.sun)
  return g
}

// 4. Timber pavilion — fine wooden lattice, warm light, low horizontal eaves.
const timberPavilion = () => {
  const g = blank(P.skyPale)
  sky(g, 0, 74, [P.skyDay, P.skyPale])
  ground(g, 74, P.groundDark, P.shadow)
  // Long low roof eave
  rect(g, 10, 30, 108, 5, P.timberDark)
  rect(g, 12, 28, 104, 2, P.timberLight)
  rect(g, 14, 35, 100, 2, P.concreteDeep)
  // Warm glowing interior volume
  rect(g, 18, 37, 92, 30, P.warmLight)
  rect(g, 18, 37, 92, 4, P.concreteDeep) // beam
  rect(g, 18, 60, 92, 7, P.timberDark) // plinth
  // Timber lattice vertical & horizontal slats
  for (let x = 20; x < 110; x += 6) {
    rect(g, x, 37, 2, 23, P.timber)
    rect(g, x, 37, 1, 23, P.timberLight)
  }
  for (let y = 42; y < 60; y += 6) rect(g, 18, y, 92, 1, P.timberDark)
  // Central open doorway with orange lantern
  rect(g, 58, 44, 12, 16, P.concreteDeep)
  rect(g, 61, 46, 6, 6, P.sun)
  rect(g, 62, 47, 4, 4, P.warmLight)
  // Stone platform steps
  rect(g, 12, 67, 104, 3, P.concreteMid)
  rect(g, 8, 70, 112, 4, P.concreteDark)
  return g
}

// 5. Cantilever — long horizontal span over a rocky valley, glass ribbon.
const cantilever = () => {
  const g = blank(P.skyDay)
  sky(g, 0, 82, [P.skyDay, P.skyPale, P.skyDawn])
  // Distant valley ridges
  for (let x = 0; x < WORKS_ART_WIDTH; x++) {
    const ridge = 56 - Math.round(8 * Math.sin((x + 10) / 16))
    rect(g, x, ridge, 1, 26, P.rock)
  }
  // Valley floor & water
  rect(g, 0, 82, WORKS_ART_WIDTH, 14, P.groundDark)
  rect(g, 0, 82, WORKS_ART_WIDTH, 4, P.water)
  for (let x = 6; x < 120; x += 14) rect(g, x, 84, 7, 1, P.glassLight)
  // Anchor pier on the right
  rect(g, 96, 30, 22, 52, P.concreteDark)
  rect(g, 96, 30, 3, 52, P.concreteMid)
  // Dramatic cantilevered slab reaching left
  rect(g, 12, 36, 106, 5, P.concreteLight)
  rect(g, 12, 41, 106, 4, P.concreteMid)
  rect(g, 12, 45, 106, 2, P.concreteDeep)
  // Upper volume set back over the pier
  rect(g, 62, 22, 54, 14, P.concrete)
  rect(g, 62, 22, 54, 2, P.concreteLight)
  // Continuous glass ribbon
  rect(g, 16, 47, 88, 7, P.glass)
  for (let x = 18; x < 102; x += 10) {
    rect(g, x, 47, 4, 7, P.glassLight)
    rect(g, x + 7, 47, 1, 7, P.concreteDeep)
  }
  // Underside structural ribs
  for (let x = 22; x < 94; x += 12) rect(g, x, 47, 2, 3, P.concreteDark)
  // Marker orange fascia accent
  rect(g, 12, 36, 10, 1, P.sun)
  return g
}

// 6. Courtyard — enclosed light-well museum with colonnade & diagonal light.
const courtyard = () => {
  const g = blank(P.skyPale)
  sky(g, 0, 78, [P.skyDay, P.skyPale])
  ground(g, 78)
  // Outer museum walls framing an open light court
  rect(g, 10, 26, 108, 8, P.concreteLight)
  rect(g, 10, 26, 108, 2, P.concrete)
  rect(g, 10, 34, 18, 44, P.concrete)
  rect(g, 100, 34, 18, 44, P.concreteDark)
  rect(g, 10, 34, 3, 44, P.concreteLight)
  // Inner colonnade along the back wall
  rect(g, 28, 36, 72, 26, P.concreteDeep)
  rect(g, 28, 36, 72, 3, P.concreteMid)
  for (let x = 32; x < 100; x += 10) {
    rect(g, x, 39, 3, 23, P.concrete)
    rect(g, x + 3, 39, 6, 20, P.shadow)
    rect(g, x + 4, 41, 4, 14, P.glass)
  }
  // Courtyard floor with diagonal daylight cut
  rect(g, 28, 62, 72, 16, P.concreteMid)
  for (let row = 0; row < 16; row++) {
    const offset = Math.min(72, 8 + row * 3)
    rect(g, 28, 62 + row, offset, 1, P.concreteLight)
  }
  // Overhead square skylight aperture
  rect(g, 52, 10, 24, 14, P.skyDay)
  rect(g, 52, 10, 24, 2, P.concreteLight)
  rect(g, 52, 22, 24, 2, P.concrete)
  rect(g, 52, 10, 2, 14, P.concreteLight)
  rect(g, 74, 10, 2, 14, P.concreteDark)
  rect(g, 62, 15, 4, 4, P.sun)
  // Orange marker line along the courtyard threshold
  rect(g, 29, 60, 70, 1, P.sun)
  return g
}

const BUILDERS = {
  monolith,
  terraced,
  'brutal-tower': brutalTower,
  'timber-pavilion': timberPavilion,
  cantilever,
  courtyard,
}

/**
 * Render a building style to a crisp-edged SVG string using integer coordinates.
 */
export function renderWorksArtSVG(slug) {
  const build = BUILDERS[slug]
  if (!build) throw new Error(`Unknown works art style: ${slug}`)
  const grid = build()
  if (grid.length !== WORKS_ART_HEIGHT || grid[0].length !== WORKS_ART_WIDTH) {
    throw new Error(`Invalid grid dimensions for ${slug}`)
  }
  const s = PIXEL_SCALE
  const runs = []
  for (let y = 0; y < WORKS_ART_HEIGHT; y++) {
    let x = 0
    while (x < WORKS_ART_WIDTH) {
      const color = grid[y][x]
      if (!HEX.test(color)) throw new Error(`Invalid colour ${color} in ${slug}`)
      let end = x + 1
      while (end < WORKS_ART_WIDTH && grid[y][end] === color) end++
      runs.push(`<rect x="${x * s}" y="${y * s}" width="${(end - x) * s}" height="${s}" fill="${color}"/>`)
      x = end
    }
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WORKS_ART_WIDTH * s} ${WORKS_ART_HEIGHT * s}" shape-rendering="crispEdges">`,
    ...runs,
    '</svg>',
  ].join('')
}

export async function generateWorksArt() {
  mkdirSync(OUT_DIR, { recursive: true })
  const written = []
  for (const slug of WORKS_ART_SLUGS) {
    const file = join(OUT_DIR, `${slug}.webp`)
    const svg = Buffer.from(renderWorksArtSVG(slug))
    const info = await sharp(svg, { density: 72 }).webp({ quality: 90, effort: 6, lossless: true }).toFile(file)
    written.push({ slug, file, width: info.width, height: info.height, bytes: info.size })
  }
  return written
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  generateWorksArt()
    .then((items) => {
      for (const item of items) {
        console.log(`${item.slug}: ${item.width}x${item.height}, ${item.bytes} bytes`)
      }
    })
    .catch((err) => {
      console.error(err)
      process.exitCode = 1
    })
}
