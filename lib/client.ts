import { type PublicBooking as Booking, formatTime, money } from './model'
export async function api(op: string, values: object = {}) {
  const image = values instanceof File
  const res = await fetch('/api/salon', {
    method: 'POST',
    headers: { 'Content-Type': image ? 'application/octet-stream' : 'application/json' },
    body: image ? values : JSON.stringify({ op, ...values }),
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Please try again')
  return data
}
export function message(b: Booking, ta: boolean) {
  const t = (en: string, tm: string) => (ta ? tm : en)
  return [
    t('Hello Raja Black & White Salon,', 'வணக்கம் ராஜா பிளாக் & ஒயிட் சலூன்,'),
    t('I would like to book an appointment.', 'நான் முன்பதிவு செய்ய விரும்புகிறேன்.'),
    b.ref,
    b.name + ' · ' + b.phone,
    b.items.join(' + '),
    b.date + ' ' + (formatTime(b.time) || t('Time to arrange', 'நேரத்தைத் தெரிவிக்கவும்')),
    b.minutes ? b.minutes + ' min' : '',
    money(b.price, ta),
    b.note,
    t('Please confirm the time and price. Thank you.', 'நேரம் மற்றும் கட்டணத்தை உறுதி செய்யவும். நன்றி.'),
  ]
    .filter(Boolean)
    .join('\n')
}
export function calendar(b: Booking) {
  if (!b.time || !b.minutes) return
  const stamp = (v: number) =>
    new Date(v)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '')
  const start = Date.parse(b.date + 'T' + b.time + ':00+05:30')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Raja Salon//Booking//EN',
    'BEGIN:VEVENT',
    'UID:' + b.ref + '@rajasalon',
    'DTSTAMP:' + stamp(Date.now()),
    'DTSTART:' + stamp(start),
    'DTEND:' + stamp(start + b.minutes * 60000),
    'SUMMARY:Raja Black & White Salon ' + b.ref,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Salon appointment',
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  download(lines.join('\r\n'), b.ref + '.ics', 'text/calendar')
}
export function download(text: string, name: string, mime: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: mime }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
