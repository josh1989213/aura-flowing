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
    ]
  },
}

export default withPayload(withNextIntl(nextConfig))
