/**
 * Process-level lock helpers for local seed/sync scripts.
 *
 * Kept in a standalone module so unit tests can mock `node:fs` without
 * importing `wrangler` (whose esbuild bundle requires a Node Uint8Array
 * environment and fails under jsdom).
 */

import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { closeSync, existsSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const SEED_LOCK_PATH = resolve(APP_DIR, '.wrangler', 'state', 'v3', '.seed.lock')

interface LockInfo {
  pid: number
  startedAt: string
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
      const fd = openSync(SEED_LOCK_PATH, 'wx')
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
    info = JSON.parse(readFileSync(SEED_LOCK_PATH, 'utf8')) as LockInfo
  } catch {
    info = undefined
  }
  if (info && !isPidAlive(info.pid)) {
    try {
      unlinkSync(SEED_LOCK_PATH)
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
      `${SEED_LOCK_PATH} if that process is dead.`,
  )
}

export function releaseSeedLock(): void {
  try {
    if (existsSync(SEED_LOCK_PATH)) unlinkSync(SEED_LOCK_PATH)
  } catch {
    // best-effort; stale-lock detection will recycle it next run
  }
}
