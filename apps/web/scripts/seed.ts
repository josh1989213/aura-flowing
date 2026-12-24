/**
 * Seed the CMS.
 *
 * Local (no SEED_BASE_URL): a standalone Node process calls getPlatformProxy()
 * for local D1 / R2 bindings and writes through the Payload Local API. It
 * never touches a dev server or its webpack compiler, and refuses to run
 * while ports 5174 / 8789 are occupied (Miniflare has no cross-process lock
 * on apps/web/.wrangler/state/v3).
 *
 * Remote (SEED_BASE_URL=https://...): uses the existing REST client with
 * admin login, so the production publishing flow is unchanged.
 *
 * Content (posts, projects, media, settings) comes from content/.
 *
 * Contact details are never overwritten unless explicitly provided:
 *   SEED_EMAIL / SEED_WHATSAPP (optional)
 *
 * Usage:
 *   scripts/dev-servers.cmd -Stop
 *   pnpm --filter web seed
 *   scripts/dev-servers.cmd -Restart
 *
 * Idempotent: every document is looked up by slug first and updated instead
 * of duplicated, so re-running is safe.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { asString, parseFrontmatter, type Frontmatter } from '../lib/frontmatter.ts'
import { createLocalClient, type Json } from './local-client.ts'
import { createLocalPayload } from './local-payload.ts'
import { createClient, ROOT } from './sync-core.ts'

const BASE = process.env.SEED_BASE_URL
const EMAIL = process.env.SEED_ADMIN_EMAIL
const PASSWORD = process.env.SEED_ADMIN_PASSWORD
const CONTACT_EMAIL = process.env.SEED_EMAIL
const WHATSAPP = process.env.SEED_WHATSAPP

const isRemote = Boolean(BASE)

if (isRemote && (!EMAIL || !PASSWORD)) {
  console.error('Missing SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.')
  console.error('Set both in the environment, or create a user in /admin first.')
  process.exit(1)
}

async function healthCheck() {
  try {
    const res = await fetch(`${BASE}/api/settings?limit=1`)
    if (!res.ok && res.status !== 404) throw new Error(`status ${res.status}`)
  } catch {
    console.error(`Server not reachable at ${BASE}.`)
    process.exit(1)
  }
}

/** Build a minimal Lexical document from plain paragraphs. */
function lexical(paragraphs: string[]) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        children: [
          { type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 },
        ],
      })),
    },
  }
}

/** Read one frontmatter value, or fail loudly when a required key is missing. */
function required(data: Frontmatter, key: string): string {
  const value = asString(data[key])
  if (value === undefined || value === '') {
    throw new Error(`content/settings.md is missing "${key}"`)
  }
  return value
}

/** A rich-text field: `||` separates paragraphs. */
function paragraphs(value: string): ReturnType<typeof lexical> {
  return lexical(
    value
      .split('||')
      .map((part) => part.trim())
      .filter(Boolean),
  )
}

/**
 * Settings global content from content/settings.md, in both locales.
 *
 * The repo is the source of truth for settings too, not just posts and
 * projects: editing only in /admin means the next seed overwrites it, and
 * editing only English means /zh-TW silently falls back (payload.config.ts
 * sets localization.fallback = true).
 *
 * Array rows get a locale-specific id (`<id>-zh` for zh-TW): the row id is a
 * single primary key shared by every locale, so reusing the English id in the
 * zh-TW write fails with UNIQUE constraint failed on settings_skills.id.
 */
function loadSettings(): { en: Json; zh: Json } {
  const { data } = parseFrontmatter(readFileSync(join(ROOT, 'content', 'settings.md'), 'utf8'))
  const zhId = (id: string) => `${id}-zh`

  const skillIds = ['1', '2', '3', '4', '5'].map((n) => ({
    id: required(data, `skill${n}Id`),
    name: required(data, `skill${n}Name`),
    zhName: required(data, `zhSkill${n}Name`),
    note: required(data, `skill${n}Note`),
    zhNote: required(data, `zhSkill${n}Note`),
    level: Number(required(data, `skill${n}Level`)),
  }))

  const stepIds = ['1', '2', '3', '4', '5', '6'].map((n) => ({
    id: required(data, `processStep${n}Id`),
    title: required(data, `processStep${n}Title`),
    zhTitle: required(data, `zhProcessStep${n}Title`),
    note: required(data, `processStep${n}Note`),
    zhNote: required(data, `zhProcessStep${n}Note`),
  }))

  const en: Json = {
    siteName: required(data, 'siteName'),
    tagline: required(data, 'tagline'),
    aboutIntro: paragraphs(required(data, 'aboutIntro')),
    skills: skillIds.map(({ id, name, note, level }) => ({ id, name, note, level })),
    processSteps: stepIds.map(({ id, title, note }) => ({ id, title, note })),
    seoDefaults: {
      title: required(data, 'seoTitle'),
      description: required(data, 'seoDescription'),
    },
  }

  const zh: Json = {
    siteName: required(data, 'zhSiteName'),
    tagline: required(data, 'zhTagline'),
    aboutIntro: paragraphs(required(data, 'zhAboutIntro')),
    skills: skillIds.map(({ id, zhName, zhNote, level }) => ({
      id: zhId(id),
      name: zhName,
      note: zhNote,
      level,
    })),
    processSteps: stepIds.map(({ id, zhTitle, zhNote }) => ({
      id: zhId(id),
      title: zhTitle,
      note: zhNote,
    })),
    seoDefaults: {
      title: required(data, 'zhSeoTitle'),
      description: required(data, 'zhSeoDescription'),
    },
  }

  return { en, zh }
}

async function main() {
  const settings = loadSettings()
  const contact: Json = {
    ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
    ...(WHATSAPP ? { whatsappNumber: WHATSAPP } : {}),
  }

  let posts: number
  let projects: number
  let inspirations: number

  if (isRemote) {
    await healthCheck()
    const client = createClient(BASE!)
    const login = await client.jsonApi<{ token: string }>('/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
    })
    client.setToken(login.token)

    ;({ posts, projects, inspirations } = await client.syncContent())
    await client.jsonApi('/api/globals/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...settings.en, ...contact }),
    })
    await client.translateGlobal('settings', settings.zh)
  } else {
    const { payload, dispose } = await createLocalPayload()
    try {
      const client = createLocalClient(payload)
      ;({ posts, projects, inspirations } = await client.syncContent())
      await client.updateGlobal('settings', { ...settings.en, ...contact })
      await client.translateGlobal('settings', settings.zh)
    } finally {
      await dispose()
    }
  }

  const target = isRemote ? BASE : 'local D1/R2 (getPlatformProxy + Local API)'
  console.log(
    `Synced ${projects} projects, ${posts} posts and ${inspirations} inspirations from content/, plus settings (en + zh-TW) to ${target}.`,
  )
  if (!CONTACT_EMAIL || !WHATSAPP) {
    console.log('Contact details untouched (set SEED_EMAIL / SEED_WHATSAPP to overwrite).')
  }
}

main().catch((error: Json | Error) => {
  console.error(error)
  process.exit(1)
})
