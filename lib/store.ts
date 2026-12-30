import { createClient } from '@supabase/supabase-js'
import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { type Booking, type Config, initial } from './model'
import { expire, ensure } from './schedule'
import { expandMenu } from './catalog'
import { media } from './media'
import { loadPrivate, updatePrivate, throttle, privatePhoto } from './private-store'
type Db = { config: Config; bookings: Booking[]; version: number; rev: number }
// Runtime data lives outside the deployment and must never be bundled.
const dir = path.join(
  /* turbopackIgnore: true */ process.cwd(),
  process.env.SALON_TEST === '1' ? '.tools/test-db' : '.local',
)
const url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY
const cloud =
  url && key
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    : null
export const local = !cloud && !url && !key && !process.env.VERCEL && process.env.PUBLISHED !== 'true'
export const appointments =
  !url &&
  !key &&
  process.env.VERCEL_ENV === 'production' &&
  !!process.env.BLOB_STORE_ID &&
  /^[a-f0-9]{64}$/.test(process.env.SALON_ADMIN_SHA256 || '')
export const demo =
  !!process.env.VERCEL && !url && !key && !appointments && process.env.PUBLISHED !== 'true'
function initialStore(): Db {
  const config = expandMenu(initial(), true)
  config.approved = media.map((item) => item.id)
  return { config, bookings: [], version: 0, rev: 0 }
}
function sqlite() {
  ensure(local, 'Database needs configuration')
  fs.mkdirSync(dir, { recursive: true })
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite')
  const db = new DatabaseSync(path.join(dir, 'salon.sqlite'))
  db.exec(
    'PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS salon(id INTEGER PRIMARY KEY,version INTEGER, data TEXT); CREATE TABLE IF NOT EXISTS throttle(k TEXT PRIMARY KEY,n INTEGER,until INTEGER)',
  )
  db.prepare('insert or ignore into salon values(1,0,?)').run(
    JSON.stringify({ config: initial(), bookings: [], rev: 0 }),
  )
  return db
}
export async function read(): Promise<Db> {
  let state: Db
  if (appointments) {
    state = await loadPrivate('appointments.json', initialStore)
  } else if (cloud) {
    const { data, error } = await cloud.rpc('salon_read')
    if (error) throw Error('Database unavailable')
    state = { ...data, config: data.config ?? initial() }
  } else {
    const db = sqlite()
    try {
      const row = db.prepare('select * from salon where id=1').get()!
      state = { ...JSON.parse(String(row.data)), version: row.version }
    } finally {
      db.close()
    }
  }
  expandMenu(state.config, local || appointments)
  state.bookings.forEach((b) => expire(b, Date.now()))
  return state
}
export async function mutate<T>(change: (state: Db) => T) {
  if (appointments) {
    return updatePrivate('appointments.json', initialStore, (state) => {
      expandMenu(state.config, true)
      state.bookings.forEach((b) => expire(b, Date.now()))
      const result = change(state)
      state.version++
      return result
    })
  }
  for (let n = 0; n < 6; n++) {
    const state = await read(),
      value = change(state)
    if (cloud) {
      const { data, error } = await cloud.rpc('salon_write', { expected: state.version, payload: state })
      if (error) throw Error('Database write failed')
      if (data) return value
    } else {
      const db = sqlite()
      try {
        if (
          db
            .prepare('update salon set version=version+1,data=? where id=1 and version=?')
            .run(JSON.stringify(state), state.version).changes
        )
          return value
      } finally {
        db.close()
      }
    }
  }
  throw Error('Please retry')
}
export async function config() {
  if (demo) return expandMenu(initial(), true)
  if (cloud) {
    const { data, error } = await cloud.from('salon_settings').select('config').eq('id', 1).single()
    if (error) throw Error('Configuration unavailable')
    return (data.config ?? initial()) as Config
  }
  return (await read()).config
}
export const token = () => randomBytes(24).toString('hex')
export const sha = (v: string) => createHash('sha256').update(v).digest('hex')
export function secret() {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 16)
    return process.env.ADMIN_PASSWORD
  if (!local) return ''
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, 'admin-password.txt')
  if (!fs.existsSync(file))
    try {
      fs.writeFileSync(file, token(), { flag: 'wx', mode: 0o600 })
    } catch {}
  return fs.readFileSync(file, 'utf8').trim()
}
export const same = (a: string, b: string) =>
  !!a && !!b && timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)))
export function session(until = Date.now() + 8 * 3600000) {
  const password = secret()
  ensure(password, 'Set a strong admin password')
  return (
    until +
    '.' +
    createHmac('sha256', password)
      .update('salon-admin:' + until)
      .digest('hex')
  )
}
export function admin(v = '') {
  const n = Number(v.split('.')[0])
  return Number.isSafeInteger(n) && n > Date.now() && same(v, session(n))
}
export async function rate(id: string, limit: number) {
  const time = Date.now(),
    until = Math.floor(time / 600000) * 600000 + 600000,
    k = sha(id + until)
  if (appointments) return throttle(id, limit, until)
  if (cloud) {
    const { data, error } = await cloud.rpc('salon_rate', { bucket: k, expires: until })
    if (error) throw Error('Rate check failed')
    ensure(data <= limit, 'Too many attempts. Please wait 10 minutes.')
  } else {
    const db = sqlite()
    try {
      db.prepare('delete from throttle where until<?').run(time)
      const r = db
        .prepare('insert into throttle values(?,1,?) on conflict(k) do update set n=n+1 returning n')
        .get(k, until)!
      ensure(Number(r.n) <= limit, 'Too many attempts. Please wait 10 minutes.')
    } finally {
      db.close()
    }
  }
}
export async function file(id: string, action: 'save' | 'remove' | 'get', bytes?: Buffer) {
  ensure(/^[0-9a-f-]{36}$/.test(id), 'Invalid photo')
  if (appointments) return privatePhoto(id, action, bytes)
  if (cloud) {
    const bucket = cloud.storage.from('salon-images')
    if (action === 'get') {
      const { data } = await bucket.download(id)
      return data
    }
    const result =
      action === 'save'
        ? await bucket.upload(id, bytes!, { contentType: 'image/webp' })
        : await bucket.remove([id])
    if (result.error) throw Error('Photo storage unavailable')
  } else {
    ensure(local, 'Storage unavailable')
    const name = path.join(/* turbopackIgnore: true */ dir, id)
    if (action === 'save') fs.writeFileSync(name, bytes!)
    if (action === 'remove') fs.rmSync(name, { force: true })
    if (action === 'get' && fs.existsSync(name)) return new Blob([new Uint8Array(fs.readFileSync(name))])
  }
}
