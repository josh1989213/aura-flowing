import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'

import en from '@/messages/en.json'

import { Footer } from './Footer'

// Footer is an async server component: translate synchronously from the real
// English messages so the test asserts on shipped copy, not a stub.
vi.mock('next-intl/server', () => ({
  getTranslations: async () => {
    const lookup = (key: string) =>
      key.split('.').reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        en.footer,
      ) as string
    return (key: string, values?: Record<string, unknown>) =>
      lookup(key).replace(/\{(\w+)\}/g, (_, name: string) => String(values?.[name] ?? `{${name}}`))
  },
}))

// next-intl's navigation helper imports next/navigation through an ESM
// subpath Vitest cannot resolve; a plain anchor keeps the locale prefix
// visible in the href, which is what these assertions check.
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

// The locale switch reads the pathname and search params; the footer test
// does not care about it beyond it rendering.
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))

async function renderFooter() {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      {await Footer({ settings: null })}
    </NextIntlClientProvider>,
  )
}

describe('Footer', () => {
  it('links the legal pages from the footer, not the primary nav', async () => {
    await renderFooter()
    const legal = screen.getByRole('navigation', { name: 'Legal' })
    expect(
      Array.from(legal.querySelectorAll('a')).map((a) => [a.textContent, a.getAttribute('href')]),
    ).toEqual([
      ['Terms', '/terms'],
      ['Privacy', '/privacy'],
    ])
  })

  it('shows the copyright line without any settings', async () => {
    await renderFooter()
    expect(screen.getByText(`© ${new Date().getFullYear()} AURA FLOWING`)).toBeInTheDocument()
  })
})
