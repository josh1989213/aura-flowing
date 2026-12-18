/**
 * Seed demo content through the running dev server's REST API.
 *
 * Why REST and not the Local API: this is a plain Node process. It cannot see
 * Wrangler's local D1/R2 simulation (the P1 migration had the same problem
 * and wrote the sqlite file directly). The dev server at :5174 can, so we talk
 * to it over HTTP.
 *
 * Usage:
 *   SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... pnpm --filter web seed
 *
 * Idempotent: every document is looked up by slug first and updated instead
 * of duplicated, so re-running is safe.
 */
import { readFileSync } from 'node:fs'

const BASE = process.env.SEED_BASE_URL ?? 'http://localhost:5174'
const EMAIL = process.env.SEED_ADMIN_EMAIL
const PASSWORD = process.env.SEED_ADMIN_PASSWORD

/**
 * Colors come from the design tokens, never from literals: the visual token
 * gate scans this file too, and duplicating a hex would let it drift from
 * MASTER.md. tokens.css is the machine-readable mirror of the palette.
 */
const TOKENS = (() => {
  const css = readFileSync(new URL('../app/tokens.css', import.meta.url), 'utf8')
  const map: Record<string, string> = {}
  for (const [, name, value] of css.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)) {
    map[name] = value
  }
  return map
})()

function token(name: string): string {
  const value = TOKENS[name]
  if (!value) throw new Error(`Token ${name} is missing from tokens.css`)
  return value
}

if (!EMAIL || !PASSWORD) {
  console.error('Missing SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.')
  console.error('Set both in the environment, or create a user in /admin first.')
  process.exit(1)
}

type Json = Record<string, unknown>

let authToken = ''

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      ...(init.headers as Record<string, string>),
      ...(authToken ? { Authorization: `JWT ${authToken}` } : {}),
    },
  })
}

async function jsonApi<T = Json>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await api(path, init)
  const body = (await res.json()) as T
  if (!res.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${JSON.stringify(body)}`)
  }
  return body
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

async function login() {
  const body = await jsonApi<{ token: string }>('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  authToken = body.token
}

/** Find a document by slug, else create it. */
async function upsert(collection: string, slug: string, data: Json): Promise<number> {
  const found = await jsonApi<{ docs: { id: number }[] }>(
    `/api/${collection}?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`,
  )
  if (found.docs.length > 0) {
    const id = found.docs[0].id
    await jsonApi(`/api/${collection}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return id
  }
  const created = await jsonApi<{ doc: { id: number } }>(`/api/${collection}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return created.doc.id
}

/** Write the zh-TW translation of a document (localized fields only). */
async function translate(collection: string, id: number, data: Json) {
  await jsonApi(`/api/${collection}/${id}?locale=zh-TW`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

/** Minimal SVG placeholder as an image upload (no sharp in this process). */
function placeholderSvg(label: string, tone: string): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <rect width="1600" height="1000" fill="${tone}"/>
  <circle cx="1150" cy="420" r="230" fill="none" stroke="${token('--indigo-300')}" stroke-width="2" opacity="0.6"/>
  <circle cx="1150" cy="420" r="160" fill="none" stroke="${token('--indigo-300')}" stroke-width="1.5" opacity="0.45"/>
  <circle cx="1150" cy="420" r="90" fill="none" stroke="${token('--indigo-300')}" stroke-width="1" opacity="0.3"/>
  <text x="96" y="880" fill="${token('--paper')}" font-family="Georgia, serif" font-size="56">${label}</text>
</svg>`,
    'utf8',
  )
}

async function uploadMedia(filename: string, label: string, tone: string): Promise<number> {
  const found = await jsonApi<{ docs: { id: number }[] }>(
    `/api/media?where[filename][equals]=${encodeURIComponent(filename)}&limit=1&depth=0`,
  )
  if (found.docs.length > 0) return found.docs[0].id

  const form = new FormData()
  form.append(
    'file',
    new Blob([new Uint8Array(placeholderSvg(label, tone))], { type: 'image/svg+xml' }),
    filename,
  )
  form.append('_payload', JSON.stringify({ alt: `${label} placeholder` }))

  const created = await jsonApi<{ doc: { id: number } }>('/api/media', {
    method: 'POST',
    body: form,
  })
  return created.doc.id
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

type ProjectSeed = {
  slug: string
  zhSlug: string
  title: string
  zhTitle: string
  industry: 'portfolio' | 'architecture' | 'coffee' | 'saas' | 'skincare'
  order: number
  featured: boolean
  demoSlug?: string
  tone: string
}

const PROJECTS: ProjectSeed[] = [
  {
    slug: 'architecture-studio',
    zhSlug: '建築事務所',
    title: 'Architecture Studio',
    zhTitle: '建築事務所',
    industry: 'architecture',
    order: 1,
    featured: true,
    demoSlug: 'architecture-studio',
    tone: token('--indigo-800'),
  },
  {
    slug: 'coffee-brand',
    zhSlug: '咖啡品牌',
    title: 'Coffee Brand',
    zhTitle: '咖啡品牌',
    industry: 'coffee',
    order: 2,
    featured: true,
    demoSlug: 'coffee-brand',
    tone: token('--sumi-700'),
  },
  {
    slug: 'saas-dashboard',
    zhSlug: 'SaaS 儀表板',
    title: 'SaaS Dashboard',
    zhTitle: 'SaaS 儀表板',
    industry: 'saas',
    order: 3,
    featured: true,
    demoSlug: 'saas-dashboard',
    tone: token('--indigo-900'),
  },
  {
    slug: 'skincare-label',
    zhSlug: '保養品品牌',
    title: 'Skincare Label',
    zhTitle: '保養品品牌',
    industry: 'skincare',
    order: 4,
    featured: false,
    demoSlug: 'skincare-label',
    tone: token('--sumi-800'),
  },
  {
    slug: 'aura-portfolio',
    zhSlug: '本站',
    title: 'AURA FLOWING',
    zhTitle: 'AURA FLOWING',
    industry: 'portfolio',
    order: 5,
    featured: false,
    tone: token('--sumi-900'),
  },
]

async function main() {
  await healthCheck()
  await login()

  const categoryId = await upsert('categories', 'notes', { title: 'Notes', slug: 'notes' })
  await translate('categories', categoryId, { title: '筆記' })

  const gsapTag = await upsert('tags', 'gsap', { title: 'GSAP', slug: 'gsap' })
  const threeTag = await upsert('tags', 'three-js', { title: 'three.js', slug: 'three-js' })
  const perfTag = await upsert('tags', 'performance', { title: 'Performance', slug: 'performance' })

  const projectIds: number[] = []
  for (const p of PROJECTS) {
    const media = await uploadMedia(`${p.slug}.svg`, p.title, p.tone)
    const id = await upsert('projects', p.slug, {
      title: p.title,
      slug: p.slug,
      summary: `An interactive ${p.industry} showcase built for the demo repertoire.`,
      designConcept:
        'Ink on paper: a restrained palette, one accent, and motion that follows the pointer instead of playing on a loop.',
      industry: p.industry,
      description: lexical([
        `This is the ${p.title} demo: a self-contained brand page that you can actually operate.`,
        'Every effect is driven by interaction, so the page stays quiet until you touch it.',
      ]),
      thumbnail: media,
      cardPoster: media,
      heroMedia: media,
      techTags: [gsapTag, threeTag],
      interactionNotes: [
        { action: 'Move pointer', result: 'Layers parallax and the scene tilts' },
        { action: 'Scroll', result: 'Sections pin and draw in sequence' },
        { action: 'Click', result: 'Palette shifts between two moods' },
      ],
      techBreakdown: [
        { item: 'GSAP ScrollTrigger with pinned sections' },
        { item: 'SVG stroke-dashoffset line drawing' },
        { item: 'three.js point cloud, pixel ratio capped at 2' },
      ],
      results: lexical([
        '60fps on a mid-range laptop with the animation budget capped at two elements.',
      ]),
      demoSlug: p.demoSlug,
      demoKind: 'embedded',
      featured: p.featured,
      order: p.order,
      _status: 'published',
    })
    projectIds.push(id)

    await translate('projects', id, {
      title: p.zhTitle,
      slug: p.zhSlug,
      summary: `為展示專案系列打造的互動 ${p.industry} 網站。`,
      designConcept: '紙上落墨：克制的色盤、唯一的強調色，動效跟隨指標而不是無限循環。',
      description: lexical([
        `這是 ${p.zhTitle} 展示專案：一個可以真正操作的獨立品牌頁。`,
        '每個效果都由互動驅動，所以頁面在你碰它之前保持安靜。',
      ]),
      interactionNotes: [
        { action: '移動滑鼠', result: '圖層視差、場景隨之傾斜' },
        { action: '滾動', result: '區段依序釘住並繪製' },
        { action: '點擊', result: '色盤在兩種情緒間切換' },
      ],
    })
  }

  const posts = [
    {
      slug: 'scroll-driven-motion',
      zhSlug: '滾動動效',
      title: 'Scroll-driven motion that stays at 60fps',
      zhTitle: '維持 60fps 的滾動動效',
      excerpt:
        'Why ScrollTrigger beats scroll listeners, and how to keep the animation budget under control.',
      zhExcerpt: '為什麼 ScrollTrigger 勝過 scroll 事件監聽，以及如何控制動效預算。',
      tags: [gsapTag, perfTag],
    },
    {
      slug: 'ink-scene-threejs',
      zhSlug: '墨暈場景',
      title: 'Building an ink-wash scene in three.js',
      zhTitle: '用 three.js 做墨暈場景',
      excerpt: 'Particles, additive blending and an adaptive pixel ratio for mobile.',
      zhExcerpt: '粒子、加色混合，以及行動端的自適應像素比。',
      tags: [threeTag],
    },
    {
      slug: 'payload-on-workers',
      zhSlug: 'payload-on-workers',
      title: 'Payload CMS on Cloudflare Workers: the sharp edges',
      zhTitle: 'Payload 跑在 Cloudflare Workers 的幾個坑',
      excerpt: 'Custom logger, skipSafeFetch, and why GraphQL is off the table.',
      zhExcerpt: '自訂 logger、skipSafeFetch，以及為什麼不用 GraphQL。',
      tags: [perfTag],
    },
  ]

  for (const [i, post] of posts.entries()) {
    const cover = await uploadMedia(`${post.slug}.svg`, post.title, token('--sumi-800'))
    const id = await upsert('posts', post.slug, {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      cover,
      content: lexical([
        post.excerpt,
        'This is seeded demo content: replace it from the admin panel. The body is intentionally short so reading time stays honest.',
        'Measure before you optimize. A scroll listener that writes layout properties will always lose to one that only touches transform.',
      ]),
      category: categoryId,
      tags: post.tags,
      publishedAt: new Date(Date.now() - i * 86_400_000).toISOString(),
      _status: 'published',
    })
    await translate('posts', id, {
      title: post.zhTitle,
      slug: post.zhSlug,
      excerpt: post.zhExcerpt,
      content: lexical([
        post.zhExcerpt,
        '這是 seed 的示範內容，請從後台替換。正文刻意寫短，讓閱讀時間保持誠實。',
      ]),
    })
  }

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

  await jsonApi('/api/globals/settings', {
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
      email: 'hello@aura-flowing.example',
      whatsappNumber: '886912345678',
      socialLinks: [
        { label: 'GitHub', url: 'https://github.com/josh1989213' },
        { label: 'Email', url: 'mailto:hello@aura-flowing.example' },
      ],
      seoDefaults: {
        title: 'AURA FLOWING — interactive portfolio',
        description: 'Interactive demo projects, motion engineering and real-time 3D.',
      },
    }),
  })

  await jsonApi('/api/globals/settings?locale=zh-TW', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tagline: '墨、藍、流、間',
      aboutIntro: lexical([
        '我做互動網頁體驗：動效工程、即時 3D，以及撐住它們的前端系統。',
        '自由接案，住在台北，與各地的團隊遠端合作。',
      ]),
      processSteps: [
        { title: '需求', note: '網站要達成什麼、給誰看、怎樣算完成。' },
        { title: '報價', note: '範圍、時程，固定價或列出假設的區間。' },
        { title: '製作', note: '先設計系統，再以可審查的增量交付頁面。' },
        { title: '交付維護', note: '部署、後台教學與維護條件。' },
      ],
      seoDefaults: {
        title: 'AURA FLOWING — 互動作品集',
        description: '互動展示專案、動效工程與即時 3D。',
      },
    }),
  })

  console.log(
    `Seeded ${PROJECTS.length} projects, ${posts.length} posts, settings, 1 category, 3 tags.`,
  )
  console.log(`Project ids: ${projectIds.join(', ')}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
