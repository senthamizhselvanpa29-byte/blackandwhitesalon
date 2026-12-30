import {
  type Config,
  type Booking,
  type Input,
  day,
  minutes,
  today,
  startAt,
  estimate,
  canSchedule,
} from './model'
export class Problem extends Error {}
export function ensure(v: unknown, msg: string): asserts v {
  if (!v) throw new Problem(msg)
}
export function services(c: Config, ids: string[]) {
  const list = c.services.filter((s) => s.visible && ids.includes(s.id))
  ensure(list.length && list.length === ids.length, 'Choose available services')
  return list
}
export function expire(b: Booking, now: number) {
  if (b.status === 'pending' && b.hold <= now) {
    b.status = 'expired'
    b.updated = now
  }
  return b
}
export function availability(
  c: Config,
  bookings: Booking[],
  ids: string[],
  d: string,
  staff = '',
  now = Date.now(),
  admin = false,
  visitMinutes?: number,
) {
  const list = services(c, ids),
    { price, minutes: standard } = estimate(list, c, d)
  const manual = admin && !canSchedule(c, list) && visitMinutes !== undefined
  if (manual)
    ensure(
      Number.isInteger(visitMinutes) && visitMinutes >= 5 && visitMinutes <= 720,
      'Choose a duration between 5 and 720 minutes',
    )
  const duration = manual ? visitMinutes : standard
  const hours = c.hours[day(d)],
    slots: Record<string, string[]> = {}
  const ready = canSchedule(c, list) || manual,
    closed =
      hours.closed ||
      c.holidays.includes(d) ||
      d < today(now) ||
      d > today(now + 90 * 86400000) ||
      startAt(d, hours.to) <= now
  const result = { slots, ready, closed, price, minutes: duration }
  if (closed || !ready || !duration) return result
  const busy = bookings.filter(
    (b) => b.date === d && (b.status === 'confirmed' || (b.status === 'pending' && b.hold > now)),
  )
  for (let start = minutes(hours.from); start + duration <= minutes(hours.to); start += c.step) {
    const end = start + duration,
      t = String(Math.floor(start / 60)).padStart(2, '0') + ':' + String(start % 60).padStart(2, '0')
    if (startAt(d, t) < now + (admin ? 0 : c.notice * 60000)) continue
    const overlaps = busy.filter((b) => minutes(b.time) < end && minutes(b.time) + b.minutes! > start)
    const blocks = c.blocks.filter((b) => b.date === d && minutes(b.from) < end && minutes(b.to) > start)
    if (blocks.some((b) => !b.staff)) continue
    const points = new Set([start, ...overlaps.map((b) => Math.max(start, minutes(b.time)))])
    if (
      [...points].some(
        (p) =>
          overlaps.filter((b) => minutes(b.time) <= p && minutes(b.time) + b.minutes! > p).length >=
          (c.chairs || 1),
      )
    )
      continue
    if (manual && !c.staff.length && !staff) {
      slots[t] = ['']
      continue
    }
    const free = c.staff.filter(
      (p) =>
        (!staff || staff === p.id) &&
        p.days.includes(day(d)) &&
        minutes(p.from) <= start &&
        minutes(p.to) >= end &&
        list.every((s) => p.skills.includes(s.group)) &&
        !blocks.some((b) => p.id === b.staff) &&
        !overlaps.some((b) => p.id === b.staff),
    )
    if (free.length) slots[t] = free.map((p) => p.id)
  }
  return result
}
export function reserve(
  c: Config,
  bookings: Booking[],
  input: Input,
  ref: string,
  hash: string,
  now = Date.now(),
  admin = false,
  visitMinutes?: number,
): Booking {
  const { trap, ...req } = input
  const info = availability(c, bookings, input.ids, input.date, input.staff, now, admin, visitMinutes)
  ensure(!info.closed, 'Choose another date')
  ensure(
    !input.staff ||
      c.staff.some(
        (s) => s.id === input.staff && services(c, input.ids).every((v) => s.skills.includes(v.group)),
      ),
    'Choose another stylist',
  )
  const active = bookings.filter(
    (b) =>
      b.phone === input.phone &&
      b.date === input.date &&
      (['confirmed', 'requested'].includes(b.status) || (b.status === 'pending' && b.hold > now)),
  )
  if (!admin)
    ensure(
      !active.some(
        (b) =>
          !b.time ||
          !input.time ||
          (minutes(input.time) < minutes(b.time) + b.minutes! &&
            minutes(input.time) + info.minutes! > minutes(b.time)),
      ),
      'You already have a request for this date or time',
    )
  if (info.ready) {
    const staff = info.slots[input.time]?.[0]
    ensure(staff !== undefined, 'That time is unavailable. Choose another slot.')
    req.staff = staff
  } else ensure(!input.time && !admin, 'Schedule required')
  return {
    ...req,
    ref,
    hash,
    created: now,
    updated: now,
    items: services(c, input.ids).map((s) => (input.lang === 'ta' ? s.ta : s.name)),
    price: info.price,
    minutes: info.minutes,
    status: admin ? 'confirmed' : info.ready ? 'pending' : 'requested',
    hold: info.ready && !admin ? now + 15 * 60000 : 0,
    reminded: false,
  }
}
export function clean({ hash, alerts, ...b }: Booking) {
  return b
}
