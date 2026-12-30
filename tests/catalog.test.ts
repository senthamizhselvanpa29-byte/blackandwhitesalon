import test from 'node:test'
import assert from 'node:assert/strict'
import { expandMenu, matchesService } from '../lib/catalog'
import { initial, settings, startAt } from '../lib/model'
import { reserve } from '../lib/schedule'

test('the bilingual demo menu supports requests for every new service', () => {
  const c = settings.parse(expandMenu(initial(), true))
  const date = '2030-01-07'
  assert.equal(c.services.length, 21)
  for (const s of c.services) {
    assert.ok(matchesService(s, s.name))
    assert.ok(matchesService(s, s.ta))
    const booking = reserve(
      c,
      [],
      {
        name: 'Demo',
        phone: '9000000000',
        staff: '',
        date,
        time: '',
        note: '',
        trap: '',
        lang: 'ta',
        ids: [s.id],
      },
      'test',
      'test',
      startAt(date, '07:00'),
    )
    assert.equal(booking.status, 'requested')
    assert.deepEqual(booking.items, [s.ta])
    assert.equal(booking.price, null)
  }
  const search = (q: string) => c.services.filter((s) => matchesService(s, q)).map((s) => s.id)
  assert.deepEqual(search(' HAIR   SPA '), ['spa'])
  assert.deepEqual(search('மீசை'), ['moustache'])
  assert.ok(search('hair color').includes('colour'))
  assert.ok(search('HD bridal makeup').includes('bridal'))
})

test('hosted additions start hidden and owner edits survive repeated loads', () => {
  const c = expandMenu(initial(), false)
  assert.equal(c.services.filter((s) => s.visible).length, 6)
  const spa = c.services.find((s) => s.id === 'spa')!
  spa.visible = true
  spa.name = 'Custom spa'
  c.services = c.services.filter((s) => s.id !== 'wash')
  const saved = settings.parse(c)
  assert.deepEqual(expandMenu(saved, false), c)
})
