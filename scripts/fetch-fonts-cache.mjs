#!/usr/bin/env node
/**
 * Throttled Google Fonts download bridge for Windows `next build`.
 *
 * `next/font/google` downloads every unicode-range woff2 file in parallel
 * (372 requests per Noto CJK family). Windows sockets time out under that
 * burst (ETIMEDOUT), causing `next build` to fail with
 * "Failed to fetch `Noto Sans JP` from Google Fonts" even though the network
 * is healthy at low concurrency (verified: 744/744 files OK with 4 at a time).
 *
 * `NEXT_FONT_GOOGLE_MOCKED_RESPONSES=<path>` makes next/font:
 *   - return `require(path)[cssUrl]` as the Google Fonts CSS text
 *   - treat `require(path)[fontUrl]` as the font file Buffer (string -> utf8)
 *   - emit CSS via `emitFontFile(buffer)` where the filename is derived from
 *     the content hash, and rewrite `url(...)` to `/_next/static/media/...`
 * We pre-download the exact CSS + font files at concurrency 4 and write both
 * `https://...` keys and the corresponding `local(<hash>.woff2)` keys so the
 * generated CSS parses cleanly. The emitted site fonts are identical.
 *
 * Usage:
 *   node scripts/fetch-fonts-cache.mjs
 *   # then set NEXT_FONT_GOOGLE_MOCKED_RESPONSES=<printed absolute .cjs path>
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const require = createRequire(import.meta.url);
const CACHE_FILE = join(ROOT, 'scripts', '.font-cache.cjs');
if (process.argv.includes('--use-cache')) {
  const cached = require(CACHE_FILE);
  const keys = Object.keys(cached);
  if (keys.length === 0) throw new Error('Empty font cache');
  console.log(`Using cached font map: ${keys.length} entries at ${CACHE_FILE}`);
  console.log(`NEXT_FONT_GOOGLE_MOCKED_RESPONSES=${CACHE_FILE}`);
  process.exit(0);
}

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36';
const CONCURRENCY = 4;
const MAX_ATTEMPTS = 5;

async function get(url) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
  throw new Error(`${url} failed after ${MAX_ATTEMPTS} attempts: ${lastError.message}`);
}

async function pool(items, limit, worker) {
  let index = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (index < items.length) {
        const i = index++;
        await worker(items[i], i);
      }
    }),
  );
}

const cssUrls = [
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400&display=swap',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500&display=swap',
  'https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@500;600;700&display=swap',
];

const cssTexts = {};
const fontUrls = new Set();

for (const url of cssUrls) {
  const css = await get(url);
  cssTexts[url] = css.toString('utf8');
  for (const match of cssTexts[url].matchAll(/url\((https:\/\/[^)]+)\)/g)) {
    fontUrls.add(match[1]);
  }
}

const urls = [...fontUrls];
const fontBuffers = new Map();
console.log(`Downloading ${urls.length} font files (concurrency ${CONCURRENCY})...`);
let done = 0;
await pool(urls, CONCURRENCY, async (url) => {
  fontBuffers.set(url, await get(url));
  done++;
  if (done % 100 === 0 || done === urls.length) console.log(`  ${done}/${urls.length}`);
});

// next/font's mock loader calls emitFontFile(Buffer.from(value)) and gets back
// `/_next/static/media/<hash>.woff2`, where <hash> is the first 16 hex chars of
// the sha256 of the buffer. It then rewrites the CSS's `url(...)` to that path.
// We store both the `https://` font URL and the emitted `local(<hash>.woff2)`
// placeholder so `findFontFilesInCss` can resolve the buffer for each face.
const cache = {};
for (const [url, buffer] of fontBuffers) {
  cache[url] = buffer.toString('base64');
  const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 16);
  cache[`local(${hash}.woff2)`] = buffer.toString('base64');
}
for (const [url, css] of Object.entries(cssTexts)) {
  cache[url] = css.replace(
    /url\((https:\/\/[^)]+)\)/g,
    (match, fontUrl) => {
      const buffer = fontBuffers.get(fontUrl);
      if (!buffer) return match;
      const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 16);
      return `url(local(${hash}.woff2))`;
    },
  );
}

await mkdir(dirname(CACHE_FILE), { recursive: true });
const cjsSource = `module.exports = ${JSON.stringify(cache)};\n`;
await writeFile(CACHE_FILE, cjsSource);
console.log(`Wrote ${Object.keys(cache).length} entries to ${CACHE_FILE}`);
console.log(`NEXT_FONT_GOOGLE_MOCKED_RESPONSES=${CACHE_FILE}`);
