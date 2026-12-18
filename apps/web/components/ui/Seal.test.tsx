import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Seal } from './Seal'

describe('Seal', () => {
  it('renders both stacked letters and hides them from assistive tech', () => {
    const { container } = render(<Seal />)
    const letters = container.querySelectorAll('span[aria-hidden="true"]')
    expect(Array.from(letters).map((el) => el.textContent)).toEqual(['A', 'F'])
  })

  it('exposes an accessible name', () => {
    render(<Seal />)
    expect(screen.getByRole('img', { name: 'AURA FLOWING seal' })).toBeInTheDocument()
  })

  it('defaults to 44px and accepts the 52px signature size', () => {
    const { rerender } = render(<Seal />)
    const seal = screen.getByRole('img')
    expect(seal).toHaveStyle({ width: '44px', height: '44px' })
    expect(seal.className).toContain('seal')
    expect(seal.className).toContain('bg-vermilion')

    rerender(<Seal size={52} />)
    expect(screen.getByRole('img')).toHaveStyle({ width: '52px', height: '52px' })
  })

  it('is tilted like a real stamp', () => {
    render(<Seal />)
    expect(screen.getByRole('img')).toHaveStyle({ transform: 'rotate(-3deg)' })
  })
})
