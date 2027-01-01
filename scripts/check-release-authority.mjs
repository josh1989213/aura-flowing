#!/usr/bin/env node
/**
 * Release authority guard.
 *
 * Checks that:
 *   1. .cursor/rules/052-release-authority.mdc exists, is indexed in AGENTS.md,
 *      and declares the explicit-authorization gate:
 *      - git commit / git push, production seed, remote deploy: user-authorized,
 *        agent executes scoped actions only after explicit instruction
 *   2. No rule, skill, or AGENTS.md instructs the agent to commit/push
 *      WITHOUT explicit user authorization, or to run a remote deploy.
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

// 1. 052 exists, is indexed, and declares the explicit-authorization gate.
const rule052 = read(RULE_052);
const agents = read(AGENTS);
if (rule052 !== null && agents !== null) {
  if (agents.includes(RULE_052)) ok('052 indexed in AGENTS.md');
  else fail(`${AGENTS} does not index ${RULE_052}`);

  if (rule052.includes('必須先由使用者明確下達') && rule052.includes('代為執行'))
    ok('052 declares user-authorized scoped commit/push');
  else
    fail(`${RULE_052} missing user-authorized scoped commit/push statement`);

  if (rule052.includes('未經使用者明確下達') && rule052.includes('正式站 seed'))
    ok('052 gates production seed behind explicit authorization');
  else
    fail(`${RULE_052} missing explicit-authorization gate for production seed`);

  if (rule052.includes('未經授權，不碰任何對外寫入') && rule052.includes('僅在使用者明確點名時'))
    ok('052 gates remote deploy behind explicit authorization');
  else
    fail(`${RULE_052} missing explicit-authorization gate for remote deploy`);
}

// 2. Scan rules, skills, AGENTS.md for agent-directed release commands without authorization.
const FORBIDDEN = [
  { pattern: /Step\s*4[：:]\s*commit\b/i, label: 'Step 4: commit instructs the agent to commit' },
  { pattern: /(?:npx\s+wrangler\s+deploy|wrangler\s+deploy|opennextjs-cloudflare\s+deploy|pnpm\s+--filter\s+web\s+deploy)\b/,
    label: 'remote deploy command presented as an agent action' },
  { pattern: /\bgit\s+(?:commit|push)\b/,
    label: 'git commit/push presented as an unauthorized agent action' },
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

// Lines where the user performs / authorizes the release, or the agent is prohibited,
// are normative statements rather than agent-directed commands.
const AUTHORIZATION_OR_PROHIBITION =
  /由使用者|使用者.{0,12}(?:下達|授權|明確|確認|push|commit)|不得|禁止|不自行|不執行|不由|不改程式|任何 `git push`|Workers Builds|agent 不/;

for (const rel of collectDocs()) {
  const text = read(rel);
  if (text === null) continue;
  if (rel === RULE_052) continue; // 052 is the authority source itself
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (/^[-*]\s*[❌✅]|^\s*-\s+agent 自行執行/.test(trimmed)) continue;
    if (AUTHORIZATION_OR_PROHIBITION.test(trimmed)) continue;
    if (rel === '.cursor/rules/044-mcp-pattern.mdc' && trimmed.startsWith('「MCP」')) continue;
    for (const { pattern, label } of FORBIDDEN) {
      if (pattern.test(trimmed)) {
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
console.log('OK    release authority (052 indexed, user-authorized commit/push, no agent deploy directives, build-guard wired)');
