import { base, published } from '@/lib/site'
export default function robots() {
  return published
    ? {
        rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/ta/admin', '/api/salon'] },
        sitemap: base + '/sitemap.xml',
      }
    : { rules: { userAgent: '*', disallow: '/' } }
}
