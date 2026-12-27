#!/usr/bin/env node
/**
 * Run every project gate and summarise the result.
 *
 * A gate that has nothing to scan yet exits with code 2 and is reported as
 * skipped rather than failed. That keeps `pnpm check` usable during P0, when
 * the application code does not exist yet, without turning a real violation
 * into a pass.
 *
 * Usage:
 *   node scripts/check-all.mjs
 *
 * Exit codes:
 *   0  every gate passed or was skipped
 *   1  at least one gate failed
 *   2  a gate could not run at all
 */

import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const GATES = [
  { name: 'contrast', script: 'check-contrast.mjs', purpose: 'MASTER.md 對比表與跨檔配色組合' },
  { name: 'tokens', script: 'check-visual-tokens.mjs', purpose: 'token 合規掃描' },
  { name: 'rules', script: 'check-rules-index.mjs', purpose: '規則索引與磁碟一致性' },
  { name: 'pages', script: 'check-page-specs.mjs', purpose: '路由 ↔ 頁面規格 ↔ 內容模型對應' },
  { name: 'mcp', script: 'check-mcp-calls.mjs', purpose: 'MCP 工具呼叫方式' },
  { name: 'ports', script: 'check-dev-ports.mjs', purpose: '本機埠號一致且已接線' },
  { name: 'local-seed', script: 'check-local-seed.mjs', purpose: '本機 seed 與 dev server 隔離' },
  { name: 'demo-isolation', script: 'check-demo-isolation.mjs', purpose: 'demo 與本站設計系統隔離' },
  { name: 'demo-tsconfig', script: 'check-demo-tsconfig.mjs', purpose: 'demo production tsc 不含測試檔、無未宣告套件' },
  { name: 'build-guard', script: 'check-build-guard.mjs', purpose: 'production build 的 dev server listener 守衛接線' },
  { name: 'release-authority', script: 'check-release-authority.mjs', purpose: '送出授權紅線與規則一致性' },
];

let failed = 0;
let errored = 0;

console.log('running project gates');
console.log('');

for (const gate of GATES) {
  const result = spawnSync(process.execPath, [join(ROOT, 'scripts', gate.script)], {
    cwd: ROOT,
    encoding: 'utf8',
  });

  const code = result.status;

  if (code === 0) {
    console.log(`PASS  ${gate.name}  (${gate.purpose})`);
  } else if (code === 2) {
    console.log(`SKIP  ${gate.name}  (${gate.purpose}) — nothing to check yet`);
    if (result.stdout) process.stdout.write(result.stdout);
  } else {
    console.log(`FAIL  ${gate.name}  (${gate.purpose})`);
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (code === null) errored++;
    failed++;
  }

  console.log('');
}

if (failed > 0) {
  console.error(`${failed} gate(s) FAILED`);
  process.exit(1);
}
if (errored > 0) {
  console.error(`${errored} gate(s) could not run`);
  process.exit(2);
}

console.log('all gates passed');
