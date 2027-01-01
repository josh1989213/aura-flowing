import type { Account } from '../domain/types'

/** Mulberry32 — deterministic, no Math.random anywhere in the demo. */
export function createRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const COMPANIES = [
  'Northwind Labs', 'Vector Foundry', 'Harborline Systems', 'Kestrel Data',
  'Meridian Ops', 'Quarry Analytics', 'Lattice Cloud', 'Ridgeway Bio',
  'Solstice Grid', 'Alderworks', 'Bluepeak Freight', 'Cinder Robotics',
  'Sable Health', 'Foundry Nine', 'Tidal Commerce', 'Beacon Energy',
  'Cobalt Legal', 'Fernwood Media', 'Granite Pay', 'Helix Materials',
  'Ironwood AI', 'Juniper Retail', 'Kite Logistics', 'Lumen Diagnostics',
  'Mosaic Insurance', 'Nimbus Security', 'Orchard Foods', 'Pinnacle Dev',
  'Quill Software', 'Redwood Capital', 'Summit Telecom', 'Terrace Design',
  'Upland Manufacturing', 'Vantage Legal', 'Willow Pharma', 'Zephyr Mobility',
]

const ROLES = ['VP Sales', 'Head of RevOps', 'CTO', 'COO', 'Director of Growth', 'Founder']
const INDUSTRIES = ['B2B SaaS', 'Fintech', 'Healthtech', 'Industrial', 'Logistics', 'Climate']
const REGIONS = ['US-East', 'US-West', 'EU-West', 'APAC']
const SOURCES = [
  'job_posting: revops_hire',
  'funding_round: series_b',
  'product_launch: enterprise_tier',
  'web_signal: pricing_page_visit',
  'exec_change: new_vp_sales',
  'hiring_signal: sdr_team_expansion',
]
const INVALIDATION = [
  'revalidate if role changed >30d',
  'expire on funding cooldown 90d',
  'drop on bounce or opt-out',
  'recheck hiring freeze quarterly',
]

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)]
}

/**
 * 312 raw candidate rows → 116 unique accounts by company name.
 * Duplicate rows keep the richest (highest intent) observation so the
 * dedupe output is deterministic and meaningful.
 */
export function generateAccounts(seed = 20270101): {
  rawCount: number
  uniqueCount: number
  accounts: Account[]
} {
  const rng = createRng(seed)
  const raw: Account[] = []

  for (let i = 0; i < 312; i++) {
    const company = `${pick(rng, COMPANIES)} ${Math.floor(rng() * 40) + 1}`
    const role = pick(rng, ROLES)
    const industry = pick(rng, INDUSTRIES)
    const region = pick(rng, REGIONS)
    const employees = 40 + Math.floor(rng() * 1800)
    raw.push({
      id: `raw-${i + 1}`,
      company,
      role,
      industry,
      region,
      employees,
      fit: 40 + Math.floor(rng() * 60),
      intent: 35 + Math.floor(rng() * 65),
      timing: 30 + Math.floor(rng() * 70),
      access: 30 + Math.floor(rng() * 70),
      risk: Math.floor(rng() * 45),
      signalSource: pick(rng, SOURCES),
      signalAgeDays: 1 + Math.floor(rng() * 45),
      confidence: 55 + Math.floor(rng() * 45),
      invalidationRule: pick(rng, INVALIDATION),
      unsubscribed: rng() < 0.045,
      doNotContact: rng() < 0.03,
      suppressed: false,
    })
  }

  const byCompany = new Map<string, Account>()
  for (const row of raw) {
    const prev = byCompany.get(row.company)
    if (!prev || row.intent > prev.intent) byCompany.set(row.company, row)
  }
  const accounts = [...byCompany.values()]
    .slice(0, 116)
    .map((a, idx) => ({ ...a, id: `ACC-${String(idx + 1).padStart(4, '0')}`, suppressed: false }))

  return { rawCount: raw.length, uniqueCount: accounts.length, accounts }
}

export const DATASET = generateAccounts()
