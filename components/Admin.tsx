'use client'
import { useState, useEffect, type ReactNode } from 'react'
import { api, download } from '@/lib/client'
import {
  type Config,
  type Group,
  type PublicBooking,
  type Alerts,
  categories,
  canSchedule,
  groups,
  today,
  money,
  formatTime,
  pages,
} from '@/lib/model'
import { media, post } from '@/lib/media'
import { drafts } from '@/lib/drafts'
import { AlertStatus, MessagingPanel, type Messaging } from './Messaging'
type B = PublicBooking & { alerts?: Alerts }
const tabs = [
  'Appointments',
  'Schedule',
  'Team',
  'Services',
  'Wedding packages',
  'Photos',
  'Website',
  'Offers',
  'WhatsApp',
]
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
function Field({
  label,
  value,
  change,
  type = 'text',
}: {
  label: string
  value: string | number | null
  change: (v: string) => void
  type?: string
}) {
  return (
    <label>
      {label}
      {type === 'area' ? (
        <textarea rows={4} value={value ?? ''} onChange={(e) => change(e.target.value)} />
      ) : (
        <input type={type} value={value ?? ''} onChange={(e) => change(e.target.value)} />
      )}
    </label>
  )
}
function Tick({
  children,
  value,
  change,
}: {
  children: ReactNode
  value: boolean
  change: (b: boolean) => void
}) {
  return (
    <label className="tick">
      <input type="checkbox" checked={value} onChange={(e) => change(e.target.checked)} />
      {children}
    </label>
  )
}
function Appointment({
  b,
  c,
  refresh,
  notice,
}: {
  b: B
  c: Config
  refresh: () => void
  notice: (m: string) => void
}) {
  const [date, d] = useState(b.date),
    [staff, s] = useState(b.staff),
    [time, t] = useState(b.time),
    [times, set] = useState<string[]>(),
    [open, show] = useState(false)
  const active = ['pending', 'requested', 'confirmed'].includes(b.status)
  const manual = !canSchedule(
    c,
    c.services.filter((service) => b.ids.includes(service.id)),
  )
  const [length, setLength] = useState(String(b.minutes ?? ''))
  const visitMinutes = manual ? Number(length) : undefined
  const action = async (action: string) => {
    try {
      const result = await api('action', {
        action,
        ref: b.ref,
        date,
        time,
        staff,
        updated: b.updated,
        visitMinutes,
      })
      refresh()
      notice(
        result.queued
          ? 'Appointment confirmed. WhatsApp confirmation queued.'
          : 'Appointment updated. Check the customer’s notification status below.',
      )
    } catch (e) {
      notice((e as Error).message)
    }
  }
  useEffect(() => {
    set(undefined)
    if (
      !open ||
      !active ||
      !date ||
      (manual && (!visitMinutes || visitMinutes < 5 || visitMinutes > 720))
    )
      return
    let live = true
    api('slots', { ids: b.ids, date, staff, manager: true, ref: b.ref, visitMinutes })
      .then((r) => {
        if (live) set(r.slots)
      })
      .catch(() => {
        if (live) set([])
      })
    return () => {
      live = false
    }
  }, [date, staff, open, manual, visitMinutes, active, b.ref])
  return (
    <details onToggle={(e) => show(e.currentTarget.open)}>
      <summary>
        {b.date} · {formatTime(b.time) || 'Time requested'} · {b.name} · <b>{b.status}</b>
      </summary>
      <p>
        {b.ref} · {b.items.join(' + ')} · {money(b.price)} {b.minutes && ' · ' + b.minutes + ' min'}
        <br />
        {b.note}
      </p>
      <a href={'tel:+91' + b.phone} className="line">
        Call +91 {b.phone}
      </a>
      <AlertStatus booking={b} />
      {active && b.whatsappConsent && (
        <button
          className="line"
          onClick={() =>
            confirm('Stop WhatsApp confirmations for this appointment?') && action('stopWhatsapp')
          }
        >
          Stop WhatsApp updates
        </button>
      )}
      {active && (
        <>
          <div className="fields">
            <Field
              label="Visit date"
              value={date}
              change={(v) => {
                d(v)
                t('')
              }}
              type="date"
            />
            {manual && (
              <label>
                Visit length (minutes)
                <input
                  type="number"
                  min="5"
                  max="720"
                  placeholder="Enter duration"
                  value={length}
                  onChange={(e) => {
                    setLength(e.target.value)
                    t('')
                    set(undefined)
                  }}
                />
              </label>
            )}
            {c.staff.length > 0 && (
              <label>
                Stylist
                <select
                  value={staff}
                  onChange={(e) => {
                    s(e.target.value)
                    t('')
                  }}
                >
                  <option value="">Any</option>
                  {c.staff.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Available time (IST)
              <select disabled={!times?.length} value={time} onChange={(e) => t(e.target.value)}>
                <option value="">Choose time</option>
                {times?.map((v) => (
                  <option key={v} value={v}>
                    {formatTime(v)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {times && !times.length && (
            <p>No available time fits this visit. Check the date, opening hours and visit length.</p>
          )}
          <div className="actions">
            <button
              className="btn"
              disabled={!time || !times?.includes(time)}
              onClick={() => action('confirm')}
            >
              {b.status === 'confirmed' ? 'Reschedule' : 'Confirm appointment'}
            </button>
            <button onClick={() => confirm('Cancel this request?') && action('cancel')}>Cancel</button>
            {b.status === 'confirmed' && (
              <>
                <button onClick={() => action('done')}>Mark completed</button>
                <button disabled={b.reminded} onClick={() => action('remind')}>
                  {b.reminded ? 'Reminder logged' : 'Log phone reminder'}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </details>
  )
}
function csv(rows: B[]) {
  const cell = (x: unknown) =>
    '"' +
    String(x ?? '')
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"'
  download(
    '\ufeff' +
      [
        [
          'Reference',
          'Date',
          'Time',
          'Name',
          'Mobile',
          'Services',
          'Status',
          'Price',
          'Minutes',
          'Notes',
        ],
        ...rows.map((b) => [
          b.ref,
          b.date,
          b.time,
          b.name,
          b.phone,
          b.items.join(', '),
          b.status,
          b.price,
          b.minutes,
          b.note,
        ]),
      ]
        .map((v) => v.map(cell).join(','))
        .join('\r\n'),
    'appointments.csv',
    'text/csv',
  )
}
export default function Admin({ local }: { local: boolean }) {
  const [messaging, setMessaging] = useState<Messaging>()
  const [c, set] = useState<Config>(),
    [rows, list] = useState<B[]>([]),
    [rev, version] = useState(0),
    [tab, jump] = useState(0),
    [filter, select] = useState('Upcoming'),
    [message, notice] = useState(''),
    [pending, wait] = useState(false),
    [dirty, mark] = useState(false),
    [page, go] = useState('/'),
    [deleted, remove] = useState<string[]>([])
  async function task(fn: () => Promise<void>) {
    notice('')
    wait(true)
    try {
      await fn()
    } catch (e) {
      notice((e as Error).message)
    } finally {
      wait(false)
    }
  }
  const refresh = async (first = false) => {
    const r = await api('dashboard')
    setMessaging(r.messaging)
    list(r.bookings)
    if (first) {
      set(r.config)
      version(r.rev)
      mark(false)
    }
  }
  useEffect(() => {
    refresh(true).catch(() => {})
  }, [])
  useEffect(() => {
    if (!c) return
    const sync = () => {
      if (!document.hidden) refresh().catch(() => notice('Session expired or offline. Sign in again.'))
    }
    const timer = setInterval(sync, 15000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [!!c])
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', leave)
    return () => window.removeEventListener('beforeunload', leave)
  }, [dirty])
  if (!c)
    return (
      <main className="wrap section login">
        <a className="line" href="/">
          ← Raja Black & White
        </a>
        <h1>Staff login</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const password = new FormData(e.currentTarget).get('pw')
            task(async () => {
              await api('login', { password })
              await refresh(true)
            })
          }}
        >
          <label>
            Owner password
            <input type="password" required name="pw" autoComplete="current-password" />
          </label>
          <button className="btn" disabled={pending}>
            Sign in
          </button>
          <p role="alert">{message}</p>
        </form>
        {local && (
          <p>Local preview · Your password is in .local/admin-password.txt in the project folder.</p>
        )}
      </main>
    )
  const edit = (fn: () => void) => {
    fn()
    set({ ...c })
    mark(true)
    notice('')
  }
  const save = () =>
    task(async () => {
      const r = await api('save', { config: c, rev })
      version(r.rev)
      mark(false)
      notice('Saved. Your changes will appear on the next page load.')
      for (const path of deleted)
        if (!JSON.stringify(c).includes(path)) await api('deletePhoto', { id: path.split('/').pop() })
      remove([])
    })
  const upload = (apply: (v: string) => void) => (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      aria-label="Upload photo"
      onChange={(e) => {
        const f = e.target.files?.[0]
        if (f)
          task(async () => {
            const r = await api('upload', f)
            edit(() => apply(r.photo))
          })
      }}
    />
  )
  const pic = (path: string, fn: (v: string) => void) => (
    <div>
      {path && <img width="98" alt="Preview" src={path} />} {upload(fn)}{' '}
      {path && (
        <button className="line" onClick={() => edit(() => fn(''))}>
          Clear photo
        </button>
      )}
    </div>
  )
  const block = (key: string, children: ReactNode, del: () => void) => (
    <div className="editor" key={key}>
      {children}
      <button className="line" onClick={() => confirm('Remove this item when you save?') && edit(del)}>
        Remove
      </button>
    </div>
  )
  const titles = Object.keys(pages).filter((p) => p !== '/admin')
  const fields = (keys: [keyof Config, string, string?][]) =>
    keys.map(([k, label, type]) => (
      <Field
        key={k}
        label={label}
        value={c[k] as string}
        type={type}
        change={(v) => edit(() => Object.assign(c, { [k]: type === 'number' ? Number(v) : v }))}
      />
    ))
  const day = today(),
    week = tab === 4,
    active = rows.filter((b) => ['confirmed', 'requested', 'pending'].includes(b.status))
  const filtered = rows
    .filter(
      (b) =>
        filter === 'All' ||
        (filter === 'Today' && b.date === day) ||
        (filter === 'Upcoming' && b.date >= day && active.includes(b)) ||
        (filter === 'Enquiries' && ['requested', 'pending'].includes(b.status)),
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  return (
    <main className="wrap section admin">
      <div className="between">
        <a href="/" target="_blank">
          View website ↗
        </a>
        <button
          onClick={() =>
            task(async () => {
              await api('logout')
              mark(false)
              set(undefined)
              list([])
            })
          }
        >
          Sign out
        </button>
      </div>
      <h1>Salon manager</h1>
      <div>
        {tabs.map((x, i) => (
          <button key={x} className="chip" aria-pressed={i === tab} onClick={() => jump(i)}>
            {x}
          </button>
        ))}
      </div>
      {(tab !== 8 || dirty || message) && (
        <div className="save between">
          <span role="status">{message || (dirty ? 'Unsaved changes' : tabs[tab])}</span>
          {dirty && (
            <button className="btn" disabled={pending} onClick={save}>
              Save changes
            </button>
          )}
        </div>
      )}
      {tab === 0 && (
        <>
          <h3 aria-live="polite">
            {active.filter((b) => b.date === day).length} today ·{' '}
            {active.filter((b) => b.status !== 'confirmed').length} awaiting confirmation
          </h3>
          <p>
            Open a request, choose the visit length and an available time, then confirm. The customer's
            private link updates automatically.
          </p>
          <p>
            {rows.filter((b) => b.status === 'completed').length} completed ·{' '}
            {money(rows.reduce((n, b) => n + (b.status === 'completed' ? b.price || 0 : 0), 0))} in
            recorded estimates
          </p>
          <div className="actions">
            {['Today', 'Upcoming', 'Enquiries', 'All'].map((v) => (
              <button key={v} className="chip" aria-pressed={filter === v} onClick={() => select(v)}>
                {v}
              </button>
            ))}
            <button className="line" onClick={() => csv(filtered)}>
              Export CSV
            </button>
            <button className="line" onClick={() => task(() => refresh())}>
              Refresh
            </button>
          </div>
          {!filtered.length && <p>No appointments in this view.</p>}
          {filtered.map((b) => (
            <Appointment
              key={b.ref + b.updated}
              b={b}
              c={c}
              refresh={() => task(() => refresh())}
              notice={notice}
            />
          ))}
        </>
      )}
      {tab === 1 && (
        <>
          <p>
            All times are in India. Leave chairs at zero for request-only booking. To show live slots,
            set chairs, add staff and enter service durations.
          </p>
          <div className="fields">
            {fields([
              ['chairs', 'Working chairs', 'number'],
              ['step', 'Slot interval in minutes', 'number'],
              ['notice', 'Minimum notice in minutes', 'number'],
            ])}
          </div>
          {c.hours.map((h, i) => (
            <div className="fields" key={i}>
              <Tick value={h.closed} change={(v) => edit(() => (h.closed = v))}>
                {days[i]} closed
              </Tick>
              {(['from', 'to'] as const).map((k) => (
                <Field
                  key={k}
                  type="time"
                  label={k}
                  value={h[k]}
                  change={(v) => edit(() => (h[k] = v))}
                />
              ))}
            </div>
          ))}
          <h3>Holidays</h3>
          {c.holidays.map((h, i) =>
            block(
              'h' + i,
              <Field
                label="Closed all day"
                type="date"
                value={h}
                change={(v) => edit(() => (c.holidays[i] = v))}
              />,
              () => c.holidays.splice(i, 1),
            ),
          )}
          <button className="chip" onClick={() => edit(() => c.holidays.push(day))}>
            + Holiday
          </button>
          <h3>Block time</h3>
          {c.blocks.map((b, i) =>
            block(
              'b' + i,
              <div className="fields">
                {(['date', 'from', 'to'] as const).map((k) => (
                  <Field
                    key={k}
                    label={k}
                    type={k === 'date' ? 'date' : 'time'}
                    value={b[k]}
                    change={(v) => edit(() => (b[k] = v))}
                  />
                ))}
                <label>
                  Who
                  <select value={b.staff} onChange={(e) => edit(() => (b.staff = e.target.value))}>
                    <option value="">Entire salon</option>
                    {c.staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>,
              () => c.blocks.splice(i, 1),
            ),
          )}
          <button
            className="chip"
            onClick={() =>
              edit(() => c.blocks.push({ date: day, from: '13:00', to: '14:00', staff: '' }))
            }
          >
            + Block time
          </button>
        </>
      )}
      {tab === 2 && (
        <>
          {c.staff.map((p, i) =>
            block(
              p.id,
              <>
                <div className="fields">
                  {(['name', 'from', 'to'] as const).map((k) => (
                    <Field
                      label={k}
                      key={k}
                      value={p[k]}
                      type={k === 'name' ? 'text' : 'time'}
                      change={(v) => edit(() => (p[k] = v))}
                    />
                  ))}
                </div>
                {days.map((d, i) => (
                  <Tick
                    key={d}
                    value={p.days.includes(i)}
                    change={(v) =>
                      edit(() => (p.days = v ? [...p.days, i] : p.days.filter((x) => x !== i)))
                    }
                  >
                    {d}
                  </Tick>
                ))}
                <hr />
                {categories.map((g) => (
                  <Tick
                    key={g}
                    value={p.skills.includes(g)}
                    change={(v) =>
                      edit(() => (p.skills = v ? [...p.skills, g] : p.skills.filter((x) => x !== g)))
                    }
                  >
                    {groups[g][0]}
                  </Tick>
                ))}
              </>,
              () => c.staff.splice(i, 1),
            ),
          )}
          <button
            className="btn"
            onClick={() =>
              edit(() =>
                c.staff.push({
                  id: crypto.randomUUID(),
                  name: '',
                  days: [0, 1, 2, 3, 4, 5, 6],
                  from: '09:00',
                  to: '21:00',
                  skills: [...categories],
                }),
              )
            }
          >
            + Stylist
          </button>
        </>
      )}
      {(tab === 3 || week) && (
        <>
          <p>
            Leave unknown prices and durations blank. For packages, include products, trials, travel,
            advance and cancellation terms in both descriptions.
          </p>
          {week && !c.services.some((v) => v.package) && (
            <button className="chip" onClick={() => edit(() => c.services.push(...drafts()))}>
              Add 7 suggested packages as hidden drafts
            </button>
          )}
          {c.services
            .filter((s) => s.package === week)
            .map((s) => (
              <details key={s.id}>
                <summary>
                  {s.name || 'New entry'} · {money(s.price)} {s.visible ? '' : ' · Hidden'}
                </summary>
                {block(
                  s.id,
                  <>
                    <div className="fields">
                      {(['name', 'ta', 'detail', 'tamil'] as const).map((k, i) => (
                        <Field
                          key={k}
                          label={
                            [
                              'English name',
                              'Tamil name',
                              'Description and inclusions',
                              'Tamil description',
                            ][i]
                          }
                          value={s[k]}
                          type={i > 1 ? 'area' : 'text'}
                          change={(v) => edit(() => (s[k] = v))}
                        />
                      ))}
                      {(['price', 'minutes'] as const).map((k) => (
                        <Field
                          key={k}
                          type="number"
                          label={k === 'price' ? 'Price ₹' : 'Minutes'}
                          value={s[k]}
                          change={(v) => edit(() => (s[k] = v === '' ? null : Number(v)))}
                        />
                      ))}
                      {!week && (
                        <label>
                          Category
                          <select
                            value={s.group}
                            onChange={(e) => edit(() => (s.group = e.target.value as Group))}
                          >
                            {categories.map((g) => (
                              <option key={g} value={g}>
                                {groups[g][0]}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <Tick value={s.visible} change={(v) => edit(() => (s.visible = v))}>
                        Show on website
                      </Tick>
                    </div>
                    {pic(s.photo, (v) => edit(() => (s.photo = v)))}
                  </>,
                  () => c.services.splice(c.services.indexOf(s), 1),
                )}
              </details>
            ))}
          <button
            className="btn"
            onClick={() =>
              edit(() =>
                c.services.push({
                  id: crypto.randomUUID(),
                  group: week ? 'groom' : 'haircut',
                  name: '',
                  ta: '',
                  price: null,
                  minutes: null,
                  photo: '',
                  detail: '',
                  tamil: '',
                  visible: false,
                  package: week,
                }),
              )
            }
          >
            + {week ? 'Package' : 'Service'}
          </button>
        </>
      )}
      {tab === 5 && (
        <>
          <p>
            Use photos you have permission to publish. Upload up to 4 MB each. Add an optional matching
            after photo for the comparison slider.
          </p>
          {c.gallery.map((v, i) =>
            block(
              'g' + i,
              <>
                <img width="110" alt="" src={v.photo} />
                <div className="fields">
                  <Field label="Caption" value={v.caption} change={(s) => edit(() => (v.caption = s))} />
                  <Field label="Tamil caption" value={v.ta} change={(s) => edit(() => (v.ta = s))} />
                  <label>
                    Category
                    <select
                      value={v.group}
                      onChange={(e) => edit(() => (v.group = e.target.value as Group))}
                    >
                      {categories.map((g) => (
                        <option key={g} value={g}>
                          {groups[g][0]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                After photo{pic(v.after, (s) => edit(() => (v.after = s)))}
              </>,
              () => {
                remove([...deleted, v.photo, v.after].filter(Boolean))
                c.gallery.splice(i, 1)
              },
            ),
          )}
          <label>
            Add gallery photo
            {upload((photo) =>
              c.gallery.push({ photo, caption: '', ta: '', group: 'haircut', after: '' }),
            )}
          </label>
          <h3>Instagram permissions</h3>
          <p>
            The local preview shows all candidates. Select only posts cleared for customer publication on
            the hosted site.
          </p>
          {media
            .filter((m) => m.group !== 'shop')
            .map((m) => (
              <div key={m.id}>
                <Tick
                  value={c.approved.includes(m.id)}
                  change={(v) =>
                    edit(
                      () =>
                        (c.approved = v ? [...c.approved, m.id] : c.approved.filter((x) => x !== m.id)),
                    )
                  }
                >
                  {m.en}
                </Tick>
                <a href={post(m)} target="_blank">
                  Preview ↗
                </a>
              </div>
            ))}
        </>
      )}
      {tab === 6 && (
        <>
          <div className="fields">
            {fields([
              ['phone', 'Call number (10 digits)'],
              ['whatsapp', 'WhatsApp (10 digits, blank to disable)'],
              ['address', 'Address', 'area'],
              ['addressTa', 'Address in Tamil', 'area'],
              ['title', 'Headline'],
              ['titleTa', 'Tamil headline'],
              ['tag', 'Second line'],
              ['tagTa', 'Tamil second line'],
              ['about', 'About', 'area'],
              ['aboutTa', 'Tamil about', 'area'],
            ])}
          </div>
          <h3>Homepage photo</h3>
          {pic(c.banner, (v) => edit(() => (c.banner = v || '/interior.webp')))}
          <label>
            Page introduction
            <select value={page} onChange={(e) => go(e.target.value)}>
              {titles.map((p) => (
                <option key={p} value={p}>
                  {pages[p][0]}
                </option>
              ))}
            </select>
          </label>
          {[0, 1].map((i) => (
            <Field
              key={i}
              label={i ? 'Tamil' : 'English'}
              type="area"
              value={c.content[page]?.[i] || ''}
              change={(v) =>
                edit(() => {
                  c.content[page] ??= ['', '']
                  c.content[page][i] = v
                })
              }
            />
          ))}
        </>
      )}
      {tab === 7 && (
        <>
          <p>
            Discount applies to service dates through the end date. Clear the date to stop the offer.
          </p>
          {fields([
            ['offer', 'Offer'],
            ['offerTa', 'Tamil offer'],
            ['discount', 'Percentage off', 'number'],
            ['until', 'Last day', 'date'],
          ])}
        </>
      )}
      {tab === 8 && messaging && <MessagingPanel config={messaging} />}
    </main>
  )
}
