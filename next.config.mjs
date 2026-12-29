export default {
  poweredByHeader: false,
  devIndicators: false,
  outputFileTracingExcludes: { '/*': ['./.local/**', './.tools/**', './design/**', './.env*'] },
  serverExternalPackages: ['sharp'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value:
              "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; frame-src https://www.google.com https://www.instagram.com; img-src 'self' data: blob: https://*.google-analytics.com; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com" +
              (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
          },
        ],
      },
    ]
  },
}
