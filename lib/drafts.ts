import type { Service } from './model'

// Suggestions supplied in the brief. Only the owner can add and approve them.
const proposals = [
  [
    'Basic Groom',
    'அடிப்படை மணமகன் அலங்காரம்',
    'Haircut, beard styling, face cleanup and hairstyling',
    'முடி வெட்டுதல், தாடி அலங்காரம், முகச் சுத்தம் மற்றும் சிகை அலங்காரம்',
  ],
  [
    'Classic Groom',
    'கிளாசிக் மணமகன் அலங்காரம்',
    'Facial, de-tan, haircut, beard grooming and natural makeup',
    'ஃபேஷியல், டீ-டேன், முடி வெட்டுதல், தாடி பராமரிப்பு மற்றும் இயற்கையான ஒப்பனை',
  ],
  [
    'Premium Groom',
    'பிரீமியம் மணமகன் அலங்காரம்',
    'HD makeup, facial, hairstyling, beard styling and skin preparation',
    'எச்.டி. ஒப்பனை, ஃபேஷியல், சிகை மற்றும் தாடி அலங்காரம், சருமத் தயாரிப்பு',
  ],
  [
    'Royal Groom',
    'ராயல் மணமகன் அலங்காரம்',
    'Advanced makeup, premium grooming, wedding styling and touch-up',
    'சிறப்பு ஒப்பனை, உயர்தரப் பராமரிப்பு, திருமண அலங்காரம் மற்றும் ஒப்பனைத் திருத்தம்',
  ],
  [
    'Engagement Package',
    'நிச்சயதார்த்தத் தொகுப்பு',
    'Natural makeup, hairstyle and beard styling',
    'இயற்கையான ஒப்பனை, சிகை மற்றும் தாடி அலங்காரம்',
  ],
  [
    'Reception Package',
    'வரவேற்பு நிகழ்ச்சித் தொகுப்பு',
    'HD makeup, hairstyle and finishing touches',
    'எச்.டி. ஒப்பனை, சிகை அலங்காரம் மற்றும் இறுதித் திருத்தங்கள்',
  ],
  [
    'Complete Wedding Package',
    'முழுத் திருமணத் தொகுப்பு',
    'Grooming for the engagement, wedding and reception',
    'நிச்சயதார்த்தம், திருமணம் மற்றும் வரவேற்பு நிகழ்ச்சிகளுக்கான அலங்காரம்',
  ],
]
export function drafts(): Service[] {
  return proposals.map(([name, ta, detail, tamil]) => ({
    id: crypto.randomUUID(),
    group: 'groom',
    name,
    ta,
    detail,
    tamil,
    visible: false,
    package: true,
    price: null,
    minutes: null,
    photo: '',
  }))
}
