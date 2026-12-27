#!/usr/bin/env node
/**
 * Production build guard.
 *
 * `next dev` (:5174) and `next build` / `opennextjs-cloudflare build` share
 * apps/web/.next. Running both concurrently interleaves writes and leaves
 * server entries pointing at deleted chunks, producing errors such as
 * "Cannot find module './vendor-chunks/lexical.js'".
 *
 * Refuses to let a production build start while either dev port is listening.
 * Mirrors isPortOccupied() in apps/web/scripts/local-payload.ts.
 *
 * Usage:
 *   node scripts/build-guard.mjs             # blocks if 5174 or 8789 is occupied
 *   node scripts/build-guard.mjs --check-only # wiring probe for gate use, always exit 0
 *
 * Exit codes:
 *   0  no dev server listener (or --check-only)
 *   1  dev server(s) listening on 5174 / 8789
 */

import { createConnection } from 'node:net';

const DEV_PORTS = [5174, 8789];
const CHECK_ONLY = process.argv.includes('--check-only');

function isPortOccupied(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

if (CHECK_ONLY) {
  console.log('OK    build-guard wired (ports 5174 / 8789)');
  process.exit(0);
}

const occupied = [];
for (const port of DEV_PORTS) {
  if (await isPortOccupied(port)) occupied.push(port);
}

if (occupied.length > 0) {
  console.error(
    `FAIL  production build refused: dev server(s) listening on port(s) ${occupied.join(', ')}. ` +
      "Stop them first (.\\scripts\\dev-servers.cmd -Stop), run the build, then restart (.\\scripts\\dev-servers.cmd -Restart). " +
      'See .cursor/rules/045-local-dev.mdc section 3-1.',
  );
  process.exit(1);
}

console.log('OK    build-guard: no dev server listener on 5174 / 8789');
