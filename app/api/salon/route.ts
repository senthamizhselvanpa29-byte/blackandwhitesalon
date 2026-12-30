import { cookies } from 'next/headers'
import { after } from 'next/server'
import { claimAlert, deliver, queueAlert, sender, validAlert, type Job } from '@/lib/whatsapp'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { date, settings, requestSchema, clock, type Booking } from '@/lib/model'
import { ensure, Problem, reserve, availability, clean } from '@/lib/schedule'
import {
  read,
  mutate,
  admin,
  appointments,
  demo,
  local,
  secret,
  session,
  sha,
  token,
  rate,
  same,
  file,
} from '@/lib/store'
import { startSession, validSession, endSession } from '@/lib/private-store'
import sharp from 'sharp'
const json = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: { 'Cache-Control': 'private, no-store' } })
const ids = requestSchema.shape.ids
const slot = z.object({ ids, date, staff: z.string().max(64) })
const duration = z.number().int().min(5).max(720).optional()
const ticket = z.object({ ref: z.string().max(25), token: z.string().length(48) })
// Only schedule after a successful commit. A failed notification never undoes a booking.
function dispatch(job?: Job) {
  if (!job) return
  after(async () => {
    try {
      const booked = await mutate(({ bookings }) => {
        const b = bookings.find((row) => row.ref === job.ref)
        return b && claimAlert(b, job) ? b : undefined
      })
      if (!booked) return
      const result = await deliver(booked, job.kind)
      await mutate(({ bookings }) => {
        const alert = bookings.find((row) => row.ref === job.ref)?.alerts?.[job.kind]
        if (alert?.id === job.id && alert.state === 'sending') Object.assign(alert, result)
      })
    } catch {
      console.error('Could not complete WhatsApp notification', job.kind)
    }
  })
}
export async function POST(req: Request) {
  if (demo) return json({ error: 'The demo does not accept online bookings.' }, 403)
  try {
    const host = new URL(req.url)
    const origin = new URL(req.headers.get('origin') || 'about:blank')
    ensure(
      origin.host === req.headers.get('host') &&
        origin.protocol.match(/^https?:$/) &&
        (!local || ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)),
      'Invalid origin',
    )
    if (!local) ensure(origin.protocol === 'https:', 'HTTPS required')
    const jar = await cookies(),
      cookie = jar.get('salon')?.value || '',
      isAdmin = appointments ? await validSession(cookie) : admin(cookie)
    const ip = process.env.VERCEL ? req.headers.get('x-real-ip') || 'unknown' : host.hostname
    const length = Number(req.headers.get('content-length'))
    if (req.headers.get('content-type') === 'application/octet-stream') {
      ensure(isAdmin && length > 0 && length <= 4000000, 'Admin access and a photo under 4 MB required')
      const bytes = await sharp(Buffer.from(await req.arrayBuffer()), { limitInputPixels: 30000000 })
        .rotate()
        .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer()
      const id = randomUUID()
      await file(id, 'save', bytes)
      return json({ photo: '/api/photo/' + id })
    }
    ensure(length < 300000 && req.headers.get('content-type') === 'application/json', 'Invalid request')
    const body = await req.json().catch(() => null),
      op = z.string().max(30).parse(body?.op)
    if (op === 'login') {
      await rate('login' + ip, 8)
      const password = z.string().max(256).parse(body.password)
      ensure(
        appointments ? same(process.env.SALON_ADMIN_SHA256!, sha(password)) : same(secret(), password),
        'Check your password',
      )
      jar.set('salon', appointments ? await startSession() : session(), {
        httpOnly: true,
        secure: !local,
        sameSite: 'strict',
        maxAge: 28800,
        path: '/',
      })
      return json({ ok: true })
    }
    if (op === 'logout') {
      if (appointments && isAdmin) await endSession(cookie)
      jar.delete('salon')
      return json({ ok: true })
    }
    if (op === 'slots') {
      const { ids, date, staff } = slot.parse(body)
      if (!isAdmin) await rate('view' + ip, 180)
      const state = await read()
      const manager = isAdmin && !!body.manager
      const a = availability(
        state.config,
        manager ? state.bookings.filter((o) => o.ref !== body.ref) : state.bookings,
        ids,
        date,
        staff,
        Date.now(),
        manager,
        manager ? duration.parse(body.visitMinutes) : undefined,
      )
      return json({ ...a, slots: Object.keys(a.slots), rev: state.rev })
    }
    if (op === 'book') {
      const input = requestSchema.parse(body)
      await rate('book' + ip, 12)
      await rate('phone' + input.phone, 5)
      const ref = 'RBW-' + token().slice(0, 12).toUpperCase(),
        access = token()
      const { booking, job } = await mutate((s) => {
        ensure(s.rev === body.rev, 'Details changed. Refresh and try again.')
        const b = reserve(s.config, s.bookings, input, ref, sha(access))
        const job = queueAlert(b, 'owner', sender().enabled)
        s.bookings.unshift(b)
        return { booking: clean(b), job }
      })
      dispatch(job)
      return json({ booking, token: access })
    }
    if (op === 'status' || op === 'cancel' || op === 'move') {
      await rate('status' + ip, 180)
      const request = ticket.parse(body)
      const find = (list: Booking[]) => {
        const b = list.find((b) => b.ref === request.ref)
        ensure(b && same(b.hash, sha(request.token)), 'Invalid tracking link')
        return b
      }
      if (op === 'status') return json({ booking: clean(find((await read()).bookings)) })
      return json(
        await mutate((s) => {
          const b = find(s.bookings)
          ensure(['pending', 'requested', 'confirmed'].includes(b.status), 'This request is closed')
          if (op === 'cancel') {
            b.status = 'cancelled'
            b.updated = Date.now()
          } else {
            const input = requestSchema.parse({
              ...b,
              date: body.date,
              time: body.time,
              staff: body.staff,
              trap: '',
            })
            const moved = reserve(
              s.config,
              s.bookings.filter((o) => o !== b),
              input,
              b.ref,
              b.hash,
            )
            Object.assign(b, moved, { created: b.created })
            if (b.alerts) delete b.alerts.customer
          }
          return { booking: clean(b) }
        }),
      )
    }
    if (!isAdmin) return json({ error: 'Sign in to continue' }, 401)
    if (op === 'dashboard') {
      const { config, bookings, rev } = await read()
      const { ready, enabled, owner, tamil } = sender()
      // Recover a committed event if a process stopped before it could claim it.
      if (enabled)
        for (const b of bookings) {
          for (const kind of ['owner', 'customer'] as const) {
            const event = b.alerts?.[kind]
            if (event?.state === 'queued' && Date.now() - event.queuedAt > 30000 && validAlert(b, kind))
              dispatch({ ref: b.ref, id: event.id, kind })
          }
        }
      return json({
        config,
        bookings: bookings.map((b) => ({ ...clean(b), alerts: b.alerts })),
        rev,
        messaging: { ready, enabled, owner, tamil },
      })
    }
    if (op === 'save') {
      const cfg = settings.parse(body.config)
      return json(
        await mutate((s) => {
          ensure(s.rev === body.rev, 'Settings changed. Reload first.')
          for (const b of s.bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending')) {
            ensure(
              (!b.staff || cfg.staff.some((p) => p.id === b.staff)) &&
                b.ids.every((id) => cfg.services.some((v) => v.id === id)),
              'Reschedule active appointments before removing staff or services',
            )
          }
          s.config = cfg
          return { rev: ++s.rev }
        }),
      )
    }
    if (op === 'deletePhoto') {
      const id = z.uuid().parse(body.id)
      ensure(
        !JSON.stringify((await read()).config).includes(id),
        'Remove the photo from all pages and save first',
      )
      await file(id, 'remove')
      return json({ ok: true })
    }
    if (op === 'action') {
      const { booking, job } = await mutate((s) => {
        let job: Job | undefined
        const b = s.bookings.find((x) => x.ref === body.ref)
        ensure(b && b.updated === body.updated, 'Reload the latest appointment')
        if (body.action === 'confirm') {
          ensure(['requested', 'pending', 'confirmed'].includes(b.status), 'Request is closed')
          const input = requestSchema.parse({
            ...b,
            trap: '',
            date: date.parse(body.date),
            time: clock.parse(body.time),
            staff: body.staff,
          })
          const fresh = reserve(
            s.config,
            s.bookings.filter((o) => o !== b),
            input,
            b.ref,
            b.hash,
            Date.now(),
            true,
            duration.parse(body.visitMinutes),
          )
          const changed = b.status !== 'confirmed' || b.date !== fresh.date || b.time !== fresh.time
          Object.assign(b, fresh, { created: b.created })
          if (changed) {
            if (b.alerts) delete b.alerts.customer
            job = queueAlert(b, 'customer', sender().enabled)
          }
        } else if (body.action === 'stopWhatsapp') {
          b.whatsappConsent = false
          if (b.alerts?.customer?.state === 'queued') delete b.alerts.customer
        } else if (body.action === 'cancel' && ['requested', 'pending', 'confirmed'].includes(b.status))
          b.status = 'cancelled'
        else if (body.action === 'done' && b.status === 'confirmed') b.status = 'completed'
        else if (body.action === 'remind' && b.status === 'confirmed') b.reminded = true
        else throw new Problem('Invalid action')
        b.updated = Math.max(Date.now(), body.updated + 1)
        return { booking: clean(b), job }
      })
      dispatch(job)
      return json({ booking, queued: !!job })
    }
    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    if (e instanceof Problem) return json({ error: e.message }, 409)
    if (e instanceof z.ZodError)
      return json(
        { error: 'Please check ' + e.issues[0].path.join(' / ') + ' — ' + e.issues[0].message },
        400,
      )
    console.error('Salon operation failed', e instanceof Error ? e.name : 'unknown')
    return json({ error: 'Unable to process this request. Please try again or call the salon.' }, 503)
  }
}
