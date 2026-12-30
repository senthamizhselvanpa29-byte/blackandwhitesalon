import { BlobNotFoundError, BlobPreconditionFailedError, del, get, head, put } from '@vercel/blob'
import { randomBytes, createHash } from 'node:crypto'
import { ensure } from './schedule'

const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const readLatest = (key: string) =>
  get('salon/' + key, {
    access: 'private',
    useCache: false,
    headers: { 'Accept-Encoding': 'identity' },
  })

async function snapshot<T>(key: string, initial: () => T) {
  const result = await readLatest(key)
  if (!result) return { data: initial(), etag: undefined }
  if (!result.stream) throw Error('Missing storage content')
  return { data: (await new Response(result.stream).json()) as T, etag: result.blob.etag }
}

export async function loadPrivate<T>(key: string, initial: () => T) {
  return (await snapshot(key, initial)).data
}

// Rerun validation against the winning revision if two staff or customers write together.
export async function updatePrivate<T, R>(key: string, initial: () => T, apply: (data: T) => R) {
  for (let attempt = 0; attempt < 6; attempt++) {
    // Fetch the storage revision before the uncached data. An HTTP representation
    // can have a different ETag after compression, especially for larger files.
    const path = 'salon/' + key
    const metadata = await head(path).catch((error) => {
      if (error instanceof BlobNotFoundError) return null
      throw error
    })
    const { data, etag: responseTag } = await snapshot(key, initial)
    if (metadata && responseTag === undefined) continue
    const etag = metadata?.etag
    if (metadata && !etag) throw Error('Missing storage revision')
    const result = apply(data)
    try {
      await put(path, JSON.stringify(data), {
        access: 'private',
        addRandomSuffix: false,
        contentType: 'application/json',
        allowOverwrite: !!etag,
        ifMatch: etag,
      })
      return result
    } catch (err) {
      if (
        !(err instanceof BlobPreconditionFailedError) &&
        !(!etag && err instanceof Error && /already exists/i.test(err.message))
      )
        throw err
      if (attempt === 5) console.error('Conditional write retries exhausted', key)
      await new Promise((resolve) => setTimeout(resolve, 24 + Math.random() * 60))
    }
  }
  throw Error('Storage busy')
}

type Limit = { until: number; hits: number }
export async function throttle(id: string, limit: number, until: number) {
  const key = digest(id)
  await updatePrivate(
    'limits.json',
    (): Record<string, Limit> => ({}),
    (limits) => {
      for (const name of Object.keys(limits)) if (limits[name].until <= Date.now()) delete limits[name]
      const entry = (limits[key] ??= { until, hits: 0 })
      ensure(++entry.hits <= limit, 'Too many attempts. Please wait 10 minutes.')
    },
  )
}

// The login verifier never doubles as a cookie signing key.
const emptySessions = (): Record<string, number> => ({})
const sessionId = (token: string) => digest(token + ':' + process.env.SALON_ADMIN_SHA256)
export async function startSession() {
  const token = randomBytes(32).toString('hex')
  await updatePrivate('sessions.json', emptySessions, (sessions) => {
    for (const key of Object.keys(sessions)) if (sessions[key] <= Date.now()) delete sessions[key]
    sessions[sessionId(token)] = Date.now() + 8 * 3600000
  })
  return token
}
export async function validSession(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return false
  const sessions = await loadPrivate('sessions.json', emptySessions)
  return sessions[sessionId(token)] > Date.now()
}
export async function endSession(token: string) {
  await updatePrivate('sessions.json', emptySessions, (sessions) => {
    delete sessions[sessionId(token)]
  })
}
export async function privatePhoto(id: string, action: 'save' | 'remove' | 'get', bytes?: Buffer) {
  const name = 'images/' + id + '.webp'
  if (action === 'get') {
    const result = await readLatest(name)
    if (result?.stream) return new Response(result.stream).blob()
  } else if (action === 'remove') {
    await del('salon/' + name)
  } else {
    await put('salon/' + name, bytes!, {
      access: 'private',
      addRandomSuffix: false,
      contentType: 'image/webp',
    })
  }
}
