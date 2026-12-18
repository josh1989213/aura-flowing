import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { VerticalLabel } from './VerticalLabel'

describe('VerticalLabel', () => {
  it('renders the index and the text', () => {
    render(<VerticalLabel index="01" text="Selected Works" />)
    expect(screen.getByText('01')).toBeInTheDocument()
    expect(screen.getByText('Selected Works')).toBeInTheDocument()
  })

  it('colors the index with the indigo primary, not the label ink', () => {
    render(<VerticalLabel index="02" text="Capabilities" />)
    expect(screen.getByText('02').className).toContain('text-indigo-300')
  })

  it('goes vertical on desktop and stays horizontal on mobile', () => {
    const { container } = render(<VerticalLabel index="03" text="Process" />)
    const label = container.querySelector('.vertical-label')
    expect(label?.className).toContain('md:[writing-mode:vertical-rl]')
    expect(label?.className).not.toMatch(/(^|\s)\[writing-mode:vertical-rl\]/)
  })
})
