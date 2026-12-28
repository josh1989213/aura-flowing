import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => `t:${key}`),
  Link: vi.fn(({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  )),
}))

vi.mock('next-intl/server', () => ({ getTranslations: async () => mocks.t }))
vi.mock('@/i18n/navigation', () => ({ Link: (props: { href: string; children?: React.ReactNode }) => mocks.Link(props) }))

import { OriginCallout } from './OriginCallout'

const architectureStudio = {
  id: 7,
  title: 'Architecture Studio',
  slug: 'architecture-studio',
  demoKind: 'embedded',
  demoSlug: 'architecture-studio',
} as const

describe('OriginCallout', () => {
  it('returns null when neither sourceProject nor inspirationHref is set', async () => {
    const { container } = await render(await OriginCallout({}))
    expect(container.firstChild).toBeNull()
  })

  it('links to the project and its playable demo when demoAction is ready', async () => {
    await render(await OriginCallout({ sourceProject: architectureStudio }))
    expect(screen.getByRole('link', { name: /t:projectLink/ })).toHaveAttribute(
      'href',
      '/works/architecture-studio',
    )
    expect(screen.getByRole('link', { name: /t:demoLink/ })).toHaveAttribute(
      'href',
      '/demo/architecture-studio',
    )
    expect(screen.getByRole('link', { name: /t:inspirationLink/ })).toHaveAttribute(
      'href',
      '/inspiration',
    )
    expect(mocks.t).toHaveBeenCalledWith('label')
  })

  it('does not render a demo link when the project has no playable demo', async () => {
    await render(
      await OriginCallout({
        sourceProject: { ...architectureStudio, demoSlug: null as string | null },
      }),
    )
    expect(screen.getByRole('link', { name: /t:projectLink/ })).toHaveAttribute(
      'href',
      '/works/architecture-studio',
    )
    expect(screen.queryByRole('link', { name: /t:demoLink/ })).toBeNull()
  })

  it('never renders sourcePath and links to the inspiration note instead', async () => {
    const { container } = await render(
      await OriginCallout({
        sourcePath: 'apps/web/components/hero/InkScene.tsx',
        inspirationHref: '/inspiration/ring-to-ink',
      }),
    )
    expect(container.textContent).not.toContain('apps/web/components/hero/InkScene.tsx')
    expect(container.textContent).not.toContain('sourceLabel')
    expect(screen.getByRole('link', { name: /t:inspirationLink/ })).toHaveAttribute(
      'href',
      '/inspiration/ring-to-ink',
    )
    expect(screen.queryByRole('link', { name: /t:demoLink/ })).toBeNull()
  })

  it('never renders sourcePath even when a project is linked', async () => {
    const { container } = await render(
      await OriginCallout({
        sourceProject: architectureStudio,
        sourcePath: 'apps/demos/architecture-studio/src/scene/TowerScene.tsx',
      }),
    )
    expect(container.textContent).not.toContain('apps/demos/architecture-studio')
  })
})
