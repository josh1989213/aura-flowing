#!/usr/bin/env node
/**
 * Dev port consistency gate.
 *
 * The dev ports (frontend 5174, backend 8789) are declared in exactly one
 * place: the `yaml` block inside
 * decideLogs/06-local-dev-environment.md, marked with the
 * `<!-- ports:source -->` comment. Everything else is a consumer of that
 * declaration and must agree with it.
 *
 * This gate exists because of the failure mode recorded in
 * runs/feedback/20261206-declared-but-unwired-thresholds.md: a threshold was
 * declared (`NON_TEXT_MIN`) but never wired up, so the rule it was supposed
 * to enforce never fired. A port written in a document is not a port.
 * The port is real when the script actually passes `--port 8789` and
 * `-p 5174` to the processes it starts.
 *
 * Checks:
 *   1. The source block parses and carries every required key.
 *   2. The declared ports are usable and do not collide with the other
 *      project's ports or with the tool defaults.
 *   3. Every consumer document mentions both declared ports.
 *   4. No port in a command position is anything other than the two
 *      declared ports. In prose, a forbidden port is tolerated only when the
 *      surrounding lines say it is forbidden.
 *   5. scripts/dev-servers.ps1 actually wires the ports into the process
 *      arguments (declared, not merely mentioned).
 *
 * Usage:
 *   node scripts/check-dev-ports.mjs [--verbose]
 *
 * Exit codes:
 *   0  every consumer agrees with the source block
 *   1  a mismatch was found
 *   2  the source block could not be read
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_FILE = 'decideLogs/06-local-dev-environment.md';
const SOURCE_MARKER = '<!-- ports:source -->';

const verbose = process.argv.includes('--verbose');

/**
 * Ports that must never be used by this project.
 * 3000 is the Next.js dev default, 8787 the Wrangler dev default, and
 * 5173 / 8787 are the ports SAOME-REBUILD already occupies.
 */
const FORBIDDEN_PORTS = new Set([3000, 5173, 8787]);

/**
 * Words that mark a mention of a forbidden port as a deliberate statement
 * about it rather than an instruction to use it.
 */
const MARKER_WORDS = [
  '禁止', '不得', '不可', '預設', '預設值', 'default', 'SAOME',
  '舊', '殘留', '避開', '占用', '佔用', '撞埠',
];

/**
 * Words that, when they appear on the *same line* as a forbidden port,
 * turn that line into a prohibition statement rather than an instruction.
 *
 * A window-based check is too loose for command positions: the port table
 * header ("預設值（禁止使用）") sits a couple of lines above every port
 * row, so a row that actually says "next dev -p 5173" would be excused.
 * Same-line is the only granularity that separates "this port is the
 * default, do not use it" from "this is the port to use".
 */
const SAME_LINE_MARKERS = [...MARKER_WORDS, '出現', '殘留', '勿用', '會擋'];

/** Context window, in lines, used when looking for a marker word. */
const CONTEXT_BEFORE = 4;
const CONTEXT_AFTER = 2;

/**
 * Documents that must agree with the source block. Each one has to mention
 * both declared ports, so a port change cannot be applied to only some of
 * them.
 */
const CONSUMERS = [
  'AGENTS.md',
  SOURCE_FILE,
  '.cursor/rules/045-local-dev.mdc',
  '.cursor/skills/aura-dev-servers/SKILL.md',
  'scripts/dev-servers.ps1',
  'scripts/dev-servers.cmd',
];

/** Directories whose source files are scanned for stray ports. */
const CODE_ROOTS = ['apps', 'packages', 'scripts'];

/** File extensions treated as executable / configuration. */
const CODE_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.jsonc',
  '.ps1', '.cmd', '.sh', '.yml', '.yaml', '.toml',
]);

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', '.next', '.turbo', 'coverage', '.open-next',
  // wrangler dev writes bundled output here; it embeds framework defaults
  // (e.g. 3000, 9999) that are not our configuration.
  '.wrangler',
]);

/**
 * This file names the forbidden ports so it can reject them. It is excluded
 * from its own scan, otherwise it would always report itself.
 */
const SELF = 'scripts/check-dev-ports.mjs';

const problems = [];
function problem(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}

function pass(message) {
  if (verbose) console.log(`ok    ${message}`);
}

// --- source block -----------------------------------------------------------

function parseSource(markdown) {
  const markerCount = markdown.split(SOURCE_MARKER).length - 1;
  if (markerCount !== 1) {
    return { error: `expected exactly one ${SOURCE_MARKER} marker, found ${markerCount}` };
  }

  const after = markdown.slice(markdown.indexOf(SOURCE_MARKER) + SOURCE_MARKER.length);
  const fence = after.match(/```yaml\r?\n([\s\S]*?)```/);
  if (!fence) {
    return { error: `no yaml block found after ${SOURCE_MARKER}` };
  }

  const values = {};
  for (const raw of fence[1].split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(.*)$/);
    if (!match) continue;
    values[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
  }

  return { values };
}

const sourcePath = join(ROOT, SOURCE_FILE);
if (!existsSync(sourcePath)) {
  console.error(`FAIL  cannot find ${SOURCE_FILE}`);
  process.exit(2);
}

const sourceMarkdown = readFileSync(sourcePath, 'utf8');
const parsed = parseSource(sourceMarkdown);
if (parsed.error) {
  console.error(`FAIL  ${SOURCE_FILE}: ${parsed.error}`);
  process.exit(2);
}

const source = parsed.values;

const REQUIRED_KEYS = [
  'frontend_port',
  'backend_port',
  'git_remote',
  'git_branch',
  'cf_account_name',
  'cf_account_id',
];

for (const key of REQUIRED_KEYS) {
  if (!source[key]) {
    console.error(`FAIL  ${SOURCE_FILE}: source block is missing "${key}"`);
    process.exit(2);
  }
}

const frontendPort = Number(source.frontend_port);
const backendPort = Number(source.backend_port);

if (!Number.isInteger(frontendPort) || !Number.isInteger(backendPort)) {
  console.error('FAIL  ports in the source block must be integers');
  process.exit(2);
}

const declaredPorts = [frontendPort, backendPort];

// --- check 1: the declared ports are usable --------------------------------

for (const port of declaredPorts) {
  if (port < 1024 || port > 65535) {
    problem(`port ${port} is outside the usable range 1024-65535`);
  }
  if (FORBIDDEN_PORTS.has(port)) {
    problem(`port ${port} is forbidden (tool default or another project's port)`);
  }
}

if (frontendPort === backendPort) {
  problem(`frontend_port and backend_port are both ${frontendPort}`);
}

pass(`source declares frontend ${frontendPort}, backend ${backendPort}`);

// --- helpers ----------------------------------------------------------------

/** Split a document into lines with their 1-based line numbers. */
function toLines(text) {
  return text.split(/\r?\n/);
}

/** Return true when any marker word appears within the context window. */
function hasMarkerContext(lines, index) {
  const from = Math.max(0, index - CONTEXT_BEFORE);
  const to = Math.min(lines.length - 1, index + CONTEXT_AFTER);
  for (let i = from; i <= to; i++) {
    for (const word of MARKER_WORDS) {
      if (lines[i].includes(word)) return true;
    }
  }
  return false;
}

/** Indices of fenced code block lines. */
function fencedLineIndices(lines) {
  const fenced = new Set();
  let inFence = false;
  lines.forEach((line, index) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      fenced.add(index);
      return;
    }
    if (inFence) fenced.add(index);
  });
  return fenced;
}

/**
 * Return the 0-based line index of a character offset.
 */
function lineIndexOf(text, offset) {
  let line = 0;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

/**
 * Pull port numbers out of positions where a port is actually used:
 * CLI flags, URLs, and port assignments.
 */
function extractUsedPorts(text) {
  const found = [];

  const patterns = [
    { re: /--port[=\s]+(\d{2,5})/g, kind: '--port' },
    { re: /(?<![-\w])-p[=\s]+(\d{2,5})/g, kind: '-p' },
    { re: /localhost:(\d{2,5})/g, kind: 'localhost url' },
    { re: /127\.0\.0\.1:(\d{2,5})/g, kind: 'loopback url' },
    { re: /\$FrontendPort\s*=\s*(\d+)/g, kind: 'frontend assignment' },
    { re: /\$BackendPort\s*=\s*(\d+)/g, kind: 'backend assignment' },
    { re: /"port"\s*:\s*(\d{2,5})/g, kind: 'json port' },
    { re: /(?<![-\w])port\s*=\s*(\d{2,5})/g, kind: 'port assignment' },
    { re: /LocalPort\s+([\d,\s]+)/g, kind: 'LocalPort list', group: 1 },
  ];

  for (const { re, kind, group } of patterns) {
    let match;
    while ((match = re.exec(text)) !== null) {
      const raw = group ? match[group] : match[1];
      const offset = match.index;
      for (const piece of raw.split(/[,\s]+/)) {
        if (!piece) continue;
        const port = Number(piece);
        if (!Number.isInteger(port)) continue;
        found.push({ port, kind, index: offset, line: lineIndexOf(text, offset) });
      }
    }
  }

  return found;
}

/** All standalone occurrences of a number, for the prose check. */
function findNumberOccurrences(lines, number) {
  const hits = [];
  const re = new RegExp(`(?<!\\d)${number}(?!\\d)`, 'g');
  lines.forEach((line, index) => {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(line)) !== null) {
      hits.push({ index, column: match.index });
    }
  });
  return hits;
}

function isMarkdown(path) {
  const ext = extname(path);
  return ext === '.md' || ext === '.mdc';
}

// --- check 2: every consumer mentions both declared ports --------------------

for (const consumer of CONSUMERS) {
  const path = join(ROOT, consumer);
  if (!existsSync(path)) {
    problem(`consumer ${consumer} does not exist on disk`);
    continue;
  }

  const text = readFileSync(path, 'utf8');
  for (const port of declaredPorts) {
    const re = new RegExp(`(?<!\\d)${port}(?!\\d)`);
    if (!re.test(text)) {
      problem(`${consumer} never mentions port ${port}`);
    } else {
      pass(`${consumer} mentions port ${port}`);
    }
  }
}

// --- check 3: no stray ports in command position -----------------------------

function scanForStrayPorts(relPath, text, options) {
  const { allowForbiddenInProse } = options;
  const lines = toLines(text);
  const fenced = fencedLineIndices(lines);
  const reported = new Set();

  for (const { port, kind, line } of extractUsedPorts(text)) {
    if (declaredPorts.includes(port)) continue;

    // A forbidden port in a command position is only acceptable when the
    // very same line says the port is forbidden. A wider window is not
    // enough: a table header can sit above a row that really uses the
    // wrong port.
    if (FORBIDDEN_PORTS.has(port) && allowForbiddenInProse) {
      const source = lines[line] ?? '';
      if (!fenced.has(line) && SAME_LINE_MARKERS.some((word) => source.includes(word))) {
        pass(`${relPath}: line ${line + 1} names forbidden port ${port} as a prohibition`);
        continue;
      }
    }

    const message = `${relPath}: line ${line + 1} uses port ${port} (${kind}); only ${declaredPorts.join(' and ')} are allowed`;
    if (!reported.has(message)) {
      reported.add(message);
      problem(message);
    }
  }

  // Prose mentions of a forbidden port need the same marker context.
  if (!allowForbiddenInProse) return;

  for (const forbidden of FORBIDDEN_PORTS) {
    for (const hit of findNumberOccurrences(lines, forbidden)) {
      if (fenced.has(hit.index)) {
        problem(`${relPath}: line ${hit.index + 1} mentions forbidden port ${forbidden} inside a code block`);
        continue;
      }
      if (!hasMarkerContext(lines, hit.index)) {
        problem(
          `${relPath}: line ${hit.index + 1} mentions forbidden port ${forbidden} without saying it is forbidden`
        );
      } else {
        pass(`${relPath}: line ${hit.index + 1} mentions forbidden port ${forbidden} as a prohibition`);
      }
    }
  }
}

// Consumers: prose is allowed to name a forbidden port as long as it says so.
for (const consumer of CONSUMERS) {
  const path = join(ROOT, consumer);
  if (!existsSync(path)) continue;
  scanForStrayPorts(consumer, readFileSync(path, 'utf8'), { allowForbiddenInProse: true });
}

// Executable sources: no forbidden port may appear at all.
function collectCodeFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectCodeFiles(full, out);
    } else if (CODE_EXTENSIONS.has(extname(entry))) {
      out.push(full);
    }
  }
  return out;
}

for (const codeRoot of CODE_ROOTS) {
  for (const file of collectCodeFiles(join(ROOT, codeRoot))) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    if (rel === SELF) continue;
    scanForStrayPorts(rel, readFileSync(file, 'utf8'), { allowForbiddenInProse: false });
  }
}

// --- check 4: the dev server script really wires the ports ------------------

const SCRIPT_FILE = 'scripts/dev-servers.ps1';
const scriptPath = join(ROOT, SCRIPT_FILE);

if (!existsSync(scriptPath)) {
  problem(`${SCRIPT_FILE} does not exist on disk`);
} else {
  const script = readFileSync(scriptPath, 'utf8');

  const wiring = [
    {
      label: 'frontend port assignment',
      re: new RegExp(`\\$FrontendPort\\s*=\\s*${frontendPort}\\b`),
    },
    {
      label: 'backend port assignment',
      re: new RegExp(`\\$BackendPort\\s*=\\s*${backendPort}\\b`),
    },
    {
      label: 'backend --port argument',
      re: /'--port'\s*,\s*"\$BackendPort"/,
    },
    {
      label: 'frontend -p argument',
      re: /'-p'\s*,\s*"\$FrontendPort"/,
    },
  ];

  for (const { label, re } of wiring) {
    if (re.test(script)) {
      pass(`${SCRIPT_FILE}: ${label} is wired`);
    } else {
      problem(
        `${SCRIPT_FILE}: ${label} is missing; the process argument must carry the ` +
          'declared port variable, not a hardcoded number'
      );
    }
  }
}

// --- check 5: the operational facts are reachable from the rule and AGENTS --

const FACT_CHECKS = [
  {
    file: '.cursor/rules/045-local-dev.mdc',
    label: 'git remote',
    value: source.git_remote,
  },
  {
    file: '.cursor/rules/045-local-dev.mdc',
    label: 'cloudflare account id',
    value: source.cf_account_id,
  },
  {
    file: 'AGENTS.md',
    label: 'cloudflare account id',
    value: source.cf_account_id,
  },
];

for (const { file, label, value } of FACT_CHECKS) {
  const path = join(ROOT, file);
  if (!existsSync(path)) {
    problem(`${file} does not exist on disk`);
    continue;
  }
  if (!readFileSync(path, 'utf8').includes(value)) {
    problem(`${file} does not mention the ${label} (${value})`);
  } else {
    pass(`${file}: ${label} present`);
  }
}

console.log('');
console.log(
  `dev ports gate: ${declaredPorts.join(' / ')} declared in ${SOURCE_FILE}, ` +
    `${CONSUMERS.length} consumer(s) checked`
);

if (problems.length > 0) {
  console.error('');
  console.error(`dev ports gate FAILED with ${problems.length} problem(s)`);
  process.exit(1);
}

console.log('dev ports gate PASSED');
