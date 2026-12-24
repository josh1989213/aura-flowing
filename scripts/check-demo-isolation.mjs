#!/usr/bin/env node
// check-demo-isolation.mjs
// 掃描 apps/demos/*/src/**/*.{ts,tsx,css} 是否引用本站 token 或元件路徑。
// 任何引用都视为本站汙染，gate 失敗。

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const DEMOS_DIR = join(ROOT, 'apps', 'demos');

// 本站 token / 元件 / 字體 / 路徑的汙染模式
const POLLUTION_PATTERNS = [
  // 本站 CSS token（在 demo 中引用本站的 CSS 變數名稱）
  { name: '本站 indigo token', regex: /var\(--indigo-\d+\)/g },
  { name: '本站 vermilion token', regex: /var\(--vermilion\b/g },
  { name: '本站 sumi token', regex: /var\(--sumi-\d+\)/g },
  { name: '本站 paper token', regex: /var\(--paper\b/g },
  { name: '本站 washi token', regex: /var\(--washi\b/g },
  // 本站元件引用（import 路徑）
  { name: '本站 Seal 元件', regex: /from\s+['"].*Seal['"]/g },
  { name: '本站 VerticalLabel 元件', regex: /from\s+['"].*VerticalLabel['"]/g },
  { name: '本站 ui/ 元件目錄', regex: /from\s+['"].*\/ui\//g },
  // 本站建置產出路徑
  { name: '本站 public/demos/ 路徑', regex: /public\/demos\//g },
  // 本站 Tailwind theme 引用
  { name: '本站 tailwind config', regex: /tailwind\.config/g },
  // 本站字體堆疊引用（CSS import 或 JS import，非 font-family 宣告）
  { name: '本站字體 import', regex: /import\s+.*from\s+['"].*(Noto Serif JP|Noto Sans JP|JetBrains Mono).*['"]/g },
];

function walkDir(dir, exts) {
  const results = [];
  if (!statSync(dir, { throwIfNoEntry: false })) return results;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

const exts = ['.ts', '.tsx', '.css', '.scss', '.less'];
const files = walkDir(DEMOS_DIR, exts).filter((f) => f.includes('/src/') || f.includes('\\src\\'));

let violations = 0;
const report = [];

for (const file of files) {
  const content = readFileSync(file, 'utf8');
  const rel = relative(ROOT, file);
  const fileViolations = [];

  for (const { name, regex } of POLLUTION_PATTERNS) {
    regex.lastIndex = 0;
    const matches = content.match(regex);
    if (matches) {
      fileViolations.push({ name, count: matches.length, samples: matches.slice(0, 3) });
    }
  }

  if (fileViolations.length > 0) {
    violations++;
    report.push({ file: rel, violations: fileViolations });
  }
}

if (report.length === 0) {
  console.log('check-demo-isolation: OK (0 violations across ' + files.length + ' files)');
  process.exit(0);
} else {
  console.log('check-demo-isolation: FAIL (' + report.length + ' file(s) with pollution)');
  for (const { file, violations: vs } of report) {
    console.log('  ' + file);
    for (const v of vs) {
      console.log('    - ' + v.name + ' (' + v.count + ' occurrence(s)): ' + v.samples.join(', '));
    }
  }
  process.exit(1);
}
