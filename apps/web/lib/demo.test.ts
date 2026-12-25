import { describe, expect, it } from 'vitest'

import { demoAction, isDemoReady } from './demo'

describe('isDemoReady', () => {
  it('is ready when an embedded demo has a demoSlug', () => {
    expect(isDemoReady({ demoKind: 'embedded', demoSlug: 'architecture-studio' })).toBe(true)
  })

  it('is not ready when demoSlug is missing', () => {
    expect(isDemoReady({ demoKind: 'embedded', demoSlug: undefined })).toBe(false)
    expect(isDemoReady({ demoKind: 'embedded', demoSlug: null })).toBe(false)
  })

  it('treats a blank demoSlug as not ready', () => {
    expect(isDemoReady({ demoKind: 'embedded', demoSlug: '   ' })).toBe(false)
    expect(isDemoReady({ demoKind: 'embedded', demoSlug: '' })).toBe(false)
  })

  it('is never ready for the site kind, even if a slug leaks in', () => {
    expect(isDemoReady({ demoKind: 'site', demoSlug: 'aura-flowing' })).toBe(false)
  })
})

describe('demoAction', () => {
  it('sends the site kind to the portfolio itself', () => {
    expect(demoAction({ demoKind: 'site', demoSlug: null })).toBe('site')
    expect(demoAction({ demoKind: 'site', demoSlug: 'aura-flowing' })).toBe('site')
  })

  it('is ready for an embedded demo with a demoSlug', () => {
    expect(demoAction({ demoKind: 'embedded', demoSlug: 'architecture-studio' })).toBe('ready')
  })

  it('is coming soon for an embedded demo without a demoSlug', () => {
    expect(demoAction({ demoKind: 'embedded', demoSlug: null })).toBe('comingSoon')
    expect(demoAction({ demoKind: 'embedded', demoSlug: '   ' })).toBe('comingSoon')
  })
})
