#!/usr/bin/env node
/**
 * Build guard wiring gate.
 *
 * Verifies that scripts/build-guard.mjs exists and is invoked before every
 * local production build entry point, so dev servers on 5174 / 8789 can never
 * be silently corrupted by an interleaved production build.
 *
 * Usage:
 *   node scripts/check-build-guard.mjs [--verbose]
 *
 * Exit codes:
 *   0  all build entry points guarded
 *   1  a violation was found
 *   2  a source file could not be read
 */

import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const verbose = process.argv.includes('--verbose');

const GUARD = 'scripts/build-guard.mjs';
const checked = [
  ['package.json', 'build'],
  ['apps/web/package.json', 'build'],
  ['apps/web/package.json', 'prebuild:worker'],
];

const problems = [];
function fail(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}
function ok(message) {
  if (verbose) console.log(`ok    ${message}`);
}

if (!existsSync(join(ROOT, GUARD))) {
  fail(`${GUARD} missing`);
  process.exit(1);
}
const guardSource = readFileSync(join(ROOT, GUARD), 'utf8');
if (!guardSource.includes('5174') || !guardSource.includes('8789')) {
  fail(`${GUARD} must probe both dev ports 5174 and 8789`);
} else {
  ok(`${GUARD} probes 5174 / 8789`);
}

for (const [rel, scriptName] of checked) {
  const full = join(ROOT, rel);
  if (!existsSync(full)) {
    fail(`${rel} missing`);
    continue;
  }
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(full, 'utf8'));
  } catch {
    fail(`${rel} is not valid JSON`);
    continue;
  }
  const cmd = pkg.scripts?.[scriptName];
  if (typeof cmd !== 'string' || !cmd.includes('build-guard.mjs')) {
    fail(`${rel} scripts.${scriptName} does not invoke ${GUARD}`);
  } else {
    ok(`${rel} scripts.${scriptName} guarded`);
  }
}

if (problems.length > 0) {
  console.error(`${problems.length} build-guard check(s) FAILED`);
  process.exit(1);
}
console.log('OK    build-guard wired in all local production build entry points');
