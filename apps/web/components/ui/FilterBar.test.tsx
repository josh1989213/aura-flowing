import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FilterBar } from './FilterBar'

// next-intl's navigation helper imports next/navigation through an ESM
// subpath that Vitest cannot resolve; a Link that renders a plain anchor is
// all this test needs. The locale prefix itself is next-intl's job, covered
// by the LocaleSwitch tests, not here.
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

const OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'saas', label: 'SaaS' },
  { value: 'coffee', label: 'Coffee' },
]

describe('FilterBar', () => {
  it('marks the selected option as current', () => {
    render(<FilterBar options={OPTIONS} selected="saas" basePath="/works" />)
    const current = screen.getByRole('link', { name: 'SaaS' })
    expect(current).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'Coffee' })).not.toHaveAttribute('aria-current')
  })

  it('links "All" to the bare path and industries to the query string', () => {
    render(<FilterBar options={OPTIONS} selected={null} basePath="/works" />)
    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('href', '/works')
    expect(screen.getByRole('link', { name: 'SaaS' })).toHaveAttribute(
      'href',
      '/works?industry=saas',
    )
  })

  it('uses the param prop for the query string', () => {
    render(<FilterBar options={OPTIONS} selected={null} basePath="/inspiration" param="stack" />)
    expect(screen.getByRole('link', { name: 'Coffee' })).toHaveAttribute(
      'href',
      '/inspiration?stack=coffee',
    )
  })

  it('applies the selected styling only to the active chip', () => {
    render(<FilterBar options={OPTIONS} selected="coffee" basePath="/works" />)
    expect(screen.getByRole('link', { name: 'Coffee' }).className).toContain('bg-indigo-800')
    expect(screen.getByRole('link', { name: 'All' }).className).not.toContain('bg-indigo-800')
  })
})
