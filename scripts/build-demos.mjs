#!/usr/bin/env node
/**
 * Build every demo under apps/demos/ and copy its Vite output into
 * apps/web/public/demos/<dir>/ so the /demo/[slug] iframe can serve it.
 *
 * Each demo is a standalone Vite app (not a workspace package): install
 * with npm when node_modules is missing, build, then mirror dist/ into
 * public/demos/. The output directory is build output (AGENTS.md 4.5) and
 * is gitignored; it is produced on every build and deploy.
 *
 * Usage:
 *   node scripts/build-demos.mjs [slug ...]
 *
 * Exit codes:
 *   0  every demo built and copied
 *   1  a demo failed to install, build, or had no dist/
 */

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEMOS_DIR = join(ROOT, 'apps', 'demos');
const OUT_DIR = join(ROOT, 'apps', 'web', 'public', 'demos');

const only = process.argv.slice(2);

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return result.status === 0;
}

if (!existsSync(DEMOS_DIR)) {
  console.error(`build-demos: ${DEMOS_DIR} does not exist`);
  process.exit(1);
}

const demos = readdirSync(DEMOS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(DEMOS_DIR, entry.name, 'package.json')))
  .map((entry) => entry.name)
  .filter((name) => only.length === 0 || only.includes(name))
  .sort();

if (demos.length === 0) {
  console.error('build-demos: no demo matched');
  process.exit(1);
}

let failed = 0;

for (const name of demos) {
  const dir = join(DEMOS_DIR, name);
  console.log(`\n[build-demos] ${name}`);

  if (!existsSync(join(dir, 'node_modules'))) {
    console.log(`[build-demos] ${name}: installing dependencies`);
    if (!run('npm', ['install', '--no-audit', '--no-fund'], dir)) {
      console.error(`[build-demos] ${name}: npm install failed`);
      failed++;
      continue;
    }
  }

  if (!run('npm', ['run', 'build'], dir)) {
    console.error(`[build-demos] ${name}: npm run build failed`);
    failed++;
    continue;
  }

  const dist = join(dir, 'dist');
  if (!existsSync(dist)) {
    console.error(`[build-demos] ${name}: build produced no dist/`);
    failed++;
    continue;
  }

  const target = join(OUT_DIR, name);
  rmSync(target, { recursive: true, force: true });
  cpSync(dist, target, { recursive: true });
  console.log(`[build-demos] ${name}: copied dist/ -> apps/web/public/demos/${name}/`);
}

if (failed > 0) {
  console.error(`\nbuild-demos: ${failed} demo(s) failed`);
  process.exit(1);
}

console.log(`\nbuild-demos: built ${demos.length} demo(s) into apps/web/public/demos/`);
