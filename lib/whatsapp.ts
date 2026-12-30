import { randomUUID } from 'node:crypto'
import { type AlertKind, type Booking, type BookingAlert } from './model'
import { templateValues } from './alert-text'

export function sender(env: NodeJS.ProcessEnv = process.env) {
  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  const token = env.WHATSAPP_ACCESS_TOKEN?.trim()
  // Explicitly confirmed by the salon website owner. Independent of the public chat link.
  const owner = env.WHATSAPP_OWNER_NUMBER?.trim() ?? '918098849050'
  const ready = !!token && !!phoneId && /^\d{5,30}$/.test(phoneId) && /^91[6-9]\d{9}$/.test(owner)
  const enabled = ready && env.WHATSAPP_ENABLED === 'true' && env.VERCEL_ENV === 'production'
  return { phoneId, token, owner, ready, enabled, tamil: env.WHATSAPP_TAMIL_ENABLED === 'true' }
}

export type Job = { ref: string; kind: AlertKind; id: string }
export function queueAlert(b: Booking, kind: AlertKind, enabled: boolean): Job | undefined {
  if (!enabled || (kind === 'customer' && (!b.whatsappConsent || b.status !== 'confirmed' || !b.time)))
    return
  const id = randomUUID()
  b.alerts = { ...b.alerts, [kind]: { id, state: 'queued', queuedAt: Date.now() } }
  return { ref: b.ref, kind, id }
}

export function validAlert(b: Booking, kind: AlertKind, now = Date.now()) {
  const notice = b.alerts?.[kind]
  if (!notice || now - notice.queuedAt > 10 * 60000) return false
  if (kind === 'customer') return b.status === 'confirmed' && !!b.whatsappConsent && !!b.time
  return b.status === 'requested' || (b.status === 'pending' && b.hold > now)
}

export function claimAlert(b: Booking, job: Job) {
  const notice = b.alerts?.[job.kind]
  if (
    b.ref !== job.ref ||
    !notice ||
    notice.id !== job.id ||
    notice.state !== 'queued' ||
    !validAlert(b, job.kind)
  )
    return false
  notice.state = 'sending'
  return true
}

type Outcome = Pick<BookingAlert, 'state' | 'errorCode'>
export async function deliver(
  b: Booking,
  kind: AlertKind,
  config = sender(),
  request: typeof fetch = fetch,
): Promise<Outcome> {
  if (!config.enabled || !validAlert(b, kind) || b.alerts?.[kind]?.state !== 'sending')
    return { state: 'failed' }
  const owner = kind === 'owner'
  const tamil = !owner && b.lang === 'ta' && config.tamil
  const payload = {
    messaging_product: 'whatsapp',
    to: owner ? config.owner : '91' + b.phone,
    type: 'template',
    template: {
      name: owner ? 'rbw_new_booking' : 'rbw_appointment_confirmed',
      language: { code: tamil ? 'ta' : 'en_US' },
      components: [
        { type: 'body', parameters: templateValues(b, owner).map((text) => ({ type: 'text', text })) },
      ],
    },
  }
  try {
    const response = await request('https://graph.facebook.com/v27.0/' + config.phoneId + '/messages', {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + config.token, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await response.json()
    if (response.ok && data?.messages?.[0]?.id) return { state: 'accepted' }
    if (!response.ok && data?.error && Number.isInteger(data.error.code))
      return { state: 'failed', errorCode: data.error.code }
  } catch {
    // A timeout can happen after acceptance. Never blindly send a second message.
  }
  return { state: 'unknown' }
}
