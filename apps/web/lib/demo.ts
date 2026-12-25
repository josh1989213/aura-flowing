import type { Project } from '@/payload-types'

/**
 * Whether a project has a playable embedded demo.
 *
 * `demoSlug` is the build output directory name under `/demos/<demoSlug>/`.
 * An embedded project without one has nothing to embed, so `/demo/[slug]`
 * shows the Coming Soon state instead of an iframe. The site kind
 * (the portfolio itself) never goes through `/demo/[slug]`.
 */
export function isDemoReady(project: Pick<Project, 'demoKind' | 'demoSlug'>): boolean {
  return project.demoKind === 'embedded' && Boolean(project.demoSlug?.trim())
}

/**
 * What the card label / showcase CTA should say and where it goes.
 *
 * - `site`: the portfolio itself (`demoKind = site`); never goes through
 *   `/demo/[slug]`, links straight to `/`.
 * - `ready`: an embedded demo with a `demoSlug`, playable through the wrapper.
 * - `comingSoon`: an embedded demo that is not built yet; the wrapper renders
 *   the Coming Soon screen.
 */
export type DemoAction = 'site' | 'ready' | 'comingSoon'

export function demoAction(project: Pick<Project, 'demoKind' | 'demoSlug'>): DemoAction {
  if (project.demoKind === 'site') return 'site'
  return isDemoReady(project) ? 'ready' : 'comingSoon'
}
