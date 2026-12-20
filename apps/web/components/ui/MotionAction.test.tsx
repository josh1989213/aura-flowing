import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { MotionAction } from './MotionAction'

// jsdom has no matchMedia. Reporting `reduce` skips every GSAP tween, which is
// what these structural tests need; the tweens themselves are verified
// visually, not with mocks (041-tdd.mdc)
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: query.includes('prefers-reduced-motion'),
  media: query,
  onchange: null,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  dispatchEvent: vi.fn(),
}))

// next-intl's navigation helper imports an ESM subpath Vitest cannot resolve;
// a plain anchor is all these tests need.
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

describe('MotionAction', () => {
  it('renders a link to the article with its visible label', () => {
    render(<MotionAction href="/blog/my-post" label="Read" scheme="underline" />)
    const link = screen.getByRole('link', { name: 'Read' })
    expect(link).toHaveAttribute('href', '/blog/my-post')
    expect(link).toHaveTextContent('Read')
  })

  it('lets aria-label carry the post title without changing the visible text', () => {
    render(
      <MotionAction
        href="/blog/my-post"
        label="Read"
        aria-label="Read: My post"
        scheme="underline"
      />,
    )
    const link = screen.getByRole('link', { name: 'Read: My post' })
    expect(link).toHaveTextContent('Read')
  })

  it('renders a decorative underline bar for the underline scheme', () => {
    render(<MotionAction href="/blog/a" label="Read" scheme="underline" surface="light" />)
    const link = screen.getByRole('link', { name: 'Read' })
    const bar = link.querySelector('[data-motion-bar]')
    expect(bar).not.toBeNull()
    expect(bar).toHaveAttribute('aria-hidden', 'true')
    expect(bar).toHaveClass('origin-left')
  })

  it('renders a sweep fill layer for the sweep scheme', () => {
    render(<MotionAction href="/works" label="All works" scheme="sweep" surface="dark" />)
    const link = screen.getByRole('link', { name: 'All works' })
    const fill = link.querySelector('[data-motion-fill]')
    expect(fill).not.toBeNull()
    expect(fill).toHaveAttribute('aria-hidden', 'true')
    expect(link).toHaveClass('border-indigo-300')
  })

  it('renders an indigo-800 border on a light surface', () => {
    render(<MotionAction href="/works" label="All works" scheme="sweep" surface="light" />)
    expect(screen.getByRole('link', { name: 'All works' })).toHaveClass('border-indigo-800')
  })

  it('keeps the arrow decorative', () => {
    render(<MotionAction href="/works" label="All works" scheme="sweep" />)
    const arrow = screen.getByRole('link', { name: 'All works' }).querySelector('[data-motion-arrow]')
    expect(arrow).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders the vermilion sweep light, hidden from assistive tech', () => {
    render(<MotionAction href="/works" label="All works" scheme="sweep" />)
    const light = screen.getByRole('link', { name: 'All works' }).querySelector('[data-motion-light]')
    expect(light).not.toBeNull()
    expect(light).toHaveClass('action-hover-sweep')
    expect(light?.parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders the sweep light for the underline scheme too', () => {
    render(<MotionAction href="/blog/a" label="Read" scheme="underline" />)
    const light = screen.getByRole('link', { name: 'Read' }).querySelector('[data-motion-light]')
    expect(light).toHaveClass('action-hover-sweep')
  })
})
