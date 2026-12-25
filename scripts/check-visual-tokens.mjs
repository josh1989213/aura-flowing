#!/usr/bin/env node
/**
 * Visual token compliance gate.
 *
 * Scans the app sources for the violations the design system forbids:
 * hard-coded colors, non-zero border radius, drop shadows, backdrop blur,
 * spacing off the ladder, vermilion outside its five permitted uses, and
 * animation of layout properties.
 *
 * Rules enforced come from design-system/MASTER.md and
 * .cursor/rules/010-visual-system.mdc. The token list is read from MASTER.md
 * so the gate never drifts from the source of truth.
 *
 * Usage:
 *   node scripts/check-visual-tokens.mjs [--verbose]
 *
 * Exit codes:
 *   0  no violations
 *   1  violations found
 *   2  nothing to scan yet (no app sources)
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER = join(ROOT, 'design-system', 'MASTER.md');

/**
 * Only the site itself is scanned.
 *
 * apps/demos/* are the four industry demos. Each is its own brand universe
 * with its own palette, radius and type (design-system/DECISIONS.md UX-024),
 * so applying AURA's tokens to them would be wrong, not lenient. The
 * aura-flowing demo is the site itself and lives in apps/web, so it stays
 * covered.
 */
const APP_DIRS = ['apps/web', 'packages'];

/**
 * The token definition file is the one place raw hex values are allowed.
 *
 * MASTER.md is the source of truth and this file mirrors it as CSS
 * variables; every other file must reference the variable name. Exempting
 * exactly one named file keeps the rule strict everywhere else, which is
 * verified with a negative probe (a hex in any other file must still fail).
 */
const TOKEN_DEFINITION_FILES = new Set(['apps/web/app/tokens.css']);

const verbose = process.argv.includes('--verbose');

/** Spacing steps from MASTER.md 5.2 (8px base). */
const SPACING_STEPS = new Set([0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192]);

/**
 * The six places vermilion is allowed, keyed by a context pattern.
 *
 * MASTER.md 3.4 lists them as: AF seal, card hover sweep, blockquote rule,
 * demo loading ring, locale switch hint, action button hover sweep. The
 * pattern is matched against the block context, not a single line, because
 * in CSS the selector lives on its own line while the declaration lives on
 * another.
 */
const VERMILION_ALLOWED = [
  { pattern: /seal|印記/i, why: 'AF seal' },
  { pattern: /hover-sweep|hoverSweep|card-hover|card-flip-sweep|掃光/i, why: 'card sweep' },
  { pattern: /blockquote|quote-rule|引用直線/i, why: 'blockquote rule' },
  { pattern: /loader|loading|spinner|載入環/i, why: 'demo loading ring' },
  { pattern: /locale|lang-switch|language|語系切換/i, why: 'locale switch hint' },
  { pattern: /action-hover-sweep|CTA 掃光|行動按鈕掃光/i, why: 'action hover sweep' },
  { pattern: /card-stack|CardStack|number-seal|NumberSeal|編號朱印/i, why: 'inspiration demo number seal' },
];

/**
 * backdrop-filter is forbidden everywhere except the floating layers:
 * the navigation bar and the demo toolbar. MASTER.md 7.3 and
 * 010-visual-system.mdc both grant exactly these two exceptions.
 */
const BACKDROP_ALLOWED = [/nav|navbar|navigation|導覽列/i, /demo-bar|toolbar|工具列/i];

/** Layout properties the design system forbids animating. */
const FORBIDDEN_ANIMATED = ['top', 'left', 'right', 'bottom', 'width', 'height', 'margin', 'padding'];

/**
 * Property name patterns.
 *
 * Both CSS declarations (`border-radius: 4px`) and React inline style objects
 * (`borderRadius: '4px'`) are in use, so every pattern accepts the
 * kebab-case form, the camelCase form, and a quoted or unquoted value.
 */
const PROPERTY_NAMES = {
  radius: /border-?radius\s*:\s*['"]?([^;'"}]+)/gi,
  shadow: /(?:box|text)-?shadow\s*:\s*['"]?([^;'"}]+)/gi,
  spacing: /(?:padding|margin|gap)[-a-z]*\s*:\s*['"]?(\d+)px/gi,
  animated: /transition(?:-property)?\s*:\s*['"]([^'"]+)['"]/gi,
  zIndex: /z-?index\s*:\s*['"]?(\d+)/gi,
};

/** Parse the token table so the gate knows the legitimate hex values. */
function parseTokenTable(markdown) {
  const tokens = new Map();
  const rowRe = /^\|\s*`(--[a-z0-9-]+)`\s*\|\s*`(#[0-9A-Fa-f]{6})`\s*\|/gm;
  let m;
  while ((m = rowRe.exec(markdown)) !== null) {
    tokens.set(m[1], m[2].toUpperCase());
  }
  return tokens;
}

/** Collect source files. */
function collectFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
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
    // public/demos/ is build output copied from apps/demos/* (AGENTS.md 4.5),
    // each demo carrying its own brand palette; the source dirs are already
    // excluded above, so scanning the copy would only duplicate them.
    if (relative(ROOT, full).split('\\').join('/') === 'apps/web/public/demos') continue;
    if (statSync(full).isDirectory()) collectFiles(full, out);
    else if (/\.(tsx?|css|mjs|jsx)$/.test(entry)) out.push(full);
  }
  return out;
}

/**
 * Build the context string for every line.
 *
 * In CSS the meaningful context is the enclosing selector, so a declaration
 * inherits the selector that opened its block. In TSX the meaningful context
 * is the nearby JSX, so a line inherits the few lines above it. Either way
 * the whitelist and exception checks look at the block, not one line.
 */
function buildContexts(lines, isCss) {
  const contexts = [];

  if (isCss) {
    const stack = [];
    for (const line of lines) {
      const opens = (line.match(/\{/g) || []).length;
      const closes = (line.match(/\}/g) || []).length;

      if (stack.length === 0 && opens > 0) {
        stack.push(line.replace(/\{.*$/, '').trim());
      } else if (stack.length > 0) {
        stack[stack.length - 1] += ' ' + line.trim();
      }

      contexts.push(stack.join(' '));

      for (let i = 0; i < closes; i++) stack.pop();
    }
    return contexts;
  }

  for (let i = 0; i < lines.length; i++) {
    const window = lines.slice(Math.max(0, i - 3), i + 1);
    contexts.push(window.join(' '));
  }
  return contexts;
}

const findings = [];
function report(file, line, rule, message) {
  findings.push({ file, line, rule, message });
}

function ok(message) {
  if (verbose) console.log(`ok    ${message}`);
}

/** Strip comments so documentation mentions do not trigger false positives. */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(m.length - p1.length));
}

if (!existsSync(MASTER)) {
  console.error(`FAIL  cannot find ${MASTER}`);
  process.exit(2);
}

const markdown = readFileSync(MASTER, 'utf8');
const tokens = parseTokenTable(markdown);

if (tokens.size === 0) {
  console.error('FAIL  no color tokens parsed from design-system/MASTER.md');
  process.exit(2);
}

const knownHex = new Set(tokens.values());

const sourceFiles = APP_DIRS.flatMap((d) => collectFiles(join(ROOT, d)));

console.log(`visual token gate: ${tokens.size} tokens, ${sourceFiles.length} source file(s)`);
console.log('');

if (sourceFiles.length === 0) {
  console.log('note: no app sources found, nothing to scan');
  console.log('');
  console.log('visual token gate SKIPPED (no app sources yet)');
  process.exit(2);
}

for (const file of sourceFiles) {
  const rel = relative(ROOT, file);
  const normalized = rel.split('\\').join('/');
  if (TOKEN_DEFINITION_FILES.has(normalized)) {
    ok(`${normalized} is the token definition file, hex values allowed`);
    continue;
  }
  const raw = readFileSync(file, 'utf8');
  const source = stripComments(raw);
  const lines = source.split('\n');
  const isCss = file.endsWith('.css');
  const contexts = buildContexts(lines, isCss);

  lines.forEach((line, i) => {
    const lineNo = i + 1;
    const context = contexts[i];

    // Rule 1: hard-coded hex colors.
    // Even a hex that matches a known token is a violation: the code must
    // reference the token, not repeat its value. AGENTS.md 4.5 requires this.
    for (const m of line.matchAll(/#[0-9A-Fa-f]{6}\b/g)) {
      const hex = m[0].toUpperCase();
      if (knownHex.has(hex)) {
        report(
          rel,
          lineNo,
          'hardcoded-hex',
          `hard-coded color ${hex} — it matches a token value, but the token name must be used instead`
        );
        continue;
      }
      report(
        rel,
        lineNo,
        'hardcoded-hex',
        `hard-coded color ${hex} — use a token from design-system/MASTER.md`
      );
    }

    // Rule 2: non-zero border radius
    for (const m of line.matchAll(PROPERTY_NAMES.radius)) {
      const value = m[1].trim();
      const numeric = parseFloat(value);
      if (Number.isNaN(numeric) || numeric === 0) continue;
      report(
        rel,
        lineNo,
        'radius',
        `border-radius: ${value} — the design system mandates 0`
      );
    }

    // Rule 3: drop shadows
    for (const m of line.matchAll(PROPERTY_NAMES.shadow)) {
      const value = m[1].trim().toLowerCase();
      if (value === 'none') continue;
      report(
        rel,
        lineNo,
        'shadow',
        `box-shadow: ${value} — the design system mandates none, use outline for focus rings`
      );
    }

    // Rule 4: backdrop blur, except on the two floating layers
    for (const m of line.matchAll(/backdrop-?filter\s*:/g)) {
      const allowed = BACKDROP_ALLOWED.some((pattern) => pattern.test(context));
      if (allowed) {
        ok(`${rel}:${lineNo} backdrop-filter in an allowed floating layer`);
        continue;
      }
      report(
        rel,
        lineNo,
        'backdrop-filter',
        'backdrop-filter is forbidden outside the navigation bar and demo toolbar — depth comes from lightness steps'
      );
    }

    // Rule 5: hard-coded pixel spacing outside the 8px ladder
    for (const m of line.matchAll(PROPERTY_NAMES.spacing)) {
      const value = parseInt(m[1], 10);
      if (SPACING_STEPS.has(value)) continue;
      report(
        rel,
        lineNo,
        'spacing-scale',
        `${value}px is not on the 8px spacing ladder (4 8 12 16 24 32 48 64 96 128 192)`
      );
    }

    // Rule 6: vermilion used outside its five permitted places.
    // The reference is checked on the token name, not the hex, because a raw
    // hex is already a hardcoded-hex violation and would double-report.
    for (const m of line.matchAll(/var\(\s*(--vermilion[a-z-]*)\s*\)/g)) {
      const token = m[1];
      const allowed = VERMILION_ALLOWED.some((entry) => entry.pattern.test(context));
      if (allowed) {
        ok(`${rel}:${lineNo} ${token} in an allowed context`);
        continue;
      }
      report(
        rel,
        lineNo,
        'vermilion-scope',
        `${token} used outside the seven permitted places (AF seal, card hover sweep, blockquote rule, demo loading ring, locale switch hint, action hover sweep, inspiration demo number seal)`
      );
    }

    // Rule 7: animation must touch transform and opacity only
    for (const m of line.matchAll(PROPERTY_NAMES.animated)) {
      const value = m[1].toLowerCase();
      const offending = FORBIDDEN_ANIMATED.filter((prop) =>
        new RegExp(`(^|[\\s,])${prop}([\\s,]|$)`).test(value)
      );
      if (offending.length === 0) continue;
      report(
        rel,
        lineNo,
        'animated-property',
        `transition animates ${offending.join(', ')} — only transform and opacity may animate`
      );
    }

    // Rule 8: z-index scale must come from tokens
    for (const m of line.matchAll(PROPERTY_NAMES.zIndex)) {
      report(
        rel,
        lineNo,
        'z-index',
        `z-index: ${m[1]} — use a z-index token from the design system`
      );
    }
  });
}

if (findings.length > 0) {
  console.error(`visual token gate FAILED with ${findings.length} violation(s):`);
  console.error('');
  for (const f of findings) {
    console.error(`  ${f.file}:${f.line}  [${f.rule}]  ${f.message}`);
  }
  console.error('');
  process.exit(1);
}

console.log('visual token gate PASSED');
