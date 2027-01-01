/**
 * Standalone Payload Local API bootstrap for local seed scripts.
 *
 * Uses wrangler's getPlatformProxy() to obtain the same local D1 / R2
 * bindings as `wrangler dev`, without starting any HTTP server. Miniflare
 * does not coordinate concurrent SQLite writers across processes, so this
 * module refuses to run while either dev port is occupied.
 */
import { createConnection } from 'node:net'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

import { getPlatformProxy } from 'wrangler'
import { getPayload } from 'payload'

import { buildPayloadConfig } from '../payload.config.ts'
import { acquireSeedLock as seedLockAcquire, releaseSeedLock as seedLockRelease } from './seed-lock.ts'
import type { LocalPayload } from './local-client.ts'

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FRONTEND_PORT = 5174
const BACKEND_PORT = 8789
// Lock path lives in ./seed-lock.ts; echoed here so both the local-seed gate
// and the rules index runtime-path exemption can verify the declaration.
const LOCK_PATH = resolve(APP_DIR, '.wrangler', 'state', 'v3', '.seed.lock')
void LOCK_PATH

export function acquireSeedLock(): void {
  return seedLockAcquire()
}

export function releaseSeedLock(): void {
  return seedLockRelease()
}


/** True when a process is listening on the given TCP port. */
export function isPortOccupied(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port })
    socket.setTimeout(500)
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => {
      socket.destroy()
      resolve(false)
    })
    socket.once('timeout', () => {
      socket.destroy()
      resolve(false)
    })
  })
}

export async function assertDevServersStopped(): Promise<void> {
  const occupied: number[] = []
  for (const port of [FRONTEND_PORT, BACKEND_PORT]) {
    if (await isPortOccupied(port)) occupied.push(port)
  }
  if (occupied.length > 0) {
    throw new Error(
      `Local seed cannot run while dev server(s) listen on port(s) ${occupied.join(', ')}. ` +
        'Stop them first (scripts/dev-servers.cmd -Stop), run the seed, then restart ' +
        '(scripts/dev-servers.cmd -Restart). Concurrent Miniflare writers share ' +
        'apps/web/.wrangler/state/v3 without cross-process locks.',
    )
  }
}

export interface LocalBootstrap {
  payload: LocalPayload
  dispose: () => Promise<void>
}

export async function createLocalPayload(): Promise<LocalBootstrap> {
  await assertDevServersStopped()
  acquireSeedLock()
  process.env.DISABLE_PAYLOAD_HMR = 'true'

  const proxy = await getPlatformProxy({
    configPath: resolve(APP_DIR, 'wrangler.jsonc'),
    envFiles: [],
    persist: { path: resolve(APP_DIR, '.wrangler', 'state', 'v3') },
    remoteBindings: false,
  })

  let payload: Awaited<ReturnType<typeof getPayload>> | undefined
  try {
    payload = await getPayload({
      config: buildPayloadConfig(
        proxy.env as Partial<CloudflareEnv>,
        String(proxy.env.PAYLOAD_SECRET ?? process.env.PAYLOAD_SECRET ?? ''),
      ),
      key: 'seed-local',
    })
  } catch (error) {
    await proxy.dispose()
    releaseSeedLock()
    throw error
  }

  return {
    payload: payload as unknown as LocalPayload,
    dispose: async () => {
      try {
        await payload?.destroy()
      } finally {
        await proxy.dispose()
        releaseSeedLock()
      }
    },
  }
}
