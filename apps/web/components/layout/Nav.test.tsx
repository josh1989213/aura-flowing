import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'

import en from '@/messages/en.json'

import { Nav } from './Nav'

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
    expect(screen.getByRole('link', { name: 'AURA FLOWING home' })).toHaveAttribute('href', '/')

    const primary = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(primary).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/works',
      '/blog',
      '/about',
      '/contact',
    ])
  })

  it('points the WhatsApp call to action at the provided target', () => {
    renderNav({ whatsappHref: 'https://wa.me/886900000000' })
    const links = screen.getAllByRole('link', { name: 'WhatsApp' })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', 'https://wa.me/886900000000')
  })

  it('falls back to the contact page when no number is configured', () => {
    renderNav()
    expect(screen.getAllByRole('link', { name: 'WhatsApp' })[0]).toHaveAttribute(
      'href',
      '/contact',
    )
  })

  it('keeps the blur on the floating nav layer only', () => {
    const { container } = renderNav()
    const header = container.querySelector('header')
    expect(header?.className).toContain('nav-shell')
    expect(header?.className).toContain('z-[var(--z-nav)]')
  })
})
