import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Seal } from './Seal'

describe('Seal', () => {
  it('renders the AF letters inside the stamp', () => {
    const { container } = render(<Seal />)
    expect(container.querySelector('text')?.textContent).toBe('AF')
  })

  it('exposes an accessible name', () => {
    render(<Seal />)
    expect(screen.getByRole('img', { name: 'AURA FLOWING seal' })).toBeInTheDocument()
  })

  it('defaults to 44px and accepts the 52px signature size', () => {
    const { rerender } = render(<Seal />)
    const seal = screen.getByRole('img')
    expect(seal).toHaveAttribute('width', '44')
    expect(seal).toHaveAttribute('height', '44')
    expect(seal.tagName.toLowerCase()).toBe('svg')

    rerender(<Seal size={52} />)
    expect(screen.getByRole('img')).toHaveAttribute('width', '52')
    expect(screen.getByRole('img')).toHaveAttribute('height', '52')
  })

  it('is tilted like a real stamp', () => {
    render(<Seal />)
    expect(screen.getByRole('img')).toHaveStyle({ transform: 'rotate(-3deg)' })
  })

  it('gives each instance a unique filter id so several can share a page', () => {
    const { container } = render(
      <>
        <Seal />
        <Seal />
      </>,
    )
    const ids = Array.from(container.querySelectorAll('filter')).map((el) => el.id)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
  })
})
