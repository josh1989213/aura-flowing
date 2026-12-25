#!/usr/bin/env node
/**
 * Production demo / Coming Soon / site-label smoke check.
 *
 * Reads the live Payload `/api/projects` collection from SEED_BASE_URL and
 * verifies that every project's demo state is actually reachable:
 *   - demoSlug present  -> `/demos/<demoSlug>/` is 200 and the JS/CSS assets
 *                          referenced by its HTML are 200; the `/demo/<slug>`
 *                          wrapper iframe points at `/demos/<demoSlug>/`
 *   - demoSlug absent   -> `/demo/<slug>` renders Coming Soon / 即將推出
 *   - demoKind === site -> `/works` renders View site / 瀏覽本站
 *
 * Usage:
 *   SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-demo.mjs
 *
 * Exit codes:
 *   0  every check passed
 *   1  one or more checks failed
 *   2  SEED_BASE_URL missing or /api/projects unreadable
 */

import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.SEED_BASE_URL || '').replace(/\/+$/, '');
const problems = [];

function fail(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}

function pass(message) {
  console.log(`OK    ${message}`);
}

process.on('beforeExit', () => {
  for (const handle of process._getActiveHandles()) {
    if (handle && typeof handle.destroy === 'function') handle.destroy();
  }
});

async function get(url, redirect = 'manual') {
  const response = await fetch(url, { redirect });
  const text = await response.text();
  return { status: response.status, text, headers: response.headers };
}

if (!BASE) {
  console.error('SEED_BASE_URL is required (e.g. https://aura-flowing.com)');
  process.exit(2);
}

let projects;
try {
  const api = await get(`${BASE}/api/projects?limit=100&depth=0`);
  if (api.status !== 200) {
    console.error(`GET /api/projects -> ${api.status}`);
    process.exit(2);
  }
  projects = JSON.parse(api.text).docs;
  if (!Array.isArray(projects) || projects.length === 0) {
    console.error('/api/projects returned no documents (is production seeded?)');
    process.exit(2);
  }
} catch (error) {
  console.error(`Cannot read /api/projects: ${error.message}`);
  process.exit(2);
}

pass(`/api/projects -> ${projects.length} documents`);

for (const project of projects) {
  const slug = project.slug;
  const demoSlug = typeof project.demoSlug === 'string' ? project.demoSlug.trim() : '';
  const localizedSlug = project.zhSlug || slug;

  if (project.demoKind === 'site') {
    for (const [prefix, label] of [
      ['', 'View site'],
      ['/zh-TW', '瀏覽本站'],
    ]) {
      const page = await get(`${BASE}${prefix}/works`);
      if (page.status !== 200 || !page.text.includes(label)) {
        fail(`${prefix}/works missing site label "${label}" (status ${page.status})`);
      } else {
        pass(`${prefix}/works has "${label}"`);
      }
    }
    continue;
  }

  if (!demoSlug) {
    for (const [prefix, label] of [
      ['', 'Coming soon'],
      ['/zh-TW', '即將推出'],
    ]) {
      const demoPath = `${prefix}/demo/${encodeURIComponent(prefix ? localizedSlug : slug)}`;
      const page = await get(`${BASE}${demoPath}`, 'follow');
      if (page.status !== 200 || !page.text.includes(label)) {
        fail(`${demoPath} missing "${label}" (status ${page.status})`);
      } else {
        pass(`${demoPath} renders "${label}"`);
      }
    }
    continue;
  }

  const staticDir = `/demos/${demoSlug}/`;
  const staticPage = await get(`${BASE}${staticDir}`);
  if (staticPage.status !== 200) {
    fail(`${staticDir} -> ${staticPage.status} (expected 200; static assets missing?)`);
  } else {
    pass(`${staticDir} -> 200`);
    const assets = [...staticPage.text.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(
      (match) => `${staticDir}${match[1].slice(2)}`,
    );
    if (assets.length === 0) fail(`${staticDir} HTML referenced no ./assets/* files`);
    for (const asset of assets) {
      const result = await get(`${BASE}${asset}`);
      if (result.status !== 200) fail(`${asset} -> ${result.status} (expected 200)`);
      else pass(`${asset} -> 200`);
    }
  }

  for (const [prefix, wrapperSlug] of [
    ['', slug],
    ['/zh-TW', localizedSlug],
  ]) {
    const wrapper = await get(
      `${BASE}${prefix}/demo/${encodeURIComponent(wrapperSlug)}`,
      'follow',
    );
    const expected = `src="${staticDir}"`;
    if (wrapper.status !== 200 || !wrapper.text.includes(expected)) {
      fail(`${prefix}/demo/${wrapperSlug} iframe does not point at ${staticDir} (status ${wrapper.status})`);
    } else {
      pass(`${prefix}/demo/${wrapperSlug} iframe -> ${staticDir}`);
    }
  }
}

// The built demo output must also exist in the local OpenNext static assets.
const assetRoot = join(ROOT, 'apps', 'web', '.open-next', 'assets', 'demos');
const readyDemos = projects
  .filter((p) => typeof p.demoSlug === 'string' && p.demoSlug.trim())
  .map((p) => p.demoSlug.trim());
if (existsSync(assetRoot)) {
  for (const demoSlug of readyDemos) {
    if (!existsSync(join(assetRoot, demoSlug, 'index.html'))) {
      fail(`.open-next/assets/demos/${demoSlug}/index.html missing from build output`);
    } else {
      pass(`.open-next/assets/demos/${demoSlug}/index.html present`);
    }
  }
} else {
  fail(`.open-next/assets/demos missing (run pnpm --filter web build:worker first)`);
}

if (problems.length > 0) {
  console.error(`\n${problems.length} check(s) failed`);
  process.exit(1);
}
console.log('\nAll production demo checks passed.');
process.exit(0);
