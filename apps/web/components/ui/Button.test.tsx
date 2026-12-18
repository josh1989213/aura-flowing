import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Button } from './Button'

describe('Button', () => {
  it('renders a button by default with the primary dark styles', () => {
    render(<Button>查看展示專案</Button>)
    const btn = screen.getByRole('button', { name: '查看展示專案' })
    expect(btn).toHaveAttribute('type', 'button')
    expect(btn.className).toContain('bg-indigo-800')
    expect(btn.className).toContain('text-ink-100')
    expect(btn.className).toContain('focus-visible:outline-indigo-300')
  })

  it('switches the focus ring on a light surface', () => {
    render(
      <Button variant="primary" surface="light">
        CTA
      </Button>
    )
    expect(screen.getByRole('button').className).toContain('focus-visible:outline-indigo-800')
  })

  it('uses an indigo border for the secondary dark button, never sumi-600', () => {
    render(
      <Button variant="secondary" surface="dark">
        More
      </Button>
    )
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('border-indigo-300')
    expect(btn.className).not.toContain('border-sumi-600')
  })

  it('renders an anchor when href is given, with the same styling', () => {
    render(
      <Button href="https://wa.me/123" variant="primary" surface="dark">
        WhatsApp
      </Button>
    )
    const link = screen.getByRole('link', { name: 'WhatsApp' })
    expect(link).toHaveAttribute('href', 'https://wa.me/123')
    expect(link.className).toContain('bg-indigo-800')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
