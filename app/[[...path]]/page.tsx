import { cache } from 'react'
import { notFound } from 'next/navigation'
import Script from 'next/script'
import { config, demo, local, secret } from '@/lib/store'
import { decode, base, published, url, eligible, name, schema } from '@/lib/site'
import { categories, routeFor, pages } from '@/lib/model'
import Site from '@/components/Site'
import Admin from '@/components/Admin'
import Intro from '@/components/Intro'
import { portfolio } from '@/lib/portfolio'
import { sender } from '@/lib/whatsapp'
export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ path?: string[] }> }
const load = cache(config)
export async function generateMetadata({ params }: Props) {
  const { p, ta } = decode((await params).path)
  if (!Object.hasOwn(pages, p)) return { title: '404' }
  const label = pages[p][+ta],
    title =
      (p === '/' ? (ta ? 'சிகை மற்றும் திருமண அலங்காரம்' : 'Haircuts, bridal & HD makeup') : label) +
      ' | ' +
      name +
      ' · ' +
      (ta ? 'நாகப்பட்டினம்' : 'Nagapattinam')
  const description = ta
    ? label + ' — ராஜா பிளாக் & ஒயிட் சலூன், வெளிப்பாளையம், நாகப்பட்டினம். சேவை விவரங்கள், நேரம் மற்றும் முன்பதிவு.'
    : label +
      ' at ' +
      name +
      ', Public Office Road, Velippalayam, Nagapattinam. Explore our work and request an appointment.'
  return {
    title,
    description,
    metadataBase: new URL(base),
    icons: { icon: '/logo.jpg' },
    robots: { index: published && p !== '/admin', follow: published && p !== '/admin' },
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
    alternates: { canonical: url(p, ta), languages: { 'en-IN': p, 'ta-IN': url(p, true) } },
    openGraph: {
      title,
      description,
      url: url(p, ta),
      images: ['/interior.webp'],
      locale: ta ? 'ta_IN' : 'en_IN',
      type: 'website',
    },
  }
}
export default async function Page({ params }: Props) {
  const { p, ta } = decode((await params).path)
  if (p === '/admin') {
    if (demo) notFound()
    if (local) secret()
    return <Admin local={local} />
  }
  const c = structuredClone(await load())
  if (!eligible(p, c)) notFound()
  c.services = c.services.filter((v) => v.visible)
  c.blocks = []
  const looks = portfolio(c)
  const g = categories.find((g) => routeFor(g) === p)
  const ga = published && process.env.GA_ID?.match(/^G-[A-Z0-9]+$/)?.[0]
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema(c, p, ta, g) }} />
      {p === '/' && <Intro ta={ta} />}
      <Site c={c} p={p} ta={ta} group={g} looks={looks} demo={demo} autoAlerts={sender().enabled} />
      {ga && p !== '/booking' && (
        <>
          <Script src={'https://www.googletagmanager.com/gtag/js?id=' + ga} />
          <Script id="ga">
            {'window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' +
              ga +
              '");'}
          </Script>
        </>
      )}
    </>
  )
}
