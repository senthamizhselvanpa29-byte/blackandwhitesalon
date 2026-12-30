import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, startAt } from '../lib/model'
import { reserve, clean } from '../lib/schedule'
import { sender, queueAlert, claimAlert, deliver } from '../lib/whatsapp'
import { previewText, examples, templateValues } from '../lib/alert-text'

const env = {
  NODE_ENV: 'test' as const,
  WHATSAPP_PHONE_NUMBER_ID: '123456789',
  WHATSAPP_ACCESS_TOKEN: 'mock-token',
  WHATSAPP_ENABLED: 'true',
  VERCEL_ENV: 'production',
  WHATSAPP_OWNER_NUMBER: '919000000001',
}
const config = sender(env)
function booking(confirmed = false, consent = true) {
  const date = '2030-01-07'
  return reserve(
    initial(),
    [],
    {
      name: 'Private customer',
      phone: '9000000000',
      ids: ['cut'],
      date,
      time: confirmed ? '11:30' : '',
      staff: '',
      note: 'Private note',
      trap: '',
      lang: 'en',
      whatsappConsent: consent,
    },
    'RBW-TEST',
    'private tracking secret',
    startAt(date, '07:00'),
    confirmed,
    60,
  )
}
test('no messaging without explicit activation, production and credentials', () => {
  for (const overrides of [
    { WHATSAPP_PHONE_NUMBER_ID: '' },
    { WHATSAPP_ACCESS_TOKEN: '' },
    { WHATSAPP_OWNER_NUMBER: 'invalid' },
    { WHATSAPP_ENABLED: '' },
    { VERCEL_ENV: 'preview' },
  ]) {
    const cfg = sender({ ...env, ...overrides })
    assert.equal(cfg.enabled, false)
    assert.equal(queueAlert(booking(), 'owner', cfg.enabled), undefined)
  }
})
test('owner request uses a single claim and no personal notes, contact details or tracking secret', async () => {
  const b = booking(false, false)
  const job = queueAlert(b, 'owner', config.enabled)!
  assert.ok(claimAlert(b, job))
  assert.equal(claimAlert(b, job), false)
  assert(!('alerts' in clean(b)))
  const result = await deliver(b, 'owner', config, async (url, init) => {
    assert.equal(url, 'https://graph.facebook.com/v27.0/123456789/messages')
    const raw = String(init?.body)
    for (const detail of [b.name, b.phone, b.note, b.hash]) assert(!raw.includes(detail))
    const body = JSON.parse(raw)
    assert.equal(body.to, env.WHATSAPP_OWNER_NUMBER)
    assert.equal(body.template.name, 'rbw_new_booking')
    assert.deepEqual(
      body.template.components[0].parameters.map((p: { text: string }) => p.text),
      ['RBW-TEST', 'Haircut & styling', '07/01/2030'],
    )
    return Response.json({ messages: [{ id: 'wamid.test' }] })
  })
  assert.equal(result.state, 'accepted')
})
test('customer confirmation requires consent and a confirmed time and uses the customer number', async () => {
  assert.equal(queueAlert(booking(true, false), 'customer', true), undefined)
  assert.equal(queueAlert(booking(false, true), 'customer', true), undefined)
  const b = booking(true)
  b.lang = 'ta'
  const job = queueAlert(b, 'customer', true)!
  assert.ok(claimAlert(b, job))
  const result = await deliver(b, 'customer', { ...config, tamil: true }, async (_, init) => {
    const body = JSON.parse(String(init?.body))
    assert.equal(body.to, '919000000000')
    assert.equal(body.template.language.code, 'ta')
    assert.equal(body.template.name, 'rbw_appointment_confirmed')
    assert.equal(body.template.components[0].parameters[3].text, '11:30 AM')
    return Response.json({ messages: [{ id: 'wamid.example' }] })
  })
  assert.equal(result.state, 'accepted')
  assert.ok(previewText(examples.customer, templateValues(b, false)).includes('11:30 AM IST'))
})
test('cancelled, expired, replaced and opted-out confirmations are skipped', () => {
  const b = booking(true)
  const first = queueAlert(b, 'customer', true)!
  const second = queueAlert(b, 'customer', true)!
  assert.equal(claimAlert(b, first), false)
  b.whatsappConsent = false
  assert.equal(claimAlert(b, second), false)
  b.whatsappConsent = true
  b.status = 'cancelled'
  assert.equal(claimAlert(b, second), false)
  b.status = 'confirmed'
  b.alerts!.customer!.queuedAt = 0
  assert.equal(claimAlert(b, second), false)
})
test('provider rejection or uncertain delivery never changes appointment status or exposes the response', async () => {
  const b = booking(true)
  const job = queueAlert(b, 'customer', true)!
  assert.ok(claimAlert(b, job))
  assert.deepEqual(
    await deliver(b, 'customer', config, async () =>
      Response.json({ error: { code: 132001, message: 'private' } }, { status: 400 }),
    ),
    { state: 'failed', errorCode: 132001 },
  )
  assert.deepEqual(
    await deliver(b, 'customer', config, async () => {
      throw new Error('timeout')
    }),
    { state: 'unknown' },
  )
  assert.equal(b.status, 'confirmed')
})
