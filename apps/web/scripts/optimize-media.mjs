/**
 * Image optimisation shared by the cover generator and any manual upload.
 *
 * Why sharp and not Cloudflare Images: the project already ships sharp
 * (Next's dependency, serverExternalPackages in next.config.mjs), media is
 * served straight from R2 with no resizing at the edge, and the Worker is
 * deliberately kept small (decideLogs/02). Optimising before upload means
 * the CMS stores exactly what the browser downloads.
 *
 * Every preset is WebP and has a byte ceiling. A ceiling is not a wish: if
 * quality 80 overshoots, we step quality down until it fits, and if even the
 * floor does not fit we fail loudly instead of silently shipping a fat file.
 *
 * Usage (CLI):
 *   node scripts/optimize-media.mjs <input> [--prefix <slug>]
 *
 * Input can be anything sharp reads (PNG, JPEG, WebP, SVG). Output goes to
 * content/media/<prefix>-{cover,card,og}.webp.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const OUT_DIR = join(ROOT, 'content', 'media')

/** The three surfaces a blog cover is shown on, and their ceilings. */
export const PRESETS = {
  // Article page figure: 21:9, the widest crop.
  cover: { width: 2520, height: 1080, fit: 'cover', maxBytes: 300 * 1024 },
  // List card: 16:10 (design-system/pages/blog.md).
  card: { width: 1600, height: 1000, fit: 'cover', maxBytes: 200 * 1024 },
  // OpenGraph / Twitter card.
  og: { width: 1200, height: 630, fit: 'cover', maxBytes: 150 * 1024 },
}

const QUALITIES = [80, 70, 60, 50]

/**
 * Resize, convert to WebP and squeeze under maxBytes.
 *
 * `input` may be a path, a Buffer, or an SVG string wrapped in a Buffer.
 * Returns { buffer, width, height, bytes, quality }.
 */
export async function optimizeImage(input, options = {}) {
  const {
    width,
    height,
    fit = 'cover',
    maxBytes = 300 * 1024,
    qualities = QUALITIES,
  } = options

  let pipeline = sharp(input, { density: 300 })
  if (width || height) {
    pipeline = pipeline.resize(width, height, {
      fit,
      // For 'inside' never upscale a smaller source.
      withoutEnlargement: fit === 'inside',
    })
  }

  let last
  for (const quality of qualities) {
    const buffer = await pipeline.clone().webp({ quality, effort: 5 }).toBuffer()
    const meta = await sharp(buffer).metadata()
    last = { buffer, width: meta.width, height: meta.height, bytes: buffer.length, quality }
    if (buffer.length <= maxBytes) return last
  }

  throw new Error(
    `Could not fit the image under ${maxBytes} bytes (best: ${last.bytes} at quality ${last.quality}). ` +
      'Crop it or raise the ceiling.',
  )
}

/** Optimise one source into every preset, writing content/media/<prefix>-<name>.webp. */
export async function optimizePresets(input, prefix) {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true })
  const results = {}
  for (const [name, preset] of Object.entries(PRESETS)) {
    const out = await optimizeImage(input, preset)
    const file = join(OUT_DIR, `${prefix}-${name}.webp`)
    writeFileSync(file, out.buffer)
    results[name] = { file, ...out }
  }
  return results
}

// CLI
const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isCli) {
  const [input, ...rest] = process.argv.slice(2)
  if (!input) {
    console.error('Usage: node scripts/optimize-media.mjs <input> [--prefix <slug>]')
    process.exit(1)
  }
  const prefixFlag = rest.indexOf('--prefix')
  const prefix = prefixFlag >= 0 ? rest[prefixFlag + 1] : basename(input, extname(input))

  const results = await optimizePresets(input, prefix)
  for (const [name, r] of Object.entries(results)) {
    console.log(`${name}: ${r.width}x${r.height} ${(r.bytes / 1024).toFixed(1)} KB (q${r.quality}) -> ${r.file}`)
  }
}
