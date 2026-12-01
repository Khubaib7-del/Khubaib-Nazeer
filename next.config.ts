import type { NextConfig } from 'next'

const immutable = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
const config: NextConfig = {
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  async headers() {
    return [
      { source: '/media/:asset*', headers: immutable },
      { source: '/vault/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
    ]
  },
}

export default config
