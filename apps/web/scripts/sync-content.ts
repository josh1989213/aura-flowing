/**
 * Sync repo content into the CMS. Settings are NOT touched here.
 *
 * Local (no SEED_BASE_URL): calls getPlatformProxy() + Payload Local API
 * directly, with dev servers stopped (see scripts/local-payload.ts).
 * Remote (SEED_BASE_URL=https://...): uses the existing REST client with
 * admin login, so production publishing is unchanged.
 *
 * Idempotent: documents are matched by slug and media by filename.
 */
import { createLocalClient, type Json } from './local-client.ts'
import { createLocalPayload } from './local-payload.ts'
import { createClient } from './sync-core.ts'

const BASE = process.env.SEED_BASE_URL
const EMAIL = process.env.SEED_ADMIN_EMAIL
const PASSWORD = process.env.SEED_ADMIN_PASSWORD

const isRemote = Boolean(BASE)

if (isRemote && (!EMAIL || !PASSWORD)) {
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
  } else {
    const { payload, dispose } = await createLocalPayload()
    try {
      ;({ posts, projects, inspirations } = await createLocalClient(payload).syncContent())
    } finally {
      await dispose()
    }
  }

  const target = isRemote ? BASE : 'local D1/R2 (getPlatformProxy + Local API)'
  console.log(
    `Synced ${posts} posts, ${projects} projects and ${inspirations} inspirations to ${target} from content/.`,
  )
}

main().catch((error: Json | Error) => {
  console.error(error)
  process.exit(1)
})
