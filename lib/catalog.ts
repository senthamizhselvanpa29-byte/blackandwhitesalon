import { groups, type Config, type Group, type Service } from './model'

// Owner settings take precedence. New options start without a price or duration.
const additions: [string, Group, string, string, string, string][] = [
  [
    'quiff',
    'haircut',
    'Quiff styling',
    'குவிஃப் ஸ்டைல்',
    'Lift at the front with a swept-back finish.',
    'முன்புற முடியை உயர்த்திப் பின்புறம் வாரும் ஸ்டைல்.',
  ],
  [
    'texture',
    'haircut',
    'Textured cut',
    'டெக்ஸ்ச்சர் ஹேர்கட்',
    'Defined layers on top with neatly tapered sides.',
    'மேலே அடுக்குகளுடன் பக்கவாட்டில் படிப்படியாகக் குறையும் வெட்டு.',
  ],
  [
    'design',
    'haircut',
    'Hair design & razor lines',
    'ஹேர் டிசைன் மற்றும் கோடுகள்',
    'Add a shaved line or a geometric pattern to your fade.',
    'ஃபேட் ஹேர்கட்டில் கோடுகள் அல்லது வடிவங்களைச் சேர்க்கலாம்.',
  ],
  [
    'mullet',
    'haircut',
    'Modern mullet',
    'மாடர்ன் மல்லெட்',
    'Keep the length at the back and taper around the ears.',
    'பின்புறம் நீளமாகவும் காதோரம் குறுகியதாகவும் வெட்டப்படும்.',
  ],
  [
    'trim',
    'beard',
    'Beard trim',
    'தாடி டிரிம்',
    'Even out the length while keeping your beard shape.',
    'தாடியின் வடிவத்தை மாற்றாமல் நீளத்தைச் சீராக்குதல்.',
  ],
  [
    'moustache',
    'beard',
    'Moustache styling',
    'மீசை அலங்காரம்',
    'Choose a close trim or a fuller, curled finish.',
    'மீசையைக் குறுக்கலாம் அல்லது அடர்த்தியாக முறுக்கி அமைக்கலாம்.',
  ],
  [
    'wash',
    'hair-treatment',
    'Hair wash & blow dry',
    'ஹேர் வாஷ் மற்றும் ப்ளோ ட்ரை',
    'A shampoo wash followed by a smooth or voluminous finish.',
    'ஷாம்பூவால் தலையை அலசி விரும்பும் பாணியில் உலர்த்துதல்.',
  ],
  [
    'spa',
    'hair-treatment',
    'Hair spa',
    'ஹேர் ஸ்பா',
    'Ask about conditioning and scalp care for your hair texture.',
    'உங்கள் முடிக்கு ஏற்ற கண்டிஷனிங் மற்றும் தலைப் பராமரிப்பு பற்றி விசாரிக்கவும்.',
  ],
  [
    'highlights',
    'hair-colouring',
    'Hair highlights',
    'ஹேர் ஹைலைட்ஸ்',
    'Choose a few subtle streaks or a bold contrast.',
    'மென்மையான அல்லது பளிச்சென்ற நிறக் கீற்றுகளைத் தேர்வு செய்யலாம்.',
  ],
  [
    'colour',
    'hair-colouring',
    'Hair colour',
    'முடிக்கு நிறமிடுதல்',
    'Discuss your shade, coverage and current hair colour.',
    'விரும்பும் நிறம், தற்போதைய நிறம் மற்றும் நிறமிடும் பகுதியைக் குறிப்பிடுங்கள்.',
  ],
  [
    'facial',
    'skin-care',
    'Facial & face mask',
    'ஃபேஷியல் மற்றும் ஃபேஸ் பேக்',
    'Ask about facial and mask options for your skin.',
    'உங்கள் சருமத்திற்கு ஏற்ற ஃபேஷியல் மற்றும் ஃபேஸ் பேக் பற்றி விசாரிக்கவும்.',
  ],
  [
    'cleanup',
    'skin-care',
    'Face clean-up',
    'முகச் சுத்தம்',
    'A cleansing session before an event or between facials.',
    'விழாவுக்கு முன் அல்லது ஃபேஷியல்களுக்கு இடையில் முகத்தைச் சுத்தம் செய்தல்.',
  ],
  [
    'wedding',
    'groom',
    'Groom hairstyling',
    'மணமகன் சிகை அலங்காரம்',
    'Plan your wedding hairstyle around your hair length and outfit.',
    'முடியின் நீளத்திற்கும் திருமண உடைக்கும் ஏற்ற சிகை அலங்காரம்.',
  ],
  [
    'bridal',
    'groom',
    'Bridal makeup',
    'மணமகள் மேக்கப்',
    'Request a bridal consultation. Share your ceremony time and ask about HD makeup, skin preparation and outfit colours.',
    'முகூர்த்த நேரத்தைக் குறிப்பிட்டு மணமகள் அலங்காரத்திற்கு ஆலோசனை கேளுங்கள். எச்.டி. மேக்கப், சருமப் பராமரிப்பு மற்றும் உடையின் நிறம் பற்றி பேசலாம்.',
  ],
  [
    'reception',
    'groom',
    'Reception makeup',
    'வரவேற்பு நிகழ்ச்சி மேக்கப்',
    'Share your reception time and the look you want for photos.',
    'வரவேற்பு நேரத்தையும் புகைப்படங்களுக்கு விரும்பும் தோற்றத்தையும் தெரிவிக்கவும்.',
  ],
]

// Upgrade a previous menu once. Persist the version with the next normal save so
// deleting or hiding an option in the dashboard remains effective.
export function expandMenu(c: Config, demo: boolean) {
  if ((c.menuVersion ?? 0) >= 2) return c
  for (const [id, group, name, ta, detail, tamil] of additions) {
    if (c.menuVersion === 1 && id !== 'bridal') continue
    if (c.services.length >= 150) break
    if (
      c.services.some((s) => s.id === id || s.name.toLowerCase() === name.toLowerCase() || s.ta === ta)
    )
      continue
    c.services.push({
      id,
      group,
      name,
      ta,
      detail,
      tamil,
      price: null,
      minutes: null,
      photo: '',
      visible: demo,
      package: false,
    })
  }
  c.menuVersion = 2
  return c
}

const aliases: Record<string, string> = {
  cut: 'hair cut hair style cutting வெட்டுதல் ஹேர்கட்',
  under: 'under cut',
  fade: 'lowfade taper',
  texture: 'layers textured crop',
  design: 'hair tattoo patterns',
  trim: 'trimming',
  moustache: 'mustache meesai',
  massage: 'head massage head oil மசாஜ்',
  wash: 'shampoo blowdry',
  colour: 'color dye colouring coloring',
  highlights: 'streaks colour color',
  cleanup: 'cleanup clean up face wash',
  facial: 'face pack facial',
  hd: 'marriage wedding make up',
  bridal: 'bride bridal marriage wedding hd makeup make up consultation மணப்பெண்',
  reception: 'wedding make up',
}
const normalize = (s: string) => s.toLowerCase().replace(/[-\s&.]+/g, '')
export function matchesService(s: Service, query: string) {
  const text = normalize(
    [s.name, s.ta, ...groups[s.group], s.detail, s.tamil, aliases[s.id] || ''].join(' '),
  )
  return query
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(normalize(word)))
}
