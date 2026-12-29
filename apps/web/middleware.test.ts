import { describe, expect, it, vi } from 'vitest'

const intlMiddleware = vi.hoisted(() =>
  vi.fn((request: { nextUrl: URL }) => ({ handled: request.nextUrl.pathname })),
)

vi.mock('next-intl/middleware', () => ({
  default: () => intlMiddleware,
}))

import middleware from './middleware'

function request(path: string) {
  const url = new URL(`https://aura-flowing.com${path}`)
  return {
    nextUrl: Object.assign(url, { clone: () => new URL(url.toString()) }),
    cookies: { get: () => undefined },
  } as never
}

describe('retired page redirects', () => {
  it.each([
    ['/about', '/#maker'],
    ['/zh-TW/about', '/zh-TW#maker'],
    ['/contact', '/#cta'],
    ['/zh-TW/contact', '/zh-TW#cta'],
  ])('permanently redirects %s to %s', (from, to) => {
    const response = middleware(request(from))
    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe(`https://aura-flowing.com${to}`)
    expect(intlMiddleware).not.toHaveBeenCalled()
  })

  it('passes other paths through to intlMiddleware', () => {
    intlMiddleware.mockClear()
    middleware(request('/faq'))
    expect(intlMiddleware).toHaveBeenCalledTimes(1)
  })
})
