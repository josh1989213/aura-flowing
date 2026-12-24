import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const targets = [
  {
    p: 'apps/web/scripts/seed.ts',
    anchor: 'const BASE = process.env.SEED_BASE_URL',
    repl: "const BASE = process.env.SEED_BASE_URL ?? 'http://localhost:5174'",
    reason: 'defaults to or targets a local dev server port',
  },
  {
    p: 'apps/web/payload.config.ts',
    anchor: 'export function buildPayloadConfig(bindings: Partial<CloudflareEnv>) {',
    repl: 'function buildPayloadConfig(bindings: Partial<CloudflareEnv>) {',
    reason: 'does not export buildPayloadConfig(env)',
  },
  {
    p: 'apps/web/scripts/local-payload.ts',
    anchor: '  await assertDevServersStopped()',
    repl: '  // await assertDevServersStopped()',
    reason: 'does not call assertDevServersStopped before getPlatformProxy',
  },
  {
    p: 'apps/web/scripts/local-client.ts',
    anchor: 'export function createLocalClient(payload: LocalPayload) {',
    repl: 'export function createLocalClient(payload: LocalPayload) {\n  void fetch(url)',
    reason: 'still contains HTTP / FormData code',
  },
];

let failed = 0;
for (const t of targets) {
  const orig = readFileSync(t.p, 'utf8');
  if (!orig.includes(t.anchor)) {
    console.error('ANCHOR MISS ' + t.p);
    process.exit(2);
  }
  const mutated = orig.replace(t.anchor, t.repl);
  if (mutated === orig) {
    console.error('SILENT PROBE MUTATION ' + t.p);
    process.exit(2);
  }
  writeFileSync(t.p, mutated);
  let r;
  try {
    r = spawnSync(process.execPath, ['scripts/check-local-seed.mjs'], { encoding: 'utf8' });
  } finally {
    writeFileSync(t.p, orig);
  }
  const hit = r.status !== 0 && (r.stdout + r.stderr).includes(t.reason);
  console.log((hit ? 'PASS' : 'FAIL') + ' probe "' + t.reason + '" exit=' + r.status);
  if (!hit) {
    console.error(r.stdout + r.stderr);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
