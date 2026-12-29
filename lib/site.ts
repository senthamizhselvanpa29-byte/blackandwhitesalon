import { type Config, type Group, categories, routeFor, showGroup, pages, formatTime } from './model'
export const name = 'Raja Black & White Salon & Spa'
export const base = (
  process.env.SITE_URL || 'https://' + (process.env.VERCEL_URL || 'localhost:3000')
).replace(/\/$/, '')
export const published = process.env.PUBLISHED === 'true' && !!process.env.SITE_URL
export const url = (p: string, ta: boolean) => (ta ? '/ta' : '') + (p === '/' && ta ? '' : p)
export const decode = (path: string[] = []) => ({
  ta: path[0] === 'ta',
  p: '/' + path.slice(path[0] === 'ta' ? 1 : 0).join('/'),
})
export function eligible(p: string, c: Config) {
  const g = categories.find((g) => routeFor(g) === p)
  return !!Object.hasOwn(pages, p) && (!g || showGroup(c, g))
}
export function faq(c: Config, ta: boolean) {
  const t = (a: string, b: string) => (ta ? b : a)
  return [
    [t('Where is the salon?', 'சலூன் எங்கே உள்ளது?'), ta ? c.addressTa : c.address],
    [
      t('When are you open?', 'எப்போது திறந்திருக்கும்?'),
      c.hours
        .map(
          (h, i) =>
            t(
              ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
              ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'][i],
            ) +
            ' ' +
            (h.closed ? t('Closed', 'விடுமுறை') : formatTime(h.from) + ' – ' + formatTime(h.to)),
        )
        .join(' · '),
    ],
    [
      t('How do I book?', 'முன்பதிவு செய்வது எப்படி?'),
      t(
        'Choose a service and date, then send a request. Your appointment is set only when the salon confirms it.',
        'சேவையையும் தேதியையும் தேர்வு செய்து கோரிக்கை அனுப்பவும். சலூன் உறுதி செய்த பிறகே முன்பதிவு செல்லுபடியாகும்.',
      ),
    ],
    [
      t('How much will my visit cost?', 'கட்டணம் எவ்வளவு?'),
      t(
        'Check Pricing for estimates. Call +91 ' + c.phone + ' for services marked “Ask for price”.',
        'மதிப்பீட்டிற்கு விலைப் பட்டியலைப் பார்க்கவும். மற்ற கட்டணங்களுக்கு +91 ' + c.phone + ' என்ற எண்ணை அழைக்கவும்.',
      ),
    ],
    ...(showGroup(c, 'groom')
      ? [
          [
            t('What should I share for groom makeup?', 'மணமகன் அலங்காரத்திற்கு என்ன தகவல் தேவை?'),
            t(
              'Tell us your function date, the time you need to be ready and your preferred look. Ask the salon about trials and venue availability.',
              'நிகழ்ச்சி தேதி, தயாராக வேண்டிய நேரம், விரும்பும் தோற்றம் ஆகியவற்றைக் குறிப்பிடவும். ஒத்திகை மற்றும் இடம் தொடர்பாக விசாரிக்கவும்.',
            ),
          ],
        ]
      : []),
    [
      t('How do I change my appointment?', 'முன்பதிவை மாற்றுவது எப்படி?'),
      t(
        'Use your private booking link to request a new date or cancel. You can also call with your reference.',
        'தனிப்பட்ட இணைப்பில் தேதி மாற்றம் அல்லது ரத்து செய்யலாம். பதிவு எண்ணுடன் எங்களை அழைக்கலாம்.',
      ),
    ],
  ]
}
export function schema(c: Config, p: string, ta: boolean, g?: Group) {
  const here = base + url(p, ta)
  const salon = {
    '@type': 'HairSalon',
    '@id': base + '/#salon',
    name,
    url: base,
    telephone: '+91' + c.phone,
    address: c.address,
    geo: { '@type': 'GeoCoordinates', latitude: 10.7758713, longitude: 79.8406453 },
    image: base + c.banner,
    openingHoursSpecification: c.hours.flatMap((h, i) =>
      h.closed
        ? []
        : [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
                i
              ],
              opens: h.from,
              closes: h.to,
            },
          ],
    ),
  }
  const graph: object[] = [
    salon,
    { '@type': 'WebSite', '@id': base + '/#site', name, url: base, inLanguage: ['en-IN', 'ta-IN'] },
  ]
  if (p !== '/')
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: ['/', p].map((x, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: pages[x][+ta],
        item: base + url(x, ta),
      })),
    })
  if (p === '/faq')
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faq(c, ta).map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    })
  if (p === '/gallery')
    graph.push(
      ...c.gallery.map((i) => ({
        '@type': 'ImageObject',
        contentUrl: base + i.photo,
        caption: ta ? i.ta : i.caption,
      })),
    )
  if (g || p === '/pricing')
    graph.push(
      ...c.services
        .filter((s) => !g || s.group === g)
        .map((s) => ({
          '@type': 'Service',
          name: ta ? s.ta : s.name,
          provider: { '@id': salon['@id'] },
          url: here,
          ...(s.price !== null
            ? { offers: { '@type': 'Offer', price: s.price, priceCurrency: 'INR' } }
            : {}),
        })),
    )
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}
