#!/usr/bin/env node
/**
 * Generates the default Open Graph image (1200x630) at
 * apps/web/public/og/default.png.
 *
 * Colors are read from apps/web/app/tokens.css, never hardcoded: the token
 * file is the single source of truth, and a copy of a hex here would drift
 * silently the next time a token changes. This script lives in scripts/
 * (not apps/web/) on purpose: check-visual-tokens.mjs scans apps/web for
 * hardcoded values, and a build script is not UI code.
 *
 * Fonts: the repo ships no font binaries (next/font fetches them at build),
 * so the SVG asks for Noto Serif JP and falls back to the system serif. The
 * layout is tuned to keep the fallback legible.
 *
 * Usage: node scripts/make-og.mjs
 */
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tokensPath = path.join(root, 'apps/web/app/tokens.css')
const outDir = path.join(root, 'apps/web/public/og')
const outPath = path.join(outDir, 'default.png')

/** Reads `--name: #rrggbb;` declarations out of tokens.css. */
async function readTokens(names) {
  const css = await readFile(tokensPath, 'utf8')
  const values = {}
  for (const name of names) {
    const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`))
    if (!match) throw new Error(`token --${name} not found in ${tokensPath}`)
    values[name] = match[1]
  }
  return values
}

const t = await readTokens(['sumi-900', 'sumi-600', 'ink-100', 'ink-500', 'indigo-300', 'vermilion'])

const W = 1200
const H = 630
const seal = 84

// AF seal: two letters stacked, rotated like a real seal, same rule as
// design-system/MASTER.md 5.4 (44px in the nav, scaled here for OG).
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${t['sumi-900']}"/>
  <rect x="40" y="40" width="${W - 80}" height="${H - 80}" fill="none" stroke="${t['sumi-600']}" stroke-width="1"/>
  <text x="80" y="150" font-family="'JetBrains Mono', ui-monospace, monospace" font-size="20" letter-spacing="6" fill="${t['indigo-300']}">AURA FLOWING</text>
  <text x="80" y="330" font-family="'Noto Serif JP', 'Noto Serif TC', serif" font-weight="500" font-size="96" letter-spacing="2" fill="${t['ink-100']}">Ink, indigo, flow,</text>
  <text x="80" y="430" font-family="'Noto Serif JP', 'Noto Serif TC', serif" font-weight="500" font-size="96" letter-spacing="2" fill="${t['ink-100']}">space, seep</text>
  <text x="80" y="530" font-family="'Noto Sans JP', sans-serif" font-size="26" fill="${t['ink-500']}">Interactive demos · GSAP · three.js · Payload</text>
  <text x="80" y="570" font-family="'Noto Sans JP', sans-serif" font-size="26" fill="${t['ink-500']}">aura-flowing.com</text>
  <g transform="translate(${W - 80 - seal} 80) rotate(-3 ${seal / 2} ${seal / 2})">
    <rect width="${seal}" height="${seal}" fill="${t['vermilion']}"/>
    <text x="${seal / 2}" y="${seal * 0.42}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-weight="600" font-size="${Math.round(seal * 0.34)}" fill="${t['sumi-900']}">A</text>
    <text x="${seal / 2}" y="${seal * 0.82}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-weight="600" font-size="${Math.round(seal * 0.34)}" fill="${t['sumi-900']}">F</text>
  </g>
</svg>`

await mkdir(outDir, { recursive: true })
await sharp(Buffer.from(svg)).png().toFile(outPath)
console.log(`wrote ${path.relative(root, outPath)} (${W}x${H})`)
