import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FilterBar } from './FilterBar'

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

  it('applies the selected styling only to the active chip', () => {
    render(<FilterBar options={OPTIONS} selected="coffee" basePath="/works" />)
    expect(screen.getByRole('link', { name: 'Coffee' }).className).toContain('bg-indigo-800')
    expect(screen.getByRole('link', { name: 'All' }).className).not.toContain('bg-indigo-800')
  })
})
