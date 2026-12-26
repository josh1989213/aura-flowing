import createNextIntlPlugin from 'next-intl/plugin'

import { withPayload } from '@payloadcms/next/withPayload'
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'

initOpenNextCloudflareForDev()

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['sharp', 'pino', 'pino-pretty'],
  async redirects() {
    return [
      {
        source: '/works/aura-portfolio',
        destination: '/works/aura-flowing',
        permanent: true,
      },
      {
        source: '/:locale/works/aura-portfolio',
        destination: '/:locale/works/aura-flowing',
        permanent: true,
      },
      // Local `next dev` (trailingSlash: false) strips the slash from
      // `/demos/<slug>/` and then 404s on the directory. In production,
      // Cloudflare Static Assets serves `/demos/<slug>/` with 200 before the
      // Worker runs, so this redirect only affects local development.
      {
        source: '/demos/:slug',
        destination: '/demos/:slug/index.html',
        permanent: false,
      },
    ]
  },
}

export default withPayload(withNextIntl(nextConfig))
