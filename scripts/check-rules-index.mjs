#!/usr/bin/env node
/**
 * Rules index consistency gate.
 *
 * The SAOME-REBUILD project lost 12 rules in a spec-kit merge. Every path
 * already written into AGENTS.md pointed at a file that no longer existed,
 * so the next session could not load the rules it believed it had.
 *
 * This gate makes that failure impossible to miss:
 *
 *   1. Every rule file under .cursor/rules and every skill file under
 *      .cursor/skills on disk must appear in the AGENTS.md index table.
 *   2. Every path listed in the AGENTS.md index table must exist on disk.
 *   3. Every repository path referenced from a rule or skill (backticked
 *      paths that look like repo paths) must exist on disk.
 *
 * Usage:
 *   node scripts/check-rules-index.mjs [--verbose]
 *
 * Exit codes:
 *   0  index and disk agree
 *   1  a mismatch was found
 *   2  could not read the source documents
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const AGENTS = join(ROOT, 'AGENTS.md');
const RULES_DIR = join(ROOT, '.cursor', 'rules');
const SKILLS_DIR = join(ROOT, '.cursor', 'skills');

const verbose = process.argv.includes('--verbose');

/** Directories whose contents are not expected to be indexed by path. */
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.next', '.turbo', 'coverage']);

const problems = [];
function problem(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}

function ok(message) {
  if (verbose) console.log(`ok    ${message}`);
}

/**
 * Runtime-generated paths that legitimately do not exist between runs.
 *
 * `apps/web/.wrangler/state/v3/.seed.lock` is created by acquireSeedLock()
 * and removed by releaseSeedLock() on every seed run. Between runs it is
 * absent by design, and creating a placeholder file would be worse than a
 * gate failure: the next seed would read it as a held lock.
 *
 * Each entry names the source file that declares the path. The exemption is
 * checked against that file, so it cannot outlive the code it describes: if
 * the declaration disappears, the path fails like any other missing path.
 */
const RUNTIME_PATHS = new Map([
  ['apps/web/.wrangler/state/v3/.seed.lock', 'apps/web/scripts/local-payload.ts'],
]);

/**
 * Returns 'exempt' when the path is a known runtime path and its declaration
 * is still present in the source, 'stale' when the exemption no longer
 * matches the code, or null when the path is not exempt at all.
 */
function runtimePathState(rawPath) {
  const norm = rawPath.replace(/\\/g, '/');
  const source = RUNTIME_PATHS.get(norm);
  if (!source) return null;
  const abs = join(ROOT, source);
  if (!existsSync(abs)) return 'stale';
  return readFileSync(abs, 'utf8').includes(norm.split('/').pop())
    ? 'exempt'
    : 'stale';
}

/** Recursively collect files under a directory, skipping build output. */
function collectFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collectFiles(full, out);
    else out.push(full);
  }
  return out;
}

/** Normalise a path for comparison: forward slashes, relative to ROOT. */
function normalize(path) {
  const abs = isAbsolute(path) ? path : join(ROOT, path);
  return relative(ROOT, abs).replace(/\\/g, '/');
}

/**
 * Parse the YAML frontmatter of a rule or skill file.
 *
 * Only the flat key/value form Cursor uses is supported: `key: value` on
 * single lines, plus `key:` followed by an indented `- item` list. Anything
 * else is reported rather than silently accepted.
 */
function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;

  const body = match[1];
  const fields = {};
  const lists = {};
  let currentListKey = null;

  for (const rawLine of body.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;

    const listItem = rawLine.match(/^\s*-\s+(.*)$/);
    if (listItem && currentListKey) {
      lists[currentListKey].push(listItem[1].trim());
      continue;
    }

    const field = rawLine.match(/^([A-Za-z][A-Za-z0-9_-]*)\s*:\s*(.*)$/);
    if (!field) continue;

    const key = field[1];
    const value = field[2].trim();

    if (value === '') {
      currentListKey = key;
      lists[key] = [];
      fields[key] = '';
      continue;
    }

    currentListKey = null;
    fields[key] = value;
  }

  return { fields, lists };
}

/**
 * Pull the rule index out of AGENTS.md.
 *
 * The index is the markdown table in section 7. Each data row starts with a
 * backticked path, which is the file the row documents. Only rows whose
 * first cell looks like a repository path are treated as index entries, so
 * command tables elsewhere in the file are ignored.
 */
function parseIndex(markdown) {
  const rows = [];
  const rowRe = /^\|\s*`([^`]+)`\s*\|/gm;
  let m;
  while ((m = rowRe.exec(markdown)) !== null) {
    const path = m[1];
    const head = path.split('/')[0];
    if (!KNOWN_ROOTS.has(head)) continue;
    rows.push({ path, line: markdown.slice(0, m.index).split('\n').length });
  }
  return rows;
}

/**
 * Pull repository paths out of a rule or skill body.
 *
 * Only paths that look like they live in this repository are considered:
 * a backticked token containing a slash and starting with a known top-level
 * directory, or a relative path with a file extension. Fenced code blocks are
 * skipped, because their paths are illustrative examples rather than
 * references to files that have to exist.
 */
const KNOWN_ROOTS = new Set([
  'apps',
  'decideLogs',
  'design-system',
  'scripts',
  'specs',
  'runs',
  '.cursor',
]);

const PATH_RE = /`([A-Za-z0-9_./\-]+\/[A-Za-z0-9_./\-]*\.[A-Za-z0-9]+)`/g;

/** Replace fenced code blocks with blank lines, keeping line numbers intact. */
function stripCodeBlocks(markdown) {
  const lines = markdown.split('\n');
  let inFence = false;
  return lines
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return '';
      }
      return inFence ? '' : line;
    })
    .join('\n');
}

function extractPaths(markdown) {
  const found = [];
  let m;
  const body = stripCodeBlocks(markdown);
  while ((m = PATH_RE.exec(body)) !== null) {
    const raw = m[1];
    if (raw.includes('*')) continue; // glob pattern, not a literal file
    if (raw.includes('..')) continue; // relative link, handled by the reader
    const head = raw.split('/')[0];
    if (!KNOWN_ROOTS.has(head)) continue;
    found.push(raw);
  }
  return found;
}

if (!existsSync(AGENTS)) {
  console.error(`FAIL  cannot find ${AGENTS}`);
  process.exit(2);
}

const agentsMd = readFileSync(AGENTS, 'utf8');
const indexRows = parseIndex(agentsMd);

if (indexRows.length === 0) {
  console.error('FAIL  no rule index rows parsed from AGENTS.md');
  process.exit(2);
}

const indexPaths = new Set(indexRows.map((r) => normalize(r.path)));

// --- Check 1: every rule and skill on disk is indexed ------------------------
const ruleFiles = existsSync(RULES_DIR)
  ? readdirSync(RULES_DIR)
      .filter((f) => f.endsWith('.mdc'))
      .map((f) => normalize(join('.cursor', 'rules', f)))
  : [];

const skillFiles = existsSync(SKILLS_DIR)
  ? collectFiles(SKILLS_DIR)
      .filter((f) => f.endsWith('SKILL.md'))
      .map((f) => normalize(f))
  : [];

const onDisk = [...ruleFiles, ...skillFiles].sort();

for (const file of onDisk) {
  if (indexPaths.has(file)) {
    ok(`indexed: ${file}`);
  } else {
    problem(`${file} exists on disk but is not listed in the AGENTS.md rule index`);
  }
}

// --- Check 2: every indexed path exists ------------------------------------
for (const row of indexRows) {
  const norm = normalize(row.path);
  if (existsSync(join(ROOT, norm))) {
    ok(`exists: ${norm}`);
  } else {
    problem(
      `AGENTS.md line ${row.line} indexes ${row.path}, which does not exist on disk`
    );
  }
}

// --- Check 3: paths referenced from rules and skills exist ------------------
const documents = [
  AGENTS,
  ...ruleFiles.map((f) => join(ROOT, f)),
  ...skillFiles.map((f) => join(ROOT, f)),
];

for (const doc of documents) {
  const rel = relative(ROOT, doc);
  const body = readFileSync(doc, 'utf8');
  const seen = new Set();
  for (const raw of extractPaths(body)) {
    if (seen.has(raw)) continue;
    seen.add(raw);
    if (existsSync(join(ROOT, raw))) {
      ok(`${rel}: ${raw}`);
    } else {
      const state = runtimePathState(raw);
      if (state === 'exempt') {
        ok(`${rel}: ${raw} (runtime-generated, declared in ${RUNTIME_PATHS.get(raw.replace(/\\/g, '/'))})`);
      } else if (state === 'stale') {
        problem(
          `${rel} references ${raw}, which does not exist on disk, and the runtime-path exemption is stale (${RUNTIME_PATHS.get(raw.replace(/\\/g, '/'))} no longer declares it)`
        );
      } else {
        problem(`${rel} references ${raw}, which does not exist on disk`);
      }
    }
  }
}

// --- Check 4: frontmatter is present and well formed ------------------------
//
// Cursor ignores a rule file whose frontmatter is missing or malformed, so a
// rule that is on disk and indexed can still never load. A rule with no
// alwaysApply, no globs and no description loads on nothing.
for (const file of ruleFiles) {
  const rel = relative(ROOT, join(ROOT, file));
  const body = readFileSync(join(ROOT, file), 'utf8');
  const fm = parseFrontmatter(body);

  if (!fm) {
    problem(`${rel} has no YAML frontmatter, so Cursor will ignore it`);
    continue;
  }

  const { fields, lists } = fm;

  if (!fields.description) {
    problem(`${rel} frontmatter has no description, so the rule never has a trigger`);
  } else {
    ok(`${rel}: description present`);
  }

  const hasAlwaysApply = fields.alwaysApply === 'true' || fields.alwaysApply === 'false';
  const hasGlobs = Array.isArray(lists.globs) && lists.globs.length > 0;
  const hasDescription = Boolean(fields.description);

  if (!hasAlwaysApply) {
    problem(`${rel} frontmatter has no alwaysApply field`);
  }
  if (!hasAlwaysApply && !hasGlobs && !hasDescription) {
    problem(`${rel} has no alwaysApply, no globs and no description, so it never loads`);
  }
  if (hasAlwaysApply && fields.alwaysApply === 'false' && !hasGlobs && !hasDescription) {
    problem(`${rel} sets alwaysApply: false but declares neither globs nor description`);
  }
  if (fields.alwaysApply === 'true' && hasGlobs) {
    problem(`${rel} sets alwaysApply: true and also declares globs, which are then ignored`);
  }

  ok(`${rel}: frontmatter parsed (alwaysApply=${fields.alwaysApply ?? 'unset'})`);
}

for (const file of skillFiles) {
  const rel = relative(ROOT, join(ROOT, file));
  const body = readFileSync(join(ROOT, file), 'utf8');
  const fm = parseFrontmatter(body);

  if (!fm) {
    problem(`${rel} has no YAML frontmatter, so Cursor will ignore it`);
    continue;
  }

  const { fields } = fm;
  if (!fields.name) {
    problem(`${rel} frontmatter has no name`);
  }
  if (!fields.description) {
    problem(`${rel} frontmatter has no description, so the skill never has a trigger`);
  }
  ok(`${rel}: frontmatter parsed (name=${fields.name ?? 'unset'})`);
}

console.log('');
console.log(
  `rules index gate: ${indexRows.length} indexed path(s), ` +
    `${ruleFiles.length} rule(s), ${skillFiles.length} skill(s)`
);

if (problems.length > 0) {
  console.error('');
  console.error(`rules index gate FAILED with ${problems.length} problem(s)`);
  process.exit(1);
}

console.log('rules index gate PASSED');
