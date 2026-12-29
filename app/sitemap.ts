import { base, published, url, eligible } from '@/lib/site'
import { pages } from '@/lib/model'
import { config } from '@/lib/store'
export const dynamic = 'force-dynamic'
export default async function sitemap() {
  if (!published) return []
  const c = await config()
  return Object.keys(pages)
    .filter((p) => p !== '/admin' && eligible(p, c))
    .flatMap((p) =>
      [false, true].map((ta) => ({
        url: base + url(p, ta),
        alternates: { languages: { en: base + p, ta: base + url(p, true) } },
      })),
    )
}
