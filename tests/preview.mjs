// Run only against an isolated preview started with SALON_TEST=1.
import { chromium } from 'playwright'
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:3210'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(/^https:/, (r) => r.fulfill({ body: 'External service excluded from offline test' }))
  const visit = async (path, status = 200) => {
    const res = await page.goto(base + path)
    assert.equal(res.status(), status, path)
    await page.evaluate(() => document.fonts.ready)
    const info = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
      document.querySelectorAll('h1').length,
      document.documentElement.lang,
    ])
    assert.equal(info[0], info[1], path + JSON.stringify(info))
    assert.equal(info[2], 1, path)
  }
  for (const prefix of ['', '/ta']) {
    for (const p of [
      '',
      '/services',
      '/about',
      '/services/haircut',
      '/services/beard',
      '/services/hair-treatment',
      '/groom-makeup',
      '/pricing',
      '/gallery',
      '/reviews',
      '/contact',
      '/booking',
      '/terms',
      '/privacy-policy',
      '/faq',
    ])
      await visit(prefix + p)
    for (const p of ['/services/hair-colouring', '/services/skin-care', '/not-a-page'])
      await visit(prefix + p, 404)
  }
  console.log('30 public routes, 6 hidden or missing routes passed')
  await visit('/admin')
  assert.ok(existsSync('.tools/test-db/admin-password.txt'), 'start in SALON_TEST=1')
  const pw = readFileSync('.tools/test-db/admin-password.txt', 'utf8').trim()
  const call = async (op, params = {}, code = 200) => {
    const r = await page.request.post(base + '/api/salon', {
      headers: { Origin: base },
      data: { op, ...params },
    })
    const value = await r.json()
    assert.equal(r.status(), code, op + ' ' + (value.error || ''))
    return value
  }
  await call('dashboard', {}, 401)
  await page.locator('[name=pw]').fill(pw)
  await page.getByText('Sign in', { exact: true }).click()
  await page.getByText('Salon manager', { exact: true }).waitFor()
  const { config, rev } = await call('dashboard')
  assert.equal(config.phone, '8098849050')
  const now = Date.now()
  const day = (n) => new Date(now + n * 86400000 + 19800000).toISOString().slice(0, 10)
  const data = {
    date: day(6),
    name: 'Test Visitor',
    phone: '9' + String(now).slice(-9),
    ids: ['cut'],
    lang: 'en',
    note: '',
    trap: '',
    time: '',
    staff: '',
    rev,
  }
  const original = await call('book', data)
  assert.equal(original.booking.status, 'requested')
  assert.equal(original.booking.price, null)
  const ticket = { ref: original.booking.ref, token: original.token }
  await call('status', { ...ticket, token: 'a'.repeat(48) }, 409)
  await call('cancel', ticket)
  console.log('Owner login, untimed enquiry, private link and cancellation passed')
  const c = structuredClone(config)
  c.chairs = 1
  c.staff = [
    {
      id: 'a',
      name: 'Test Stylist',
      skills: ['haircut', 'beard'],
      from: '09:00',
      to: '17:00',
      days: [0, 1, 2, 3, 4, 5, 6],
    },
  ]
  c.services.forEach((s) => {
    s.minutes = 20
    s.price = 150
  })
  c.holidays = [day(4)]
  c.services.push(
    ...['hair-colouring', 'skin-care'].map((group) => ({
      ...c.services[0],
      id: group,
      group,
      name: group,
    })),
  )
  const upload = await page.request.post(base + '/api/salon', {
    headers: { Origin: base, 'Content-Type': 'application/octet-stream' },
    data: readFileSync('public/logo.jpg'),
  })
  assert.equal(upload.status(), 200)
  const { photo } = await upload.json()
  c.gallery.push({ photo, group: 'haircut', caption: 'Test image', ta: 'படம்', after: photo })
  const saved = await call('save', { config: c, rev })
  await call('save', { config, rev }, 409)
  assert.equal((await page.request.get(base + photo)).status(), 200)
  for (const lang of ['', '/ta'])
    for (const group of ['skin-care', 'hair-colouring']) await visit(lang + '/services/' + group)
  const date = day(3),
    ids = ['cut', 'beard']
  assert.equal((await call('slots', { ids, date: day(4), staff: '' })).slots.length, 0)
  const input = { ...data, rev: saved.rev, ids, date, time: '09:00' }
  const race = await Promise.all(
    [0, 1].map((n) =>
      page.request.post(base + '/api/salon', {
        headers: { Origin: base },
        data: { op: 'book', ...input, phone: String(Number(input.phone) + n) },
      }),
    ),
  )
  assert.deepEqual(race.map((r) => r.status()).sort(), [200, 409])
  const won = await race.find((r) => r.ok()).json()
  const b = won.booking
  assert.equal(b.price, 300)
  assert.equal(b.minutes, 40)
  assert.equal(b.status, 'pending')
  const confirmed = await call('action', {
    ref: b.ref,
    action: 'confirm',
    date: b.date,
    time: b.time,
    staff: 'a',
    updated: b.updated,
  })
  assert.equal(confirmed.booking.status, 'confirmed')
  const cred = { token: won.token, ref: b.ref }
  assert.equal(
    (await call('move', { ...cred, date: day(2), time: '11:00', staff: '' })).booking.status,
    'pending',
  )
  await call('cancel', cred)
  console.log('New services, uploads, schedule, concurrent slot race, confirm and move passed')
  await call('save', { config, rev: saved.rev })
  await call('deletePhoto', { id: photo.split('/').pop() })
  await call('logout')
  await call('dashboard', {}, 401)
  await visit('/booking')
  await page.locator('button.service').first().click()
  await page.getByLabel('Name', { exact: true }).fill('Demo Guest')
  await page.locator('[type=tel]').fill('8' + String(now).slice(-9))
  await page.getByText('Review request', { exact: true }).click()
  await page.getByText('Send request', { exact: true }).click()
  await page.getByText('Request received', { exact: true }).waitFor()
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByText('Cancel request', { exact: true }).click()
  await page.getByText('Cancelled', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Mobile customer form, status, cancellation and logout passed')
} finally {
  await browser.close()
}
