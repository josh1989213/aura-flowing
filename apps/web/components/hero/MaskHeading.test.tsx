import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MaskHeading } from './MaskHeading'

/**
 * Query-aware matchMedia stub: the reduced-motion hook asks for
 * `prefers-reduced-motion: reduce` (false here) and gsap.matchMedia asks for
 * the two width branches. jsdom has no matchMedia at all.
 */
function stubMatchMedia(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query)
    const max = /max-width:\s*(\d+)px/.exec(query)
    const matches = !query.includes('prefers-reduced-motion')
      ? (min ? width >= Number(min[1]) : true) && (max ? width <= Number(max[1]) : true)
      : false
    return {
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }
  })
}

afterEach(() => vi.unstubAllGlobals())

/**
 * Structure only: the reveal itself is motion, which AGENTS 7.3 keeps out of
 * unit tests. These assert the accessible name and the per-unit masks that
 * the tween targets.
 */
describe('MaskHeading', () => {
  it('exposes the full heading once through aria-label', () => {
    stubMatchMedia(1440)
    render(<MaskHeading text="墨、藍、流、間、滲" />)
    expect(screen.getByRole('heading', { name: '墨、藍、流、間、滲' })).toBeInTheDocument()
  })

  it('masks each Chinese character and keeps punctuation with the previous one', () => {
    stubMatchMedia(1440)
    const { container } = render(<MaskHeading text="間、滲。" />)
    const units = Array.from(container.querySelectorAll('[data-mask-unit]'))
    expect(units.map((u) => u.textContent)).toEqual(['間、', '滲。'])
  })

  it('hides the split spans from assistive tech', () => {
    stubMatchMedia(375)
    const { container } = render(<MaskHeading text="墨 藍" />)
    for (const span of container.querySelectorAll('h1 > span')) {
      expect(span).toHaveAttribute('aria-hidden', 'true')
    }
  })
})
