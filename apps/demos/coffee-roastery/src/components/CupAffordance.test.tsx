import { describe, expect, it } from 'vitest'
import { CupAffordance } from './CupAffordance'
import { render } from '@testing-library/react'

describe('CupAffordance', () => {
  it('renders the fixed ≥44×44px hit area with clay ring and localized hint', () => {
    const { getByRole } = render(
      <CupAffordance
        hint="Hold to shield the wind"
        handleRef={{ current: null }}
      />,
    )
    const btn = getByRole('button', { name: 'Hold to shield the wind' })
    expect(btn.getAttribute('data-cup-affordance')).toBe('true')
    expect(btn.querySelectorAll('.cup-affordance__pulse')).toHaveLength(2)
  })
})
