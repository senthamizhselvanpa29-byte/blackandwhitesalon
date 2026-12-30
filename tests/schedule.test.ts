import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, settings, estimate, startAt, type Input } from '../lib/model'
import { availability, reserve, expire } from '../lib/schedule'
const date = '2030-01-07',
  now = startAt(date, '07:00')
const input: Input = {
  date,
  time: '10:00',
  name: 'Demo',
  phone: '9000000000',
  ids: ['cut', 'beard'],
  staff: '',
  note: '',
  trap: '',
  lang: 'en',
}
function fixture() {
  const c = initial()
  c.chairs = 1
  c.staff = ['A', 'B'].map((id) => ({
    id,
    name: id,
    days: [1],
    from: '09:00',
    to: '19:00',
    skills: ['haircut', 'beard'],
  }))
  c.services.forEach((s) => {
    s.price = 100
    s.minutes = s.group === 'beard' ? 15 : 30
  })
  return settings.parse(c)
}
test('verified details only and a request without a time', () => {
  const c = settings.parse(initial())
  assert.equal(c.whatsapp, '')
  const r = reserve(c, [], { ...input, time: '' }, 'a', 'x', now)
  assert.equal(r.status, 'requested')
  assert.equal(r.price, null)
  assert.throws(() => reserve(c, [], input, 'b', 'x', now))
})
test('multiple services and an expiring discount', () => {
  const c = fixture()
  c.discount = 10
  c.until = date
  assert.deepEqual(estimate(c.services.slice(0, 2), c, date), { price: 180, minutes: 60 })
  assert.equal(estimate(c.services.slice(0, 2), c, '2030-01-08').price, 200)
})
test('overlapping holds block the chair and expire after 15 minutes', () => {
  const c = fixture(),
    r = reserve(c, [], input, 'a', 'x', now)
  assert.equal(r.minutes, 45)
  const slots = availability(c, [r], input.ids, date, '', now).slots
  assert.equal(slots['09:30'], undefined)
  assert.equal(slots['10:30'], undefined)
  assert.deepEqual(slots['10:45'], ['A', 'B'])
  assert.throws(() => reserve(c, [r], { ...input, phone: '9100000000' }, 'b', 'y', now))
  assert.equal(expire(r, now + 900000).status, 'expired')
  assert.ok(availability(c, [r], input.ids, date, '', now + 900000).slots['10:00'])
})
test('multiple chairs do not double book staff or customers', () => {
  const c = fixture()
  c.chairs = 2
  const r = reserve(c, [], input, 'a', 'x', now, true)
  assert.deepEqual(availability(c, [r], input.ids, date, '', now).slots['10:00'], ['B'])
  assert.throws(() => reserve(c, [r], input, 'a', 'x', now))
  assert.equal(availability(c, [r], input.ids, date, 'A', now).slots['10:00'], undefined)
})
test('staff hours, holidays and block-outs', () => {
  const c = fixture()
  c.blocks.push({ date, from: '10:00', to: '12:00', staff: '' })
  const r = availability(c, [], input.ids, date, '', now)
  assert.equal(r.slots['09:30'], undefined)
  assert.equal(r.slots['18:30'], undefined)
  assert.deepEqual(r.slots['18:15'], ['A', 'B'])
  c.holidays.push(date)
  assert.equal(availability(c, [], input.ids, date, '', now).closed, true)
})

test('request-only visits require an owner-supplied duration and block overlaps', () => {
  const c = initial()
  const booked = reserve(c, [], input, 'a', 'x', now, true, 60)
  assert.equal(booked.status, 'confirmed')
  assert.equal(booked.minutes, 60)
  assert.equal(booked.staff, '')
  assert.equal(availability(c, [booked], input.ids, date, '', now).ready, false)
  assert.throws(() => reserve(c, [], input, 'a', 'x', now, false, 60))
  assert.throws(() => reserve(c, [booked], { ...input, time: '10:30' }, 'b', 'y', now, true, 45))
  assert.throws(() => reserve(c, [], { ...input, time: '20:45' }, 'b', 'y', now, true, 45))
  assert.throws(() => reserve(c, [], input, 'b', 'y', now, true, 0))
  assert.equal(reserve(c, [booked], { ...input, time: '11:00' }, 'b', 'y', now, true, 45).time, '11:00')
  c.holidays.push(date)
  assert.throws(() => reserve(c, [], input, 'a', 'x', now, true, 30))
})
