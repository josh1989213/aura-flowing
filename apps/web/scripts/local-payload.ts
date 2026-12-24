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
import { closeSync, existsSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'

import { getPlatformProxy } from 'wrangler'
import { getPayload } from 'payload'

import { buildPayloadConfig } from '../payload.config.ts'
import type { LocalPayload } from './local-client.ts'

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FRONTEND_PORT = 5174
const BACKEND_PORT = 8789
const LOCK_PATH = resolve(APP_DIR, '.wrangler', 'state', 'v3', '.seed.lock')

interface LockInfo {
  pid: number
  startedAt: string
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

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ESRCH') return false
    // EPERM means the process exists but we lack permission to signal it.
    return true
  }
}

export function acquireSeedLock(): void {
  const tryCreate = (): boolean => {
    try {
      const fd = openSync(LOCK_PATH, 'wx')
      writeFileSync(fd, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }))
      closeSync(fd)
      return true
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
      return false
    }
  }

  if (tryCreate()) return

  // Stale lock detection: if the owning pid is dead, recycle once.
  let info: LockInfo | undefined
  try {
    info = JSON.parse(readFileSync(LOCK_PATH, 'utf8')) as LockInfo
  } catch {
    info = undefined
  }
  if (info && !isPidAlive(info.pid)) {
    try {
      unlinkSync(LOCK_PATH)
    } catch {
      // ignore; fall through to retry
    }
    if (tryCreate()) return
  }

  const holder = info ? `pid ${info.pid} (started ${info.startedAt})` : 'unknown process'
  throw new Error(
    `Local seed is already running (${holder}). ` +
      'Only one seed/sync process may write apps/web/.wrangler/state/v3 at a time. ' +
      'Wait for the other process to finish, or delete the stale lock at ' +
      `${LOCK_PATH} if that process is dead.`,
  )
}

export function releaseSeedLock(): void {
  try {
    if (existsSync(LOCK_PATH)) unlinkSync(LOCK_PATH)
  } catch {
    // best-effort; stale-lock detection will recycle it next run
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
