#!/usr/bin/env node
/**
 * MCP call pattern gate.
 *
 * The SAOME-REBUILD project hit "MCP descriptor not found" twice because the
 * agent wrapped pre-listed MCP tools in CallMcpTool. CallMcpTool uses runtime
 * dispatch and does not know about the descriptors already baked into
 * <mcp_meta_tools>, so the lookup fails.
 *
 * This gate finds the same mistake statically, before it reaches production.
 *
 * Usage:
 *   node scripts/check-mcp-calls.mjs [--verbose]
 *
 * Exit codes:
 *   0  no violations
 *   1  violations found
 *   2  nothing to scan yet
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP_DIRS = ['apps', 'packages', 'scripts'];

const verbose = process.argv.includes('--verbose');

/** Servers whose tools are pre-listed and must be called directly. */
const PRELISTED = [
  'user-cloudflare-api',
  'user-cloudflare-bindings',
  'user-cloudflare-builds',
  'user-cloudflare-observability',
  'user-saome',
];

const SERVER_ALTERNATION = PRELISTED.join('|');

/** CallMcpTool wrapping a pre-listed server. */
const WRAPPED_RE = new RegExp(
  `CallMcpTool\\([^)]*server:\\s*['"\`](${SERVER_ALTERNATION})['"\`]`,
  'g'
);

/** CallMcpTool used at all, which is allowed only for runtime-discovered tools. */
const ANY_CALL_RE = /CallMcpTool\s*\(/g;

function collectFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist' || entry === '.next') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collectFiles(full, out);
    else if (/\.(tsx?|jsx?|mjs|cjs)$/.test(entry)) out.push(full);
  }
  return out;
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(m.length - p1.length));
}

const sourceFiles = APP_DIRS.flatMap((d) => collectFiles(join(ROOT, d)));

console.log(`mcp call gate: ${sourceFiles.length} source file(s)`);
console.log('');

if (sourceFiles.length === 0) {
  console.log('note: no sources found, nothing to scan');
  console.log('');
  console.log('mcp call gate SKIPPED (no sources yet)');
  process.exit(2);
}

const findings = [];

for (const file of sourceFiles) {
  const rel = relative(ROOT, file);
  const source = stripComments(readFileSync(file, 'utf8'));
  const lines = source.split('\n');

  lines.forEach((line, i) => {
    WRAPPED_RE.lastIndex = 0;
    let m;
    while ((m = WRAPPED_RE.exec(line)) !== null) {
      findings.push({
        file: rel,
        line: i + 1,
        message:
          `CallMcpTool wraps pre-listed server "${m[1]}" — call the tool directly ` +
          `as ${m[1]}-<tool>({...}) instead`,
      });
    }

    ANY_CALL_RE.lastIndex = 0;
    if (ANY_CALL_RE.test(line) && !WRAPPED_RE.test(line)) {
      if (verbose) console.log(`ok    ${rel}:${i + 1} CallMcpTool on a runtime-discovered server`);
    }
  });
}

if (findings.length > 0) {
  console.error(`mcp call gate FAILED with ${findings.length} violation(s):`);
  console.error('');
  for (const f of findings) {
    console.error(`  ${f.file}:${f.line}  ${f.message}`);
  }
  console.error('');
  process.exit(1);
}

console.log('mcp call gate PASSED');
