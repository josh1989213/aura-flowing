/**
 * Registry of inline demos (design-system/pages/inspiration.md).
 *
 * A demoStage block stores a key, not a component: the CMS never decides what
 * code runs, only which of these known demos to mount. Keys live in
 * `DEMO_KEYS` (lib/inspiration.ts) so the server can validate a block without
 * importing any client code, and `satisfies` keeps the registry and the key
 * list from drifting.
 */
import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'

import { DEMO_KEYS, type DemoKey } from '@/lib/inspiration'

import type { DemoProps } from './demo-types'

// Demos are browser-only (GSAP / three.js touch window and canvas), so they
// are always client-loaded, never server-rendered. three.js is additionally
// imported inside the demo, so a page that never mounts it never pays for it.
const hoverInk = dynamic(() => import('./demos/HoverInk'), { ssr: false })
const inkParticles = dynamic(() => import('./demos/InkParticles'), { ssr: false })
const ringToInk = dynamic(() => import('./demos/RingToInk'), { ssr: false })
const cardStack = dynamic(() => import('./demos/CardStack3D'), { ssr: false })
const daylightSections = dynamic(
  () => import('./demos/DaylightDemos').then((m) => m.DaylightSections),
  { ssr: false },
)
const towerShadow = dynamic(() => import('./demos/DaylightDemos').then((m) => m.TowerShadow), {
  ssr: false,
})
const duskVisibility = dynamic(
  () => import('./demos/DaylightDemos').then((m) => m.DuskVisibility),
  { ssr: false },
)
const coffeeCup = dynamic(() => import('./demos/CoffeeCup').then((m) => m.CoffeeCup), {
  ssr: false,
})
const dualDampingProgress = dynamic(
  () => import('./demos/DualDampingProgress').then((m) => m.DualDampingProgress),
  { ssr: false },
)

const REGISTRY = {
  'hover-ink': hoverInk,
  'ink-particles': inkParticles,
  'ring-to-ink': ringToInk,
  'card-stack': cardStack,
  'daylight-sections': daylightSections,
  'tower-shadow': towerShadow,
  'dusk-visibility': duskVisibility,
  'coffee-cup-slosh': coffeeCup,
  'dual-damping-progress': dualDampingProgress,
} satisfies Record<DemoKey, ComponentType<DemoProps>>

export const DEMO_KEY_SET: ReadonlySet<string> = new Set(DEMO_KEYS)

export function getDemo(key: string): ComponentType<DemoProps> | null {
  return (REGISTRY as Record<string, ComponentType<DemoProps>>)[key] ?? null
}
