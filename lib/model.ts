import { z } from 'zod'
export const groups = {
  haircut: ['Haircuts & styling', 'முடி வெட்டுதல் மற்றும் அலங்காரம்'],
  beard: ['Beard & grooming', 'தாடி அலங்காரம்'],
  'hair-colouring': ['Hair colouring', 'முடிக்கு நிறமிடுதல்'],
  'hair-treatment': ['Hair care', 'முடி பராமரிப்பு'],
  'skin-care': ['Facial & skin care', 'முகம் மற்றும் சருமப் பராமரிப்பு'],
  groom: ['Wedding makeup', 'திருமண அலங்காரம்'],
} as const
export type Group = keyof typeof groups
export const categories = Object.keys(groups) as Group[]
export const routeFor = (g: Group) => (g === 'groom' ? '/groom-makeup' : '/services/' + g)
export const pages: Record<string, readonly string[]> = {
  '/': ['Home', 'முகப்பு'],
  '/about': ['About the salon', 'எங்களைப் பற்றி'],
  '/services': ['Services', 'சேவைகள்'],
  ...Object.fromEntries(categories.map((g) => [routeFor(g), groups[g]])),
  '/pricing': ['Pricing', 'விலைப் பட்டியல்'],
  '/gallery': ['Gallery', 'புகைப்படங்கள்'],
  '/reviews': ['Reviews', 'விமர்சனங்கள்'],
  '/booking': ['Book an appointment', 'முன்பதிவு செய்ய'],
  '/contact': ['Contact', 'தொடர்பு'],
  '/faq': ['Frequently asked questions', 'அடிக்கடி கேட்கப்படும் கேள்விகள்'],
  '/privacy-policy': ['Privacy policy', 'தனியுரிமைக் கொள்கை'],
  '/terms': ['Terms & cancellation', 'விதிமுறைகள் மற்றும் ரத்து செய்தல்'],
  '/admin': ['Salon manager', 'நிர்வாகம்'],
}
export const maps = 'https://www.google.com/maps?cid=17840528123972273185'
export const instagram = 'https://www.instagram.com/rajablackandwhite_salon/'
const label = z.string().trim().min(1).max(120),
  copy = z.string().trim().max(2400)
export const date = z.iso.date()
export const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)
const photo = z.string().regex(/^(|\/interior.webp|\/outside.webp|\/api\/photo\/[a-f0-9-]{36})$/)
export const serviceSchema = z.object({
  id,
  group: z.enum(categories),
  name: label,
  ta: label,
  detail: copy,
  tamil: copy,
  price: z.number().int().nonnegative().max(999999).nullable(),
  minutes: z.number().int().min(5).max(720).nullable(),
  photo,
  visible: z.boolean(),
  package: z.boolean(),
})
export type Service = z.infer<typeof serviceSchema> & { slides?: string[] }
const phone = z.string().regex(/^[6-9]\d{9}$/)
const shift = z
  .object({ from: clock, to: clock, closed: z.boolean() })
  .refine((v) => v.closed || v.from < v.to)
const staff = z
  .object({
    id,
    name: label,
    days: z.array(z.number().int().min(0).max(6)),
    from: clock,
    to: clock,
    skills: z.array(z.enum(categories)),
  })
  .refine((v) => v.from < v.to)
export const settings = z
  .object({
    phone,
    whatsapp: z.union([z.literal(''), phone]),
    address: copy.min(1),
    addressTa: copy.min(1),
    title: label,
    titleTa: label,
    tag: label,
    tagTa: label,
    about: copy,
    aboutTa: copy,
    banner: photo,
    hours: z.array(shift).length(7),
    holidays: z.array(date),
    staff: z.array(staff).max(40),
    chairs: z.number().int().min(0).max(40),
    step: z.number().int().min(5).max(120),
    notice: z.number().int().min(0).max(10080),
    blocks: z.array(
      z.object({ date, from: clock, to: clock, staff: z.string().max(64) }).refine((v) => v.from < v.to),
    ),
    services: z.array(serviceSchema).max(150),
    menuVersion: z.number().int().optional(),
    offer: copy,
    offerTa: copy,
    discount: z.number().int().min(0).max(100),
    until: z.union([date, z.literal('')]),
    gallery: z
      .array(
        z.object({
          photo: photo.min(1),
          caption: label,
          ta: label,
          group: z.enum(categories),
          after: photo,
        }),
      )
      .max(100),
    content: z.record(z.string().max(50), z.tuple([copy, copy])),
    approved: z.array(id),
  })
  .refine(
    (c) =>
      new Set(c.staff.map((s) => s.id)).size === c.staff.length &&
      new Set(c.services.map((s) => s.id)).size === c.services.length,
  )
export type Config = Omit<z.infer<typeof settings>, 'services'> & { services: Service[] }
export const requestSchema = z.object({
  name: label.min(2),
  phone,
  ids: z.array(id).min(1).max(20),
  date,
  time: z.union([clock, z.literal('')]),
  staff: z.string().max(64),
  note: z.string().trim().max(700),
  trap: z.literal(''),
  lang: z.enum(['en', 'ta']),
  whatsappConsent: z.boolean().optional(),
})
export type Input = z.infer<typeof requestSchema>
export type AlertKind = 'owner' | 'customer'
export type BookingAlert = {
  id: string
  queuedAt: number
  state: 'queued' | 'sending' | 'accepted' | 'failed' | 'unknown'
  errorCode?: number
}
export type Alerts = Partial<Record<AlertKind, BookingAlert>>
export type Booking = Omit<Input, 'trap'> & {
  alerts?: Alerts
  ref: string
  created: number
  updated: number
  hash: string
  price: number | null
  minutes: number | null
  items: string[]
  status: 'requested' | 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'expired'
  hold: number
  reminded: boolean
}
export type PublicBooking = Omit<Booking, 'hash' | 'alerts'>
export function initial(): Config {
  const s = (
    id: string,
    group: Group,
    name: string,
    ta: string,
    detail: string,
    tamil: string,
  ): Service => ({
    id,
    group,
    name,
    ta,
    detail,
    tamil,
    price: null,
    minutes: null,
    photo: '',
    visible: true,
    package: false,
  })
  return {
    phone: '8098849050',
    whatsapp: '',
    address: '317/6/2095, Public Office Road, Velippalayam, Nagapattinam, Tamil Nadu 611001',
    addressTa: '317/6/2095, பப்ளிக் ஆபீஸ் சாலை, வெளிப்பாளையம், நாகப்பட்டினம், தமிழ்நாடு 611001',
    title: 'Your style.',
    tag: 'Our signature.',
    titleTa: 'உங்கள் ஸ்டைல்.',
    tagTa: 'எங்கள் கைவண்ணம்.',
    about:
      'Find us on Public Office Road in Velippalayam. Bring a photo of the cut you have in mind or browse our work together, from the soft edge of a low fade to a swept-back wedding style.',
    aboutTa:
      'வெளிப்பாளையம் பப்ளிக் ஆபீஸ் சாலையில் எங்கள் சலூன் உள்ளது. உங்களுக்குப் பிடித்த சிகையலங்காரத்தின் படத்துடன் வாருங்கள். லோ ஃபேட் முதல் திருமண அலங்காரம் வரை எங்கள் படங்களிலிருந்தும் தேர்வு செய்யலாம்.',
    banner: '/interior.webp',
    hours: Array.from({ length: 7 }, (_, i) => ({
      from: i === 0 || i === 6 ? '08:00' : '09:00',
      to: '21:00',
      closed: false,
    })),
    holidays: [],
    staff: [],
    chairs: 0,
    step: 15,
    notice: 60,
    blocks: [],
    gallery: [],
    approved: [],
    offer: '',
    offerTa: '',
    discount: 0,
    until: '',
    content: {},
    services: [
      s(
        'cut',
        'haircut',
        'Haircut & styling',
        'முடி வெட்டுதல்',
        'Choose your length, shape and finish with your stylist.',
        'உங்களுக்குப் பிடித்த நீளம் மற்றும் வடிவத்தைத் தேர்வு செய்யுங்கள்.',
      ),
      s(
        'fade',
        'haircut',
        'Low fade',
        'லோ ஃபேட்',
        'A gradual blend that starts low around the ears and neckline.',
        'காதுகள் மற்றும் கழுத்தை ஒட்டி படிப்படியாகக் குறையும் ஹேர்கட்.',
      ),
      s(
        'under',
        'haircut',
        'Undercut',
        'அண்டர்கட்',
        'Short sides set off a longer top.',
        'பக்கங்களில் குறைவாகவும் மேலே நீளமாகவும் வெட்டப்படும் ஸ்டைல்.',
      ),
      s(
        'beard',
        'beard',
        'Beard shaping',
        'தாடி சீரமைப்பு',
        'Define your cheek line and neckline to suit your beard length.',
        'தாடியின் நீளத்திற்கு ஏற்றபடி கன்னம் மற்றும் கழுத்தின் ஓரங்களைச் சீரமைத்தல்.',
      ),
      s(
        'massage',
        'hair-treatment',
        'Scalp massage',
        'தலை மசாஜ்',
        'Ask about a scalp massage on its own or with a haircut.',
        'தனியாகவோ ஹேர்கட்டுடனோ தலை மசாஜ் பற்றி விசாரிக்கலாம்.',
      ),
      s(
        'hd',
        'groom',
        'HD groom makeup',
        'மணமகனுக்கான எச்.டி. மேக்கப்',
        'Share the event date, outfit and time you need to be ready. The salon will discuss your look and quote.',
        'நிகழ்ச்சி தேதி, உடை மற்றும் தயாராக வேண்டிய நேரத்தைக் குறிப்பிடுங்கள். அலங்காரமும் கட்டணமும் பேசி முடிவு செய்யப்படும்.',
      ),
    ],
  }
}
export const today = (ms = Date.now()) => new Date(ms + 19800000).toISOString().slice(0, 10)
export const day = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay()
export const minutes = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3))
export const formatTime = (t: string) =>
  t ? (+t.slice(0, 2) % 12 || 12) + t.slice(2) + (+t.slice(0, 2) < 12 ? ' AM' : ' PM') : ''
export const startAt = (d: string, t: string) => Date.parse(d + 'T' + t + ':00+05:30')
export const active = (c: Config, d = today()) => !!c.until && c.until >= d
export function estimate(list: Service[], c: Config, d: string) {
  const sum = (key: 'price' | 'minutes') =>
    !list.length || list.some((s) => s[key] === null) ? null : list.reduce((n, s) => n + s[key]!, 0)
  const price = sum('price')
  return {
    price: price === null ? null : Math.round((price * (100 - (active(c, d) ? c.discount : 0))) / 100),
    minutes: sum('minutes'),
  }
}
export function canSchedule(c: Config, list: Service[]) {
  return !!(
    c.chairs &&
    list.length &&
    list.every((s) => s.minutes) &&
    c.staff.some((p) => list.every((s) => p.skills.includes(s.group)))
  )
}
export const money = (value: number | null, ta = false) =>
  value === null ? (ta ? 'விசாரிக்கவும்' : 'Ask for price') : '₹' + value.toLocaleString('en-IN')
export const showGroup = (c: Config, g: Group) => c.services.some((s) => s.visible && s.group === g)
