#!/usr/bin/env node
/**
 * Contrast verification gate.
 *
 * Two checks:
 *
 *   1. Documented ratios — recompute every ratio in design-system/MASTER.md
 *      with the WCAG 2.1 relative luminance formula and fail when the written
 *      value disagrees with the computed one.
 *
 *   2. Source pairings — scan the app sources for a foreground and a
 *      background token used together in the same rule, resolve them, and fail
 *      when the resulting ratio is below the AA threshold or when the pair is
 *      one the brand hierarchy forbids.
 *
 * Usage:
 *   node scripts/check-contrast.mjs [--verbose]
 *
 * Exit codes:
 *   0  all checks passed
 *   1  at least one check failed
 *   2  could not parse the source documents
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER = join(ROOT, 'design-system', 'MASTER.md');
const VISUAL_RULE = join(ROOT, '.cursor', 'rules', '010-visual-system.mdc');
const APP_DIRS = ['apps', 'packages'];

const verbose = process.argv.includes('--verbose');

const TEXT_MIN = 4.5; // WCAG 2.1 AA for body text
const NON_TEXT_MIN = 3.0; // WCAG 2.1 AA for UI components and focus rings

/** WCAG 2.1 relative luminance. */
function luminance(hex) {
  const h = hex.replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(h)) return null;
  const channels = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** WCAG 2.1 contrast ratio, rounded to two decimals. */
function contrast(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  if (l1 === null || l2 === null) return null;
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/**
 * Parse the token table into a token -> hex map.
 */
function parseTokenTable(markdown) {
  const tokens = new Map();
  const rowRe = /^\|\s*`(--[a-z0-9-]+)`\s*\|\s*`(#[0-9A-Fa-f]{6})`\s*\|/gm;
  let m;
  while ((m = rowRe.exec(markdown)) !== null) {
    tokens.set(m[1], m[2].toUpperCase());
  }
  return tokens;
}

/**
 * Collect the tokens MASTER.md designates as hairline dividers.
 *
 * A hairline is a decorative separator between blocks, not a component
 * boundary, so WCAG 1.4.11 (3:1 for non-text contrast) does not apply to it.
 * MASTER.md marks these tokens explicitly in the usage column.
 */
function parseHairlineTokens(markdown) {
  const hairlines = new Set();
  const rowRe = /^\|\s*`(--[a-z0-9-]+)`\s*\|\s*`#[0-9A-Fa-f]{6}`\s*\|\s*([^|]*?)\s*\|/gm;
  let m;
  while ((m = rowRe.exec(markdown)) !== null) {
    if (m[2].includes('髮絲')) hairlines.add(m[1]);
  }
  return hairlines;
}

/** Parse `| `--fg` on `--bg` | 18.97 | ... |` rows into contrast claims. */
function parseContrastTable(markdown) {
  const claims = [];
  const rowRe = /^\|\s*`(--[a-z0-9-]+)`\s*on\s*`(--[a-z0-9-]+)`\s*\|\s*([0-9]+(?:\.[0-9]+)?)\s*\|/gm;
  let m;
  while ((m = rowRe.exec(markdown)) !== null) {
    claims.push({
      fg: m[1],
      bg: m[2],
      claimed: parseFloat(m[3]),
      index: markdown.slice(0, m.index).split('\n').length,
    });
  }
  return claims;
}

/** Pairs the brand hierarchy forbids outright, with the reason. */
const FORBIDDEN_PAIRS = [
  ['--indigo-800', '--sumi-900', 'deep blue text on ink background'],
  ['--indigo-700', '--sumi-900', 'deep blue text on ink background'],
  ['--indigo-300', '--washi', 'light blue text on paper background'],
  ['--indigo-200', '--paper', 'light blue text on paper background'],
  ['--vermilion', '--indigo-800', 'vermilion text on blue background'],
  ['--vermilion', '--indigo-700', 'vermilion text on blue background'],
  ['--gold', '--paper', 'gold on paper background, gold is ink-background only'],
  ['--gold', '--washi', 'gold on paper background, gold is ink-background only'],
  ['--ink-300', '--indigo-300', 'grey text on light blue'],
  ['--sumi-600', '--sumi-900', 'hairline border on ink, below the 3:1 non-text minimum'],
  ['--sumi-text', '--indigo-800', 'ink text on deep blue'],
  ['--sumi-text', '--indigo-700', 'ink text on deep blue'],
];

const FORBIDDEN_LOOKUP = new Map(
  FORBIDDEN_PAIRS.map(([fg, bg, why]) => [`${fg}|${bg}`, why])
);

/**
 * Parse the "常見錯誤對照表" in 010-visual-system.mdc.
 *
 * Rows look like:
 *   | `color: #1B3A6B` 放在墨底 | 1.76 | `color: #6E93C9` |
 *
 * The claim is a foreground hex on a named background. Background names are
 * mapped to their token so the number can be recomputed, which is what makes
 * the rule file and MASTER.md verifiable against each other.
 */
const BACKGROUND_TOKENS = {
  '墨底': '--sumi-900',
  '和紙底': '--washi',
  '紙底': '--paper',
  '藍底': '--indigo-800',
  '淺藍底': '--indigo-300',
  '深藍底': '--indigo-800',
};

function parseErrorTable(markdown) {
  const claims = [];
  // Background given as a token name, e.g. 放在墨底
  const namedRe =
    /^\|\s*`color:\s*(#[0-9A-Fa-f]{6})`\s*放在\s*([^|`]+?)\s*\|\s*([0-9]+(?:\.[0-9]+)?)\s*\|/gm;
  // Background given as a hex, e.g. 放在 `#6E93C9` 底
  const hexRe =
    /^\|\s*`color:\s*(#[0-9A-Fa-f]{6})`\s*放在\s*`?(#[0-9A-Fa-f]{6})`?\s*底\s*\|\s*([0-9]+(?:\.[0-9]+)?)\s*\|/gm;

  let m;
  while ((m = namedRe.exec(markdown)) !== null) {
    const bgName = m[2].trim();
    const bgToken = BACKGROUND_TOKENS[bgName];
    if (!bgToken) continue;
    claims.push({
      fg: m[1].toUpperCase(),
      bg: bgToken,
      bgLabel: bgName,
      claimed: parseFloat(m[3]),
      index: markdown.slice(0, m.index).split('\n').length,
    });
  }

  while ((m = hexRe.exec(markdown)) !== null) {
    claims.push({
      fg: m[1].toUpperCase(),
      bgHex: m[2].toUpperCase(),
      bgLabel: m[2].toUpperCase(),
      claimed: parseFloat(m[3]),
      index: markdown.slice(0, m.index).split('\n').length,
    });
  }

  return claims;
}

function fail(message) {
  console.error(`FAIL  ${message}`);
  return 1;
}

function pass(message) {
  if (verbose) console.log(`ok    ${message}`);
  return 0;
}

/** Recursively collect source files under a directory. */
function collectFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    // Build outputs are not sources: .next/.open-next/.wrangler contain
    // compiled CSS where unrelated utilities (e.g. hover background and
    // focus outline) share a block, producing pairings no source wrote.
    if (
      entry === 'node_modules' ||
      entry === '.git' ||
      entry === 'dist' ||
      entry === '.next' ||
      entry === '.open-next' ||
      entry === '.wrangler'
    )
      continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) collectFiles(full, out);
    else if (/\.(tsx?|css|mjs|jsx)$/.test(entry)) out.push(full);
  }
  return out;
}

/**
 * Extract (foreground, background) token pairs used together.
 *
 * Handles two shapes:
 *   - CSS rule blocks:  .btn { color: var(--x); background: var(--y); }
 *   - JSX style objects: style={{ color: 'var(--x)', backgroundColor: 'var(--y)' }}
 *
 * Each pair is tagged with whether the foreground is text (4.5:1 applies) or
 * a non-text boundary such as a border or focus ring (3:1 applies).
 */
function extractPairings(source) {
  const pairs = [];
  const tokenRe = /var\(\s*(--[a-z0-9-]+)\s*\)|'(--[a-z0-9-]+)'|"(--[a-z0-9-]+)"/g;
  const firstToken = (text) => {
    const m = text.match(tokenRe);
    if (!m) return null;
    const raw = m[0];
    const v = raw.match(/var\(\s*(--[a-z0-9-]+)/);
    if (v) return v[1];
    const q = raw.match(/['"](--[a-z0-9-]+)/);
    return q ? q[1] : null;
  };

  // CSS blocks
  const cssBlockRe = /\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g;
  let blockMatch;
  while ((blockMatch = cssBlockRe.exec(source)) !== null) {
    const body = blockMatch[1];

    const bgMatch = body.match(/(?:^|[;{\s])background(?:-color)?\s*:\s*([^;]+)/);
    const bg = bgMatch ? firstToken(bgMatch[1]) : null;

    const colorMatch = body.match(/(?:^|[;{\s])color\s*:\s*([^;]+)/);
    if (colorMatch && bg) {
      const fg = firstToken(colorMatch[1]);
      if (fg) pairs.push({ fg, bg, kind: 'text', where: 'css block' });
    }

    // Non-text boundaries: border and outline colours against the same
    // block's background. These need 3:1, not 4.5:1. A block with a border
    // but no text colour is normal, so this is checked independently.
    const borderMatch = body.match(
      /(?:^|[;{\s])(?:border(?:-[a-z]+)?-color|border)\s*:\s*([^;]+)/
    );
    if (borderMatch && bg) {
      const borderToken = firstToken(borderMatch[1]);
      if (borderToken) {
        pairs.push({ fg: borderToken, bg, kind: 'non-text', where: 'css block border' });
      }
    }

    const outlineMatch = body.match(/(?:^|[;{\s])outline(?:-color)?\s*:\s*([^;]+)/);
    if (outlineMatch && bg) {
      const outlineToken = firstToken(outlineMatch[1]);
      if (outlineToken) {
        pairs.push({ fg: outlineToken, bg, kind: 'non-text', where: 'css block outline' });
      }
    }
  }

  // JSX inline styles
  const styleRe = /style=\{\{([^}]*(?:\}[^}]*)*)\}\}/g;
  let styleMatch;
  while ((styleMatch = styleRe.exec(source)) !== null) {
    const body = styleMatch[1];
    const colorMatch = body.match(/color\s*:\s*['"]([^'"]+)['"]/);
    const bgMatch = body.match(/background(?:Color)?\s*:\s*['"]([^'"]+)['"]/);
    if (!colorMatch || !bgMatch) continue;
    const fg = firstToken(`var(${colorMatch[1]})`);
    const bg = firstToken(`var(${bgMatch[1]})`);
    if (fg && bg) pairs.push({ fg, bg, kind: 'text', where: 'inline style' });

    const borderMatch = body.match(/border(?:Color)?\s*:\s*['"]([^'"]+)['"]/);
    if (borderMatch) {
      const borderToken = firstToken(`var(${borderMatch[1]})`);
      if (borderToken && bg) {
        pairs.push({ fg: borderToken, bg, kind: 'non-text', where: 'inline style border' });
      }
    }

    const outlineMatch = body.match(/outline(?:Color)?\s*:\s*['"]([^'"]+)['"]/);
    if (outlineMatch) {
      const outlineToken = firstToken(`var(${outlineMatch[1]})`);
      if (outlineToken && bg) {
        pairs.push({ fg: outlineToken, bg, kind: 'non-text', where: 'inline style outline' });
      }
    }
  }

  return pairs;
}

if (!existsSync(MASTER)) {
  console.error(`FAIL  cannot find ${MASTER}`);
  process.exit(2);
}

const markdown = readFileSync(MASTER, 'utf8');
const tokens = parseTokenTable(markdown);
const hairlines = parseHairlineTokens(markdown);
const claims = parseContrastTable(markdown);

if (tokens.size === 0) {
  console.error('FAIL  no color tokens parsed from design-system/MASTER.md');
  process.exit(2);
}
if (claims.length === 0) {
  console.error('FAIL  no contrast claims parsed from design-system/MASTER.md');
  process.exit(2);
}

console.log(`contrast gate: ${tokens.size} tokens, ${claims.length} documented combinations`);
console.log('');

let failures = 0;

// --- Check 1: every documented ratio matches the computed one -----------------
for (const claim of claims) {
  const fg = tokens.get(claim.fg);
  const bg = tokens.get(claim.bg);
  if (!fg || !bg) {
    failures += fail(
      `line ${claim.index}: ${claim.fg} on ${claim.bg} references an unknown token`
    );
    continue;
  }
  const actual = contrast(fg, bg);
  if (Math.abs(actual - claim.claimed) > 0.011) {
    failures += fail(
      `line ${claim.index}: ${claim.fg} on ${claim.bg} documented as ${claim.claimed}, computed ${actual}`
    );
    continue;
  }
  pass(`${claim.fg} on ${claim.bg} = ${actual}`);
}

// --- Check 2: the visual rule file agrees with the same numbers --------------
if (existsSync(VISUAL_RULE)) {
  const ruleMarkdown = readFileSync(VISUAL_RULE, 'utf8');
  const ruleClaims = parseErrorTable(ruleMarkdown);

  if (ruleClaims.length === 0) {
    console.log('note: no contrast claims parsed from 010-visual-system.mdc, skipping');
  } else {
    console.log(`note: checking ${ruleClaims.length} contrast claim(s) in 010-visual-system.mdc`);

    for (const claim of ruleClaims) {
      const fg = claim.fg;
      let bg;
      if (claim.bgHex) {
        bg = claim.bgHex;
      } else {
        bg = tokens.get(claim.bg);
        if (!bg) {
          failures += fail(
            `010-visual-system.mdc line ${claim.index}: background "${claim.bgLabel}" maps to unknown token ${claim.bg}`
          );
          continue;
        }
      }
      const actual = contrast(fg, bg);
      if (Math.abs(actual - claim.claimed) > 0.011) {
        failures += fail(
          `010-visual-system.mdc line ${claim.index}: ${fg} on ${claim.bgLabel} documented as ${claim.claimed}, computed ${actual}`
        );
        continue;
      }
      pass(`010-visual-system.mdc: ${fg} on ${claim.bgLabel} = ${actual}`);
    }
  }
} else {
  console.log('note: 010-visual-system.mdc not found, skipping rule cross-check');
}

// --- Check 3: source pairings ------------------------------------------------
const sourceFiles = APP_DIRS.flatMap((d) => collectFiles(join(ROOT, d)));

if (sourceFiles.length === 0) {
  console.log('note: no app sources found, skipping source pairing check');
} else {
  console.log(`note: checking ${sourceFiles.length} source file(s) for pairings`);
  let pairCount = 0;

  for (const file of sourceFiles) {
    const source = readFileSync(file, 'utf8');
    const rel = relative(ROOT, file);

    for (const pair of extractPairings(source)) {
      const fg = tokens.get(pair.fg);
      const bg = tokens.get(pair.bg);
      if (!fg || !bg) continue; // unknown tokens are not this gate's concern
      pairCount++;

      const ratio = contrast(fg, bg);
      const forbiddenWhy = FORBIDDEN_LOOKUP.get(`${pair.fg}|${pair.bg}`);

      if (forbiddenWhy) {
        failures += fail(
          `${rel}: ${pair.fg} on ${pair.bg} = ${ratio} — ${forbiddenWhy}`
        );
        continue;
      }

      if (pair.kind === 'non-text') {
        // A hairline is a decorative separator, not a component boundary, so
        // WCAG 1.4.11 does not apply to it.
        if (hairlines.has(pair.fg)) {
          pass(`${rel}: ${pair.fg} on ${pair.bg} = ${ratio} (hairline divider, 3:1 n/a)`);
          continue;
        }
        if (ratio < NON_TEXT_MIN) {
          failures += fail(
            `${rel}: ${pair.fg} on ${pair.bg} = ${ratio} is below the non-text minimum (${NON_TEXT_MIN})`
          );
          continue;
        }
        pass(`${rel}: ${pair.fg} on ${pair.bg} = ${ratio} (non-text)`);
        continue;
      }

      if (ratio < TEXT_MIN) {
        failures += fail(
          `${rel}: ${pair.fg} on ${pair.bg} = ${ratio} is below AA (${TEXT_MIN})`
        );
        continue;
      }
      pass(`${rel}: ${pair.fg} on ${pair.bg} = ${ratio}`);
    }
  }

  console.log(`note: ${pairCount} foreground/background pairing(s) evaluated`);
}

console.log('');
if (failures > 0) {
  console.error(`contrast gate FAILED with ${failures} violation(s)`);
  process.exit(1);
}
console.log('contrast gate PASSED');
