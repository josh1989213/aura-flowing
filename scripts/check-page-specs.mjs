#!/usr/bin/env node
/**
 * Page spec consistency gate.
 *
 * The project has two layers of documents that have to agree:
 *
 *   decideLogs/03-site-layout.md   the route table (which pages exist)
 *   design-system/pages/<key>.md   the page specs (how each page looks)
 *   decideLogs/08-content-model.md the Payload collections and fields
 *
 * The failure mode this gate exists to prevent is documented in
 * runs/feedback/20261206-rules-index-drift.md: an index claimed a file
 * existed and nobody noticed until the next session could not load it.
 * The same break in the page specs would mean a P3 implementation with no
 * spec to follow, and an agent inventing one on the spot.
 *
 * Checks:
 *   1. Every route in the route table that names a spec file points at a
 *      spec file that exists on disk.
 *   2. Every spec file in design-system/pages/ is named by some route.
 *   3. Every spec file has a "內容來源" section with a table in it.
 *   4. Every collection and field named in a "內容來源" section exists in
 *      decideLogs/08-content-model.md.
 *   5. The collections named in the route table for a page are all covered
 *      by that page's spec.
 *   6. Every zh-TW route is the /zh-TW prefix applied to its en route.
 *   7. No route appears twice in the route table.
 *   8. Every spec file is listed in design-system/pages/README.md, which is
 *      the entry point an implementer starts from.
 *
 * Usage:
 *   node scripts/check-page-specs.mjs [--verbose]
 *
 * Exit codes:
 *   0  route table, page specs and content model agree
 *   1  a mismatch was found
 *   2  could not read the source documents
 */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const ROUTES_FILE = 'decideLogs/03-site-layout.md';
const MODEL_FILE = 'decideLogs/08-content-model.md';
const PAGES_DIR = 'design-system/pages';
const PAGES_INDEX = 'design-system/pages/README.md';
const ROUTES_MARKER = '<!-- routes:source -->';

/** The prefix applied to every non-default locale route. */
const LOCALE_PREFIX = '/zh-TW';

const verbose = process.argv.includes('--verbose');

const problems = [];
function problem(message) {
  problems.push(message);
  console.error(`FAIL  ${message}`);
}

function pass(message) {
  if (verbose) console.log(`ok    ${message}`);
}

/** A cell that carries no information: an em dash, a hyphen or nothing. */
function isEmptyCell(value) {
  const trimmed = value.trim();
  return trimmed === '' || trimmed === '—' || trimmed === '-';
}

/** Strip surrounding backticks and whitespace from a cell. */
function unquote(value) {
  return value.trim().replace(/^`+|`+$/g, '').trim();
}

/**
 * Split a markdown table row into cells.
 *
 * The documents in this project do not use escaped pipes inside cells, so a
 * plain split is enough.
 */
function splitRow(line) {
  let text = line.trim();
  if (text.startsWith('|')) text = text.slice(1);
  if (text.endsWith('|')) text = text.slice(0, -1);
  return text.split('|').map((cell) => cell.trim());
}

/** True when a row is a table separator such as `|---|---|`. */
function isSeparatorRow(cells) {
  return cells.length > 0 && cells.every((cell) => /^:?-{1,}:?$/.test(cell));
}

/**
 * Parse every markdown table in a document.
 *
 * A table is a run of consecutive lines that start with a pipe. The first
 * row is the header, the second is the separator, the rest are data rows.
 */
function parseTables(markdown) {
  const lines = markdown.split(/\r?\n/);
  const tables = [];
  let current = null;

  for (const line of lines) {
    if (!/^\s*\|/.test(line)) {
      current = null;
      continue;
    }
    if (current === null) {
      current = { header: splitRow(line), rows: [], line: 0 };
      tables.push(current);
      continue;
    }
    const cells = splitRow(line);
    if (isSeparatorRow(cells)) continue;
    current.rows.push(cells);
  }

  return tables;
}

/** Find a table whose header contains every given header cell. */
function findTable(tables, requiredHeaders) {
  return tables.find((table) =>
    requiredHeaders.every((name) => table.header.includes(name))
  );
}

/** Extract the backticked identifiers from a cell. */
function backticked(cell) {
  const found = [];
  const re = /`([^`]+)`/g;
  let match;
  while ((match = re.exec(cell)) !== null) {
    found.push(match[1].trim());
  }
  return found;
}

/**
 * Split a "Collection.field" reference into its two parts.
 *
 * A bare collection name (no dot) is also accepted, meaning the whole
 * collection is the source.
 */
function splitReference(reference) {
  const dot = reference.indexOf('.');
  if (dot === -1) {
    return { collection: reference, field: null };
  }
  return {
    collection: reference.slice(0, dot),
    field: reference.slice(dot + 1),
  };
}

// --- read the source documents ----------------------------------------------

const routesPath = join(ROOT, ROUTES_FILE);
const modelPath = join(ROOT, MODEL_FILE);
const pagesDir = join(ROOT, PAGES_DIR);
const indexPath = join(ROOT, PAGES_INDEX);

for (const [label, path] of [
  [ROUTES_FILE, routesPath],
  [MODEL_FILE, modelPath],
  [PAGES_DIR, pagesDir],
  [PAGES_INDEX, indexPath],
]) {
  if (!existsSync(path)) {
    console.error(`FAIL  cannot find ${label}`);
    process.exit(2);
  }
}

const routesMarkdown = readFileSync(routesPath, 'utf8');
const modelMarkdown = readFileSync(modelPath, 'utf8');
const indexMarkdown = readFileSync(indexPath, 'utf8');

if (!routesMarkdown.includes(ROUTES_MARKER)) {
  console.error(`FAIL  ${ROUTES_FILE} has no ${ROUTES_MARKER} marker`);
  process.exit(2);
}

// --- parse the route table --------------------------------------------------

const routesTables = parseTables(routesMarkdown);
// Both the public table and the system table are recognised by the exact
// header cells "路由" and "規格檔". Other tables in the document use
// "路徑" or "涵蓋路由" and are deliberately not matched.
const routeTables = routesTables.filter(
  (table) => table.header.includes('路由') && table.header.includes('規格檔')
);

if (routeTables.length === 0) {
  console.error(`FAIL  ${ROUTES_FILE} has no route table with 路由 and 規格檔 columns`);
  process.exit(2);
}

const routeRows = [];

for (const table of routeTables) {
  const routeIndex = table.header.indexOf('路由');
  const zhIndex = table.header.indexOf('zh-TW 路由');
  const specIndex = table.header.indexOf('規格檔');
  const sourceIndex = table.header.indexOf('內容來源');

  if (routeIndex === -1 || specIndex === -1) {
    console.error(`FAIL  ${ROUTES_FILE} route table is missing 路由 or 規格檔 columns`);
    process.exit(2);
  }

  for (const cells of table.rows) {
    // A row that does not carry every column is a malformed table, not a
    // row to skip. Skipping it silently would let a truncated route row
    // disappear from the check instead of being reported.
    const required = Math.max(routeIndex, specIndex, sourceIndex) + 1;
    if (cells.length < required) {
      problem(
        `${ROUTES_FILE}: a route table row has ${cells.length} cell(s) but ` +
          `${required} are required (路由 / zh-TW 路由 / 規格檔 / 內容來源)`
      );
      continue;
    }

    const routeCell = cells[routeIndex];
    const zhCell = zhIndex === -1 ? '' : cells[zhIndex] ?? '';
    const specCell = cells[specIndex];
    const sourceCell = sourceIndex === -1 ? '' : cells[sourceIndex] ?? '';

    const routes = backticked(routeCell);
    if (routes.length === 0) continue;

    const spec = isEmptyCell(specCell) ? null : unquote(specCell);
    const sources = isEmptyCell(sourceCell) ? [] : backticked(sourceCell);

    routeRows.push({
      route: routes[0],
      allRoutes: routes,
      zhRoute: isEmptyCell(zhCell) ? null : unquote(zhCell),
      spec,
      sources,
    });
  }
}

if (routeRows.length === 0) {
  console.error(`FAIL  ${ROUTES_FILE} route table has no data rows`);
  process.exit(2);
}

// --- parse the content model ------------------------------------------------

const modelTables = parseTables(modelMarkdown);
const collectionTable = findTable(modelTables, ['Collection', '類型']);

if (!collectionTable) {
  console.error(`FAIL  ${MODEL_FILE} has no Collection 一覽 table`);
  process.exit(2);
}

/** Lower-cased collection name -> collection name as written in the model. */
const collections = new Map();

for (const cells of collectionTable.rows) {
  const name = unquote(cells[0] ?? '');
  if (!name) continue;
  collections.set(name.toLowerCase(), name);
}

if (collections.size === 0) {
  console.error(`FAIL  ${MODEL_FILE} Collection 一覽 table has no rows`);
  process.exit(2);
}

/** Lower-cased collection name -> Set of lower-cased field names. */
const fieldsByCollection = new Map();

const modelLines = modelMarkdown.split(/\r?\n/);
let currentCollection = null;
let currentSectionLines = [];

function flushSection() {
  if (currentCollection === null) return;
  const tables = parseTables(currentSectionLines.join('\n'));
  const fieldTable = findTable(tables, ['欄位']);
  if (!fieldTable) return;
  const fields = new Set();
  for (const cells of fieldTable.rows) {
    const name = unquote(cells[0] ?? '');
    if (!name) continue;
    fields.add(name.toLowerCase());
  }
  fieldsByCollection.set(currentCollection.toLowerCase(), fields);
}

for (const line of modelLines) {
  const heading = line.match(/^###\s+`([^`]+)`/);
  if (heading) {
    flushSection();
    currentCollection = heading[1].trim();
    currentSectionLines = [];
    continue;
  }
  if (/^#{1,6}\s/.test(line)) {
    flushSection();
    currentCollection = null;
    currentSectionLines = [];
    continue;
  }
  if (currentCollection !== null) currentSectionLines.push(line);
}
flushSection();

// --- read the page specs ----------------------------------------------------

const specFiles = readdirSync(pagesDir)
  .filter((file) => file.endsWith('.md') && file !== 'README.md')
  .sort();

/**
 * The "內容來源" section of a spec file: the section heading plus the
 * table in it.
 */
function extractContentSource(markdown) {
  const lines = markdown.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => /^#{1,6}\s+內容來源\s*$/.test(line));

  if (headingIndex === -1) {
    return { found: false, table: null, references: [] };
  }

  const headingLevel = (lines[headingIndex].match(/^#+/) ?? ['#'])[0].length;
  const sectionLines = [];
  let closed = false;

  for (let i = headingIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    const heading = line.match(/^(#{1,6})\s/);
    if (heading && heading[1].length <= headingLevel) {
      closed = true;
      break;
    }
    if (!closed) sectionLines.push(line);
  }

  const tables = parseTables(sectionLines.join('\n'));
  const table = findTable(tables, ['內容來源']);
  if (!table) {
    return { found: true, table: null, references: [] };
  }

  const sourceIndex = table.header.indexOf('內容來源');
  const references = [];

  for (const cells of table.rows) {
    if (cells.length <= sourceIndex) continue;
    for (const reference of backticked(cells[sourceIndex])) {
      references.push({ reference, line: 0 });
    }
  }

  return { found: true, table, references };
}

const specs = new Map();

for (const file of specFiles) {
  const path = join(pagesDir, file);
  const markdown = readFileSync(path, 'utf8');
  specs.set(file, {
    file,
    markdown,
    contentSource: extractContentSource(markdown),
  });
}

// --- check 1: every named spec file exists ----------------------------------

for (const row of routeRows) {
  if (!row.spec) continue;

  if (!specs.has(row.spec)) {
    problem(
      `${ROUTES_FILE}: route ${row.route} names spec "${row.spec}", ` +
        'which does not exist in design-system/pages/'
    );
  } else {
    pass(`${row.route} -> ${row.spec}`);
  }
}

// --- check 2: every spec file is named by a route ---------------------------

const namedSpecs = new Set(routeRows.map((row) => row.spec).filter(Boolean));

for (const file of specFiles) {
  if (!namedSpecs.has(file)) {
    problem(
      `design-system/pages/${file} exists but no route in ${ROUTES_FILE} names it`
    );
  } else {
    pass(`${file} is named by a route`);
  }
}

// --- check 3: every spec file has a 內容來源 section ------------------------

for (const [file, spec] of specs) {
  if (!spec.contentSource.found) {
    problem(`design-system/pages/${file} has no 內容來源 section`);
  } else if (!spec.contentSource.table) {
    problem(
      `design-system/pages/${file} has a 內容來源 section but no table in it`
    );
  } else {
    pass(`${file} has a 內容來源 table`);
  }
}

// --- check 4: collections and fields exist in the content model -------------

/** Collections a spec file draws on, lower-cased. */
const specCollections = new Map();

for (const [file, spec] of specs) {
  const used = new Set();

  for (const { reference } of spec.contentSource.references) {
    const { collection, field } = splitReference(reference);

    const known = collections.get(collection.toLowerCase());
    if (!known) {
      problem(
        `design-system/pages/${file}: 內容來源 names collection "${collection}", ` +
          `which is not defined in ${MODEL_FILE}`
      );
      continue;
    }

    used.add(known.toLowerCase());

    if (field !== null) {
      const fields = fieldsByCollection.get(known.toLowerCase());
      if (!fields) {
        problem(
          `design-system/pages/${file}: ${MODEL_FILE} has no field table for ` +
            `collection "${known}"`
        );
        continue;
      }
      if (!fields.has(field.toLowerCase())) {
        problem(
          `design-system/pages/${file}: 內容來源 names field "${reference}", ` +
            `but "${known}" has no field "${field}" in ${MODEL_FILE}`
        );
      }
    }
  }

  specCollections.set(file, used);
}

// --- check 5: the route table sources are covered by the spec ---------------

const specByName = new Map();
for (const row of routeRows) {
  if (!row.spec) continue;
  if (!specByName.has(row.spec)) specByName.set(row.spec, new Set());
  const bucket = specByName.get(row.spec);
  for (const source of row.sources) bucket.add(source.toLowerCase());
}

for (const [file, required] of specByName) {
  const covered = specCollections.get(file);
  if (!covered) continue;

  for (const source of required) {
    if (!covered.has(source)) {
      problem(
        `${ROUTES_FILE}: route table lists collection "${source}" for ` +
          `design-system/pages/${file}, but that spec's 內容來源 does not ` +
          'mention it'
      );
    }
  }
}

// --- check 6: the zh-TW route is the prefixed en route ---------------------

for (const row of routeRows) {
  if (row.zhRoute === null) continue;

  for (const route of row.allRoutes) {
    const expected = route === '/' ? LOCALE_PREFIX : LOCALE_PREFIX + route;
    if (row.zhRoute !== expected) {
      problem(
        `${ROUTES_FILE}: route ${route} has zh-TW route "${row.zhRoute}", ` +
          `expected "${expected}"`
      );
    } else {
      pass(`${route} -> ${row.zhRoute}`);
    }
  }
}

// --- check 7: no duplicate routes -------------------------------------------

const seenRoutes = new Map();

for (const row of routeRows) {
  for (const route of row.allRoutes) {
    if (seenRoutes.has(route)) {
      problem(
        `${ROUTES_FILE}: route "${route}" appears more than once ` +
          `(${seenRoutes.get(route)} and ${row.spec ?? 'no spec'})`
      );
    } else {
      seenRoutes.set(route, row.spec ?? 'no spec');
    }
  }
}

// --- check 8: the pages index lists every spec -----------------------------

const indexTables = parseTables(indexMarkdown);
const indexTable = findTable(indexTables, ['檔案', '一句話']);

if (!indexTable) {
  problem(`${PAGES_INDEX} has no 規格檔清單 table with 檔案 and 一句話 columns`);
} else {
  const listed = new Set();
  for (const cells of indexTable.rows) {
    const link = cells[0] ?? '';
    const match = link.match(/\]\(\.\/([^)]+\.md)\)/);
    if (match) listed.add(match[1]);
  }

  for (const file of specFiles) {
    if (!listed.has(file)) {
      problem(`${PAGES_INDEX} does not list design-system/pages/${file}`);
    } else {
      pass(`${PAGES_INDEX} lists ${file}`);
    }
  }
}

// --- summary ----------------------------------------------------------------

console.log('');
console.log(
  `page specs gate: ${routeRows.length} route row(s), ${specFiles.length} spec file(s), ` +
    `${collections.size} collection(s) in ${MODEL_FILE}`
);

if (problems.length > 0) {
  console.error('');
  console.error(`page specs gate FAILED with ${problems.length} problem(s)`);
  process.exit(1);
}

console.log('page specs gate PASSED');
