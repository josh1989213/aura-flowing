#!/usr/bin/env node
/**
 * Production deployment parity gate.
 *
 * Verifies that the deployed Worker build matches the local OpenNext build
 * and that static demo assets served at /demos/<slug>/ are byte-identical
 * to the local build output (not stale CDN/worker assets).
 *
 * Usage:
 *   CHECK_PROD_PARITY=1 SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-parity.mjs
 *
 * Exit codes:
 *   0  BUILD_ID and every checked asset hash match
 *   1  one or more mismatches or missing assets
 *   2  missing configuration or unreadable local build output
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.SEED_BASE_URL || '').replace(/\/+$/, '');
const ASSETS = join(ROOT, 'apps', 'web', '.open-next', 'assets');
const problems = [];

function fail(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}

function pass(message) {
  console.log(`OK    ${message}`);
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function localSha(relativePath) {
  const full = join(ASSETS, relativePath);
  if (!existsSync(full)) return null;
  return sha256(readFileSync(full));
}

async function get(url) {
  const response = await fetch(url, { redirect: 'follow', cache: 'no-store' });
  const buffer = Buffer.from(await response.arrayBuffer());
  return { status: response.status, buffer, text: buffer.toString('utf8') };
}

async function compareAsset(relativePath) {
  const local = localSha(relativePath);
  if (!local) {
    fail(`.open-next/assets/${relativePath} missing from local build`);
    return;
  }
  const remote = await get(`${BASE}/${relativePath}`);
  if (remote.status !== 200) {
    fail(`/${relativePath} -> ${remote.status} (expected 200)`);
    return;
  }
  if (sha256(remote.buffer) !== local) {
    fail(`/${relativePath} SHA256 mismatch (prod != local build)`);
  } else {
    pass(`/${relativePath} SHA256 matches local (${local.slice(0, 12)})`);
  }
}

if (process.env.CHECK_PROD_PARITY !== '1') {
  console.error('CHECK_PROD_PARITY=1 is required (opt-in production parity gate)');
  process.exit(2);
}
if (!BASE) {
  console.error('SEED_BASE_URL is required (e.g. https://aura-flowing.com)');
  process.exit(2);
}

const buildIdPath = join(ASSETS, 'BUILD_ID');
if (!existsSync(buildIdPath)) {
  console.error(`.open-next/assets/BUILD_ID missing (run pnpm --filter web build:worker first)`);
  process.exit(2);
}
const localBuildId = readFileSync(buildIdPath, 'utf8').trim();

let remoteBuildId;
try {
  const response = await get(`${BASE}/BUILD_ID`);
  if (response.status !== 200) {
    console.error(`GET /BUILD_ID -> ${response.status}`);
    process.exit(2);
  }
  remoteBuildId = response.text.trim();
} catch (error) {
  console.error(`Cannot read /BUILD_ID: ${error.message}`);
  process.exit(2);
}

if (remoteBuildId !== localBuildId) {
  fail(`BUILD_ID mismatch (prod=${remoteBuildId}, local=${localBuildId})`);
} else {
  pass(`BUILD_ID matches (${localBuildId})`);
}

// Compare the outer Next.js page chunk referenced by the demo wrapper.
try {
  const wrapper = await get(`${BASE}/demo/architecture-studio`);
  if (wrapper.status !== 200) {
    fail(`/demo/architecture-studio -> ${wrapper.status}`);
  } else {
    const chunkMatch = wrapper.text.match(
      /\/_next\/static\/chunks\/app\/[^"'\\]*demo[^"'\\]*\/page-[0-9a-f]+\.js/,
    );
    if (!chunkMatch) {
      fail('/demo/architecture-studio HTML did not reference a demo page chunk');
    } else {
      const chunkPath = chunkMatch[0].replace(/^\//, '').replace(/%5B/g, '[').replace(/%5D/g, ']');
      await compareAsset(chunkPath);
    }
  }
} catch (error) {
  fail(`Cannot check /demo/architecture-studio: ${error.message}`);
}

// Compare the static demo HTML and every ./assets/* it references.
try {
  const demoDir = 'demos/architecture-studio';
  const demoHtml = await get(`${BASE}/${demoDir}/`);
  if (demoHtml.status !== 200) {
    fail(`/${demoDir}/ -> ${demoHtml.status}`);
  } else {
    await compareAsset(`${demoDir}/index.html`);
    const assets = [...demoHtml.text.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) =>
      `${demoDir}/assets/${m[1].slice('./assets/'.length)}`,
    );
    if (assets.length === 0) fail(`/${demoDir}/ HTML referenced no ./assets/* files`);
    for (const asset of assets) await compareAsset(asset);
  }
} catch (error) {
  fail(`Cannot check /demos/architecture-studio/: ${error.message}`);
}

if (problems.length > 0) {
  console.error(`\n${problems.length} parity check(s) failed`);
  process.exit(1);
}
console.log('\nAll production parity checks passed.');
process.exit(0);
