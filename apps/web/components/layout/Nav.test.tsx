import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'

import en from '@/messages/en.json'

import { Nav } from './Nav'

// jsdom has no matchMedia. Reporting `reduce` keeps the menu's open/close
// synchronous (no GSAP exit tween), which is what these tests assert on;
// the tween itself is verified visually, not with mocks (041-tdd.mdc)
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

// useSearchParams / usePathname need a router; the switch only reads them.
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}))

// next-intl's navigation helper imports next/navigation through an ESM
// subpath that Vitest cannot resolve; a Link that renders a plain anchor is
// all this test needs.
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}))

function renderNav(props: Parameters<typeof Nav>[0] = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Nav {...props} />
    </NextIntlClientProvider>,
  )
}

describe('Nav', () => {
  it('shows the seal, the wordmark and every primary route', () => {
    renderNav()
    expect(screen.getByRole('img', { name: 'AURA FLOWING seal' })).toBeInTheDocument()
    const home = screen.getByRole('link', { name: 'AURA FLOWING home' })
    expect(home).toHaveAttribute('href', '/')
    // The wordmark spells out both halves of the name, not just "AURA".
    expect(home).toHaveTextContent('AURA FLOWING')

    const primary = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(primary).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/works',
      '/inspiration',
      '/blog',
      '/faq',
      '/#maker',
      '/#cta',
    ])
  })

  it('points the WhatsApp call to action at the provided target', () => {
    renderNav({ whatsappHref: 'https://wa.me/886900000000' })
    const links = screen.getAllByRole('link', { name: 'WhatsApp' })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', 'https://wa.me/886900000000')
  })

  it('falls back to the home CTA when no number is configured', () => {
    renderNav()
    expect(screen.getAllByRole('link', { name: 'WhatsApp' })[0]).toHaveAttribute(
      'href',
      '/#cta',
    )
  })

  it('keeps the blur on the floating nav layer only', () => {
    const { container } = renderNav()
    const header = container.querySelector('header')
    expect(header?.className).toContain('nav-shell')
    expect(header?.className).toContain('z-[var(--z-nav)]')
  })

  describe('mobile menu', () => {
    const trigger = () => screen.getByRole('button', { name: 'Menu' })

    it('opens on the trigger and reports its state', async () => {
      renderNav()
      expect(trigger()).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      fireEvent.click(trigger())

      await waitFor(() => expect(trigger()).toHaveAttribute('aria-expanded', 'true'))
      expect(trigger()).toHaveAttribute('aria-controls', 'mobile-menu')
      expect(screen.getByRole('dialog')).toHaveAttribute('id', 'mobile-menu')
    })

    // The header has a backdrop-filter, which makes it the containing block
    // for position: fixed descendants. The panel must be portalled out of it,
    // or it collapses into the 64px header strip and overlaps the page.
    it('portals the panel to the body, outside the blurred header', async () => {
      const { container } = renderNav()
      fireEvent.click(trigger())
      await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())

      const panel = screen.getByRole('dialog')
      expect(container.querySelector('header')?.contains(panel)).toBe(false)
      expect(document.body.contains(panel)).toBe(true)
    })

    it('closes when a menu link is chosen', async () => {
      renderNav()
      fireEvent.click(trigger())
      const panel = await screen.findByRole('dialog')
      // The label lives inside the overflow-hidden mask wrapper; its
      // accessible name must still resolve to the visible text.
      const work = within(panel).getAllByRole('link', { name: /Work/ })[0]
      expect(work.querySelector('[data-menu-item]')).not.toBeNull()
      fireEvent.click(work)
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('closes on Escape and returns focus to the trigger', async () => {
      renderNav()
      fireEvent.click(trigger())
      await screen.findByRole('dialog')

      fireEvent.keyDown(document, { key: 'Escape' })

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(trigger()).toHaveFocus()
    })
  })
})
