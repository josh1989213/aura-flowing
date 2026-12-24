import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resolve } from 'node:path'

// Mock node:fs before importing local-payload so acquireSeedLock uses
// controlled stubs. We keep real path resolution and constants.
vi.mock('node:fs', () => ({
  closeSync: vi.fn(),
  existsSync: vi.fn(() => false),
  openSync: vi.fn(),
  readFileSync: vi.fn(),
  unlinkSync: vi.fn(),
  writeFileSync: vi.fn(),
}))

import * as fs from 'node:fs'
import { acquireSeedLock, releaseSeedLock } from './local-payload.ts'

const LOCK_PATH = resolve(process.cwd(), 'apps', 'web', '.wrangler', 'state', 'v3', '.seed.lock')

describe('acquireSeedLock', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fs.existsSync).mockReturnValue(false)
  })

  it('creates lock file with current pid when no lock exists', () => {
    vi.mocked(fs.openSync).mockReturnValue(42 as never)
    acquireSeedLock()
    expect(fs.openSync).toHaveBeenCalledWith(LOCK_PATH, 'wx')
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      42,
      expect.stringContaining(`"pid":${process.pid}`),
    )
    expect(fs.closeSync).toHaveBeenCalledWith(42)
  })

  it('throws when lock exists and owning pid is alive', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ pid: 99999, startedAt: '2026-01-01T00:00:00Z' }),
    )
    // Simulate alive pid: process.kill(pid, 0) not throwing.
    const killSpy = vi.spyOn(process, 'kill').mockImplementation(() => true)
    expect(() => acquireSeedLock()).toThrow(/already running/)
    expect(fs.unlinkSync).not.toHaveBeenCalled()
    killSpy.mockRestore()
  })

  it('recycles stale lock when owning pid is dead', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ pid: 12345, startedAt: '2026-01-01T00:00:00Z' }),
    )
    const killSpy = vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('ESRCH'), { code: 'ESRCH' })
    })
    vi.mocked(fs.openSync).mockReturnValue(7 as never)
    acquireSeedLock()
    expect(fs.unlinkSync).toHaveBeenCalledWith(LOCK_PATH)
    expect(fs.openSync).toHaveBeenCalledWith(LOCK_PATH, 'wx')
    killSpy.mockRestore()
  })
})

describe('releaseSeedLock', () => {
  it('deletes lock file when present', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true)
    releaseSeedLock()
    expect(fs.unlinkSync).toHaveBeenCalledWith(LOCK_PATH)
  })

  it('is a no-op when lock file absent', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false)
    releaseSeedLock()
    expect(fs.unlinkSync).not.toHaveBeenCalled()
  })
})
