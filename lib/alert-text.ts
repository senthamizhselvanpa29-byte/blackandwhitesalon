import { formatTime, type PublicBooking } from './model'

export const examples = {
  owner:
    'Raja Black & White received booking {{1}} for {{2}} on {{3}}. Review the request in the salon dashboard at https://blackandwhitesalon.vercel.app/admin',
  customer:
    'Raja Black & White has confirmed your appointment {{1}} for {{2}} on {{3}} at {{4}} IST. Please call +91 8098849050 if you need to change your visit.',
  tamil:
    'ராஜா பிளாக் & ஒயிட் சலூனில் உங்கள் முன்பதிவு {{1}} உறுதி செய்யப்பட்டது. சேவை {{2}}. தேதி {{3}}, நேரம் {{4}} IST. மாற்றங்களுக்கு +91 8098849050 என்ற எண்ணை அழைக்கவும்.',
}

export function templateValues(
  b: Pick<PublicBooking, 'ref' | 'items' | 'date' | 'time'>,
  owner: boolean,
) {
  const services = b.items.join(', ').replace(/\s+/g, ' ').trim().slice(0, 240)
  const values = [b.ref, services, b.date.split('-').reverse().join('/')]
  if (!owner) values.push(formatTime(b.time))
  return values
}

export function previewText(template: string, values: string[]) {
  return template.replace(/\{\{(\d+)\}\}/g, (_, index) => values[Number(index) - 1] ?? '')
}
