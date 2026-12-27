#!/usr/bin/env node
/**
 * Demo production tsc isolation gate.
 *
 * CI builds each demo with `npm install` + `npm run build` (`tsc && vite build`)
 * from apps/demos/<slug>/. That install sees only the demo's own package.json,
 * while locally Node can resolve packages from the root pnpm workspace. Two
 * failure modes hide locally and break CI:
 *
 *   1. tsconfig.json `include: ["src"]` pulls `*.test.*` / `*.spec.*` into the
 *      production `tsc`; those test files import @testing-library/react which
 *      the standalone demo does not declare -> TS2307 in Worker Builds.
 *   2. Production source imports a bare package that the demo does not declare;
 *      locally it resolves through root node_modules, in CI it does not.
 *
 * This gate checks both statically so violations fail before push.
 *
 * Usage:
 *   node scripts/check-demo-tsconfig.mjs [--verbose]
 *
 * Exit codes:
 *   0  all demos isolated
 *   1  a violation was found
 *   2  a source file could not be read
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEMOS_DIR = join(ROOT, 'apps', 'demos');
const verbose = process.argv.includes('--verbose');

const TEST_FILE_RE = /(?:\.test|\.spec)\.[cm]?[jt]sx?$/;
const SOURCE_EXTS = ['.ts', '.tsx', '.mts', '.cts'];
// Bare package specifiers: 'react', '@scope/pkg/sub/path', not relative or absolute.
const BARE_IMPORT_RE = /^\s*(?:import|export)\s+(?:[^\n'"]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const REQUIRE_RE = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const problems = [];
function fail(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}
function ok(message) {
  if (verbose) console.log(`ok    ${message}`);
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (SOURCE_EXTS.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

function readJson(rel) {
  const full = join(ROOT, rel);
  if (!existsSync(full)) {
    fail(`${rel} missing`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(full, 'utf8'));
  } catch {
    fail(`${rel} is not valid JSON`);
    return null;
  }
}

function packageName(specifier) {
  if (specifier.startsWith('.') || specifier.startsWith('/') || isAbsolute(specifier)) return null;
  if (specifier.startsWith('node:')) return null;
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

function excludesTests(tsconfig) {
  const exclude = tsconfig.exclude;
  if (!Array.isArray(exclude)) return false;
  return exclude.some(
    (pattern) =>
      typeof pattern === 'string' &&
      /(?:\*\*\/)?\*\.(?:test|spec)\./.test(pattern) &&
      !/^!/.test(pattern)
  );
}

function collectSpecifiers(text) {
  const found = new Set();
  for (const re of [BARE_IMPORT_RE, DYNAMIC_IMPORT_RE, REQUIRE_RE]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) found.add(m[1]);
  }
  return found;
}

if (!existsSync(DEMOS_DIR)) {
  console.log('check-demo-tsconfig: SKIP (apps/demos does not exist)');
  process.exit(0);
}

const demos = readdirSync(DEMOS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(DEMOS_DIR, entry.name, 'package.json')))
  .map((entry) => entry.name)
  .sort();

let demosChecked = 0;

for (const name of demos) {
  const relBase = `apps/demos/${name}`;
  const pkg = readJson(`${relBase}/package.json`);
  if (pkg === null) continue;
  demosChecked++;

  const build = typeof pkg.scripts?.build === 'string' ? pkg.scripts.build : '';
  const declared = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.optionalDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);

  // 1. If production build runs tsc, tsconfig must exclude test/spec files.
  if (/\btsc\b/.test(build)) {
    const tsconfig = readJson(`${relBase}/tsconfig.json`);
    if (tsconfig !== null) {
      if (excludesTests(tsconfig)) {
        ok(`${relBase}/tsconfig.json excludes test/spec files`);
      } else {
        fail(
          `${relBase}/tsconfig.json must exclude test/spec files when scripts.build runs tsc ` +
            `(add "exclude": ["src/**/*.test.ts", "src/**/*.test.tsx"])`
        );
      }
    }
  } else {
    ok(`${relBase}/package.json scripts.build does not run tsc`);
  }

  // 2. Vite config must resolve from the demo's own node_modules, never from
  //    the root workspace (pnpm layout lacks root/node_modules/react/jsx-runtime.js).
  for (const cfgName of ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs']) {
    const cfgRel = `${relBase}/${cfgName}`;
    const cfgFull = join(ROOT, cfgRel);
    if (!existsSync(cfgFull)) continue;
    let cfgText;
    try {
      cfgText = readFileSync(cfgFull, 'utf8');
    } catch {
      fail(`${cfgRel} could not be read`);
      continue;
    }
    // Limit the alias check to production config (exclude the `test: {}` block),
    // so test-only aliases pointing to the demo's own node_modules are allowed.
    const prodConfig = cfgText.replace(/\n\s*test:\s*\{[\s\S]*?\n\s*\},/, '\n  test: {},');
    const rootAlias =
      /resolve\s*\(\s*(?:demoRoot|__dirname|[^)]*)\s*,\s*['"]\.\.\/['"]\s*,\s*['"]\.\.\/['"]\s*,\s*['"]\.\.\/['"]\s*\)/;
    const crossesRoot =
      (/\balias\s*:/.test(prodConfig) || /\bdedupe\s*:/.test(prodConfig)) &&
      /workspaceRoot|root\s*node_modules|\.\.\/\.\.\/\.\.\/node_modules|resolve\(/.test(prodConfig) &&
      /node_modules/.test(prodConfig);
    if (crossesRoot || rootAlias.test(cfgText)) {
      fail(
        `${cfgRel} aliases React or other packages to root node_modules; ` +
          `CI pnpm layout has no root/node_modules/react/jsx-runtime.js (ENOENT)`
      );
    } else {
      ok(`${cfgRel} does not alias to root node_modules`);
    }
  }

  // 3. Non-test production sources must only import packages declared in the demo.
  const srcDir = join(ROOT, relBase, 'src');
  if (!statSync(srcDir, { throwIfNoEntry: false })) {
    ok(`${relBase}/src does not exist`);
    continue;
  }
  const files = walk(srcDir).filter((f) => !TEST_FILE_RE.test(f));
  for (const file of files) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    let content;
    try {
      content = readFileSync(file, 'utf8');
    } catch {
      fail(`${rel} could not be read`);
      continue;
    }
    for (const specifier of collectSpecifiers(content)) {
      const pkgName = packageName(specifier);
      if (pkgName && !declared.has(pkgName)) {
        fail(`${rel} imports "${specifier}" but "${pkgName}" is not declared in ${relBase}/package.json`);
      } else if (pkgName) {
        ok(`${rel}: ${pkgName} declared`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(`check-demo-tsconfig: FAIL (${problems.length} problem(s) across ${demosChecked} demo(s))`);
  process.exit(1);
}
console.log(`check-demo-tsconfig: OK (${demosChecked} demo(s) isolated from test files and undeclared imports)`);
