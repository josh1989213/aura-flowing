#!/usr/bin/env node
/**
 * Release authority guard.
 *
 * Checks that:
 *   1. .cursor/rules/052-release-authority.mdc exists and is indexed in AGENTS.md.
 *   2. No rule, skill, or AGENTS.md instructs the agent to run git commit/push or
 *      wrangler deploy itself (release actions belong to the user).
 *   3. production build scripts in root and apps/web package.json are wired to
 *      scripts/build-guard.mjs.
 *
 * Usage:
 *   node scripts/check-release-authority.mjs [--verbose]
 *
 * Exit codes:
 *   0  all checks passed
 *   1  a violation was found
 *   2  a source file could not be read
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const verbose = process.argv.includes('--verbose');

const RULE_052 = '.cursor/rules/052-release-authority.mdc';
const AGENTS = 'AGENTS.md';
const ROOT_PKG = 'package.json';
const WEB_PKG = 'apps/web/package.json';

const problems = [];
function fail(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}
function ok(message) {
  if (verbose) console.log(`ok    ${message}`);
}

function read(rel) {
  const full = join(ROOT, rel);
  if (!existsSync(full)) {
    fail(`${rel} missing`);
    return null;
  }
  return readFileSync(full, 'utf8');
}

// 1. 052 exists and is indexed in AGENTS.md
const rule052 = read(RULE_052);
const agents = read(AGENTS);
if (rule052 !== null && agents !== null) {
  if (agents.includes(RULE_052)) ok('052 indexed in AGENTS.md');
  else fail(`${AGENTS} does not index ${RULE_052}`);
  if (rule052.includes('必須由使用者親自下達')) ok('052 declares user-only release authority');
  else fail(`${RULE_052} missing user-only release authority statement`);
}

// 2. Scan rules, skills, AGENTS.md for agent-directed release commands.
const FORBIDDEN = [
  { pattern: /Step\s*4[：:]\s*commit\b/i, label: 'Step 4: commit instructs the agent to commit' },
  { pattern: /(?:git\s+commit|git\s+push|npx\s+wrangler\s+deploy|wrangler\s+deploy|opennextjs-cloudflare\s+deploy)\b/,
    label: 'release command presented as an agent action' },
];

function collectDocs() {
  const docs = [AGENTS];
  const rulesDir = join(ROOT, '.cursor', 'rules');
  const skillsDir = join(ROOT, '.cursor', 'skills');
  for (const dir of [rulesDir, skillsDir]) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const skill = join(dir, entry.name, 'SKILL.md');
        if (existsSync(skill)) docs.push(relative(ROOT, skill).replace(/\\/g, '/'));
      } else if (entry.name.endsWith('.mdc')) {
        docs.push(relative(ROOT, join(dir, entry.name)).replace(/\\/g, '/'));
      }
    }
  }
  return docs;
}

for (const rel of collectDocs()) {
  const text = read(rel);
  if (text === null) continue;
  // Strip code fences and table cells that are explicitly quoting the forbidden list
  // (e.g. 052's own 禁用清單 or 禁止 tables) before checking for agent directives.
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    // Skip tables, bullet prohibitions, and prose stating that the USER performs
    // the release or that the AGENT is forbidden from performing it.
    if (/^[-*]\s*[❌✅]|^\s*-\s+agent 自行執行/.test(trimmed)) continue;
    if (/由使用者|不得|禁止|不自行|不執行|不由|不改程式|任何 `git push`|Workers Builds/.test(trimmed)) continue;
    if (rel === '.cursor/rules/044-mcp-pattern.mdc' && trimmed.startsWith('「MCP」')) continue;
    if (rel === RULE_052) continue; // 052 is the authority source itself
    for (const { pattern, label } of FORBIDDEN) {
      if (pattern.test(line)) {
        fail(`${rel}:${i + 1} ${label}: ${trimmed.slice(0, 100)}`);
      }
    }
  }
}

// 3. build-guard wiring in package.json scripts
function checkWiring(rel, scriptNames) {
  const text = read(rel);
  if (text === null) return;
  let pkg;
  try {
    pkg = JSON.parse(text);
  } catch {
    fail(`${rel} is not valid JSON`);
    return;
  }
  for (const name of scriptNames) {
    const command = pkg.scripts?.[name];
    if (typeof command !== 'string' || !command.includes('build-guard.mjs')) {
      fail(`${rel} scripts.${name} must invoke scripts/build-guard.mjs`);
    } else {
      ok(`${rel} scripts.${name} wired to build-guard.mjs`);
    }
  }
}

checkWiring(ROOT_PKG, ['build']);
checkWiring(WEB_PKG, ['build', 'prebuild:worker']);

if (!existsSync(join(ROOT, 'scripts', 'build-guard.mjs'))) {
  fail('scripts/build-guard.mjs missing');
}

if (problems.length > 0) {
  console.error(`${problems.length} release-authority check(s) FAILED`);
  process.exit(1);
}
console.log('OK    release authority (052 indexed, no agent release directives, build-guard wired)');
