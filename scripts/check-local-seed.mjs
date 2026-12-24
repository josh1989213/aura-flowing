#!/usr/bin/env node
/**
 * Local seed isolation gate.
 *
 * A plain Node seed script used to hit the :5174 Next.js dev server over
 * REST. 80+ writes compiled through webpack on Windows, timing out and
 * leaving .next/server chunk manifests out of sync ("Cannot find module
 * './7496.js'"). Local seeding now runs through getPlatformProxy + Payload
 * Local API with dev servers stopped.
 *
 * Checks:
 *   1. seed.ts / sync-content.ts do not default to localhost:5174 or 8789.
 *   2. Local branch uses createLocalPayload + createLocalClient.
 *   3. SEED_BASE_URL remote branch still uses the REST createClient.
 *   4. payload.config.ts exports buildPayloadConfig(env) and binds DB/MEDIA
 *      from the injected env (not directly from getCloudflareContext()).
 *   5. local-payload.ts guards both dev ports and passes absolute
 *      configPath / persist path to getPlatformProxy, and disposes both
 *      payload and proxy.
 *
 * Usage:
 *   node scripts/check-local-seed.mjs [--verbose]
 *
 * Exit codes:
 *   0  all checks passed
 *   1  a violation was found
 *   2  a source file could not be read
 */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const verbose = process.argv.includes('--verbose');

const FILES = {
  seed: 'apps/web/scripts/seed.ts',
  sync: 'apps/web/scripts/sync-content.ts',
  localPayload: 'apps/web/scripts/local-payload.ts',
  localClient: 'apps/web/scripts/local-client.ts',
  config: 'apps/web/payload.config.ts',
};

const problems = [];
function problem(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}
function ok(message) {
  if (verbose) console.log(`ok    ${message}`);
}

const sources = {};
for (const [key, rel] of Object.entries(FILES)) {
  const full = join(ROOT, rel);
  if (!existsSync(full)) {
    console.error(`FAIL  missing source file ${rel}`);
    process.exit(2);
  }
  sources[key] = readFileSync(full, 'utf8');
}

// 1. No local dev port as the seed default.
for (const key of ['seed', 'sync']) {
  const body = sources[key];
  if (/http:\/\/(?:localhost|127\.0\.0\.1):(?:5174|8789)/.test(body)) {
    problem(`${FILES[key]} still defaults to or targets a local dev server port`);
  } else {
    ok(`${FILES[key]}: no local dev server URL`);
  }
  const base = body.match(/const BASE\s*=\s*process\.env\.SEED_BASE_URL([^\n]*)/);
  if (!base) {
    problem(`${FILES[key]} does not read SEED_BASE_URL`);
  } else if (base[1].trim() !== '') {
    problem(`${FILES[key]} supplies a fallback for SEED_BASE_URL; local branch must be implicit`);
  } else {
    ok(`${FILES[key]}: SEED_BASE_URL has no local fallback`);
  }
}

// 2. Local branch is wired to Local API, remote branch to REST.
for (const key of ['seed', 'sync']) {
  const body = sources[key];
  if (!/createLocalPayload\s*\(/.test(body) || !/createLocalClient\s*\(/.test(body)) {
    problem(`${FILES[key]} does not call createLocalPayload + createLocalClient`);
  } else {
    ok(`${FILES[key]}: local branch wired to Local API`);
  }
  if (!/isRemote/.test(body) || !/createClient\s*\(BASE/.test(body)) {
    problem(`${FILES[key]} does not keep the REST branch for SEED_BASE_URL`);
  } else {
    ok(`${FILES[key]}: remote branch wired to REST`);
  }
}

// 3. Config factory injects bindings from env.
const config = sources.config;
if (!/export function buildPayloadConfig\s*\(\s*bindings:\s*Partial<CloudflareEnv>/.test(config)) {
  problem(`${FILES.config} does not export buildPayloadConfig(env, secret?)`);
} else {
  ok(`${FILES.config}: buildPayloadConfig exported`);
}
if (!/SECRET|secret,/.test(config)) {
  problem(`${FILES.config} does not allow injecting the payload secret`);
} else {
  ok(`${FILES.config}: secret injection supported`);
}
for (const [label, pattern] of [
  ['DB binding', /binding:\s*bindings\.DB\s+as\s+D1Database/],
  ['MEDIA bucket', /bucket:\s*bindings\.MEDIA\s+as\s+R2Bucket/],
  ['importMap.autoGenerate off', /importMap:\s*\{[\s\S]*?autoGenerate:\s*false/],
  ['typescript.autoGenerate off', /typescript:\s*\{[\s\S]*?autoGenerate:\s*false/],
]) {
  if (!pattern.test(config)) {
    problem(`${FILES.config} is missing ${label}`);
  } else {
    ok(`${FILES.config}: ${label}`);
  }
}
if (/^const bindings = getBindings\(\)/m.test(config)) {
  problem(`${FILES.config} still calls getBindings() at module scope`);
} else {
  ok(`${FILES.config}: getBindings() only in default export`);
}

// 4. Listener guard, platform proxy wiring, and process-level seed lock.
const localPayload = sources.localPayload;
if (!/assertDevServersStopped/.test(localPayload) || !/5174/.test(localPayload) || !/8789/.test(localPayload)) {
  problem(`${FILES.localPayload} does not guard both dev ports`);
} else {
  ok(`${FILES.localPayload}: dev port guard present`);
}
if (!/^\s*await assertDevServersStopped\(\)/m.test(localPayload)) {
  problem(`${FILES.localPayload} does not call assertDevServersStopped before getPlatformProxy`);
} else {
  ok(`${FILES.localPayload}: guard called before bootstrap`);
}
const guardAt = localPayload.search(/^\s*await assertDevServersStopped\(\)/m);
const proxyAt = localPayload.search(/await getPlatformProxy\(/);
if (guardAt < 0 || proxyAt < 0 || guardAt >= proxyAt) {
  problem(`${FILES.localPayload} does not guard before getPlatformProxy`);
} else {
  ok(`${FILES.localPayload}: guard precedes getPlatformProxy`);
}
for (const [label, pattern] of [
  ['acquireSeedLock', /export function acquireSeedLock\s*\(/],
  ['releaseSeedLock', /export function releaseSeedLock\s*\(/],
  ['process-level lock path', /\.wrangler',\s*'state',\s*'v3',\s*'\.seed\.lock'/],
  ['acquire before getPlatformProxy', /acquireSeedLock\(\)/],
  ['release in dispose', /releaseSeedLock\(\)/],
  ['absolute configPath', /configPath:\s*resolve\(APP_DIR,\s*'wrangler\.jsonc'\)/],
  ['absolute persist path', /persist:\s*\{\s*path:\s*resolve\(APP_DIR,\s*'\.wrangler',\s*'state',\s*'v3'\)\s*\}/],
  ['remoteBindings off', /remoteBindings:\s*false/],
  ['DISABLE_PAYLOAD_HMR', /DISABLE_PAYLOAD_HMR\s*=\s*'true'/],
  ['payload.destroy', /payload\?\.destroy\s*\(\s*\)/],
  ['proxy.dispose', /proxy\.dispose\s*\(\s*\)/],
]) {
  if (!pattern.test(localPayload)) {
    problem(`${FILES.localPayload} is missing ${label}`);
  } else {
    ok(`${FILES.localPayload}: ${label}`);
  }
}
// Verify acquireSeedLock() is called before getPlatformProxy.
const acquireAt = localPayload.search(/^\s*acquireSeedLock\(\)/m);
if (acquireAt < 0 || proxyAt < 0 || acquireAt >= proxyAt) {
  problem(`${FILES.localPayload} does not acquire seed lock before getPlatformProxy`);
} else {
  ok(`${FILES.localPayload}: seed lock precedes getPlatformProxy`);
}

// 5. Local client has no HTTP calls.
const localClient = sources.localClient;
if (/\bfetch\s*\(|FormData/.test(localClient)) {
  problem(`${FILES.localClient} still contains HTTP / FormData code`);
} else {
  ok(`${FILES.localClient}: pure Local API`);
}

console.log('');
console.log('local seed gate: ' +
  (problems.length === 0 ? 'PASSED' : `FAILED (${problems.length} problem(s))`));
process.exit(problems.length === 0 ? 0 : 1);
