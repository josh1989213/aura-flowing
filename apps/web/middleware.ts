import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'

import { routing } from './i18n/routing'

const intlMiddleware = createMiddleware(routing)

/**
 * Locale middleware (decideLogs/07-i18n-routing.md).
 *
 * - `/en/*` is permanently redirected (308) to the unprefixed path, so both
 *   URL sets never compete for SEO weight.
 * - `/` honours a NEXT_LOCALE cookie, but only that one path (A+C decision,
 *   2026-12-18). Deeper unprefixed paths always stay English, and the cookie
 *   is only ever written from the consent banner or the locale switch, so a
 *   first-time visitor lands on English regardless of Accept-Language.
 * - Everything else goes through next-intl for prefix normalization. Its own
 *   detection and cookie writing are disabled in i18n/routing.ts.
 *
 * Payload admin and the REST API are excluded by the matcher below.
 */
export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url, 308)
  }

  if (pathname === '/') {
    const preferred = request.cookies.get('NEXT_LOCALE')?.value
    if (preferred === 'zh-TW') {
      const url = request.nextUrl.clone()
      url.pathname = '/zh-TW'
      return NextResponse.redirect(url, 307)
    }
  }

  return intlMiddleware(request)
}

export const config = {
  matcher: ['/((?!api|admin|_next|_vercel|demos|.*\\..*).*)'],
}
