/**
 * Seed the CMS through the running server's REST API.
 *
 * Why REST and not the Local API: this is a plain Node process. It cannot see
 * Wrangler's local D1/R2 simulation (the P1 migration had the same problem
 * and wrote the sqlite file directly). The dev server at :5174 can, so we talk
 * to it over HTTP.
 *
 * Content (posts, projects, media) comes from content/ and is synced by the
 * shared sync-core client. This script additionally seeds the Settings global.
 *
 * Contact details are never overwritten unless explicitly provided:
 *   SEED_EMAIL / SEED_WHATSAPP (optional)
 *
 * Usage:
 *   SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... pnpm --filter web seed
 *
 * Idempotent: every document is looked up by slug first and updated instead
 * of duplicated, so re-running is safe.
 */
import { createClient, type Json } from './sync-core.ts'

const BASE = process.env.SEED_BASE_URL ?? 'http://localhost:5174'
const EMAIL = process.env.SEED_ADMIN_EMAIL
const PASSWORD = process.env.SEED_ADMIN_PASSWORD
const CONTACT_EMAIL = process.env.SEED_EMAIL
const WHATSAPP = process.env.SEED_WHATSAPP

if (!EMAIL || !PASSWORD) {
  console.error('Missing SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.')
  console.error('Set both in the environment, or create a user in /admin first.')
  process.exit(1)
}

async function healthCheck() {
  try {
    const res = await fetch(`${BASE}/api/settings?limit=1`)
    if (!res.ok && res.status !== 404) throw new Error(`status ${res.status}`)
  } catch {
    console.error(`Dev server not reachable at ${BASE}.`)
    console.error('Start it first: pnpm --filter web dev  (or scripts/dev-servers.cmd)')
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

async function main() {
  await healthCheck()
  const client = createClient(BASE)
  const login = await client.jsonApi<{ token: string }>('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  client.setToken(login.token)

  const { posts, projects } = await client.syncContent()

  // Stable ids: array rows are shared across locales, so a zh-TW write that
  // omits them makes Payload mint new ones and collide on the primary key.
  const skills = [
    { id: 'skill-motion', name: 'GSAP / ScrollTrigger', note: 'Scroll narratives and interaction choreography', level: 92 },
    { id: 'skill-webgl', name: 'three.js / WebGL', note: 'Ink-wash scenes, particles, instanced geometry', level: 80 },
    { id: 'skill-frontend', name: 'React / Next.js', note: 'App Router, server components, Payload CMS', level: 90 },
    { id: 'skill-typescript', name: 'TypeScript', note: 'End-to-end types from schema to UI', level: 88 },
    { id: 'skill-performance', name: 'Performance', note: 'Core Web Vitals, profiling, adaptive rendering', level: 84 },
  ]

  const processSteps = [
    { id: 'step-brief', title: 'Brief', note: 'What the site must achieve, who reads it, what "done" means.' },
    { id: 'step-quote', title: 'Quote', note: 'Scope, timeline, fixed price or a range with assumptions listed.' },
    { id: 'step-build', title: 'Build', note: 'Design system first, then pages in reviewable increments.' },
    { id: 'step-handover', title: 'Handover', note: 'Deploy, CMS training, and maintenance terms.' },
  ]

  const contact: Json = {
    ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
    ...(WHATSAPP ? { whatsappNumber: WHATSAPP } : {}),
  }

  await client.jsonApi('/api/globals/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      siteName: 'AURA FLOWING',
      tagline: 'Ink, indigo, flow, space',
      aboutIntro: lexical([
        'I build interactive web experiences: motion engineering, real-time 3D and the frontend systems that hold them together.',
        'Freelance, based in Taipei, working remotely with teams anywhere.',
      ]),
      skills,
      processSteps,
      ...contact,
      seoDefaults: {
        title: 'AURA FLOWING - interactive portfolio',
        description: 'Interactive demo projects, motion engineering and real-time 3D.',
      },
    }),
  })

  console.log(`Synced ${projects} projects and ${posts} posts from content/, plus settings.`)
  if (!CONTACT_EMAIL || !WHATSAPP) {
    console.log('Contact details untouched (set SEED_EMAIL / SEED_WHATSAPP to overwrite).')
  }
  console.log('zh-TW settings are maintained in /admin (this script only seeds English).')
}

main().catch((error: Json | Error) => {
  console.error(error)
  process.exit(1)
})
