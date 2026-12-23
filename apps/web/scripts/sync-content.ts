/**
 * Sync the repo content (content/posts, content/projects, content/media)
 * into a running Payload server. The repo is the source of truth: content is
 * written here, committed, then pushed to the CMS with this script.
 *
 * Usage:
 *   SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... pnpm --filter web sync:content
 *   SEED_BASE_URL=https://aura-flowing.com ... (to sync the deployed site)
 *
 * Idempotent: documents are matched by slug and patched, media by filename.
 * Settings are NOT touched here: contact details live in the admin panel.
 */
import { createClient, type Json } from './sync-core.ts'

const BASE = process.env.SEED_BASE_URL ?? 'http://localhost:5174'
const EMAIL = process.env.SEED_ADMIN_EMAIL
const PASSWORD = process.env.SEED_ADMIN_PASSWORD

if (!EMAIL || !PASSWORD) {
  console.error('Missing SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.')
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

async function main() {
  await healthCheck()
  const client = createClient(BASE)
  const login = await client.jsonApi<{ token: string }>('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  client.setToken(login.token)

  const { posts, projects, inspirations } = await client.syncContent()
  console.log(
    `Synced ${posts} posts, ${projects} projects and ${inspirations} inspirations to ${BASE} from content/.`,
  )
}

main().catch((error: Json | Error) => {
  console.error(error)
  process.exit(1)
})
