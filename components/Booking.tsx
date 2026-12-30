'use client'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Plus, Minus, Play, Pause } from 'lucide-react'
import { matchesService } from '@/lib/catalog'
import { ServiceFilm } from './ServiceFilm'
import {
  categories,
  showGroup,
  groups,
  today,
  day,
  startAt,
  formatTime,
  estimate,
  money,
  type Group,
  type Config,
  type PublicBooking,
} from '@/lib/model'
import { api, calendar, message } from '@/lib/client'
import { url } from '@/lib/site'
import { Whatsapp } from './Art'
type Times = { ready: boolean; closed: boolean; slots: string[]; rev: number }
type Ticket = { ref: string; token: string }
export default function Booking({
  c,
  ta,
  group,
  book,
  demo,
  autoAlerts,
}: {
  c: Config
  ta: boolean
  group?: Group
  book: boolean
  demo: boolean
  autoAlerts: boolean
}) {
  const t = (en: string, tm: string) => (ta ? tm : en)
  const [query, search] = useState(''),
    [filter, choose] = useState<string>(group || ''),
    [ids, pick] = useState<string[]>([]),
    [date, setDate] = useState(today()),
    [time, setTime] = useState(''),
    [staff, setStaff] = useState('')
  const [times, slots] = useState<Times>(),
    [ticket, track] = useState<Ticket>(),
    [booking, view] = useState<PublicBooking>(),
    [moving, move] = useState(false),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [copied, copy] = useState(false),
    [check, review] = useState(false)
  const list = c.services.filter((s) => ids.includes(s.id)),
    total = estimate(list, c, date)
  const links = url('/booking', ta),
    key = ids.join(','),
    current = booking && ticket
  const allowed = c.staff.filter((p) => list.every((s) => p.skills.includes(s.group)))
  const filtered = c.services.filter((s) => (!filter || s.group === filter) && matchesService(s, query))
  const [preview, focusPhoto] = useState('')
  const [playing, play] = useState(false)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => play(!motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])
  const featured =
    list.find((s) => s.id === ids.at(-1)) || filtered.find((s) => s.id === preview) || filtered[0]
  const photoControl = (
    <button type="button" className="filmToggle" onClick={() => play(!playing)}>
      {playing ? <Pause size={14} /> : <Play size={14} />}
      {playing ? t('Pause photos', 'நிறுத்து') : t('Play photos', 'இயக்கு')}
    </button>
  )
  const [data, form] = useState({ name: '', phone: '', note: '', trap: '', whatsappConsent: false })
  const label = (status: PublicBooking['status']) =>
    ({
      confirmed: t('Confirmed', 'உறுதி செய்யப்பட்டது'),
      pending: t('Awaiting confirmation', 'உறுதிப்படுத்தப்படவில்லை'),
      requested: t('Request received', 'கோரிக்கை பெறப்பட்டது'),
      cancelled: t('Cancelled', 'ரத்து செய்யப்பட்டது'),
      completed: t('Completed', 'முடிந்தது'),
      expired: t('Hold expired', 'நேர ஒதுக்கீடு முடிந்தது'),
    })[status]
  const err = (e: Error) =>
    warn(ta ? 'இதைச் செய்ய முடியவில்லை. விவரங்களைச் சரிபார்க்கவும். ' + e.message : e.message)
  function update(next: string[]) {
    pick(next)
    sessionStorage.setItem('selection', next.join(','))
    setTime('')
    setStaff('')
    slots(undefined)
    warn('')
    review(false)
  }
  useEffect(() => {
    for (let n = 0; n <= 90; n++) {
      const d = today(Date.now() + 86400000 * n),
        h = c.hours[day(d)]
      if (!h.closed && !c.holidays.includes(d) && startAt(d, h.to) > Date.now() + c.notice * 60000) {
        setDate(d)
        break
      }
    }
    const id = new URLSearchParams(location.search).get('service')
    const list = (id ? [id] : (sessionStorage.getItem('selection') || '').split(',')).filter((k) =>
      c.services.some((s) => s.id === k),
    )
    update(list)
    if (!demo && book && location.hash.startsWith('#track=')) {
      const [ref, token] = location.hash.slice(7).split('.')
      if (ref && token) track({ ref, token })
    }
  }, [])
  useEffect(() => {
    if (!ticket) return
    let alive = true
    const refresh = () =>
      api('status', ticket)
        .then((r) => {
          if (alive) view(r.booking)
        })
        .catch((e) => {
          if (alive) err(e)
        })
    refresh()
    const timer = setInterval(refresh, 15000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [ticket])
  useEffect(() => {
    if (demo || !book || !key || (current && !moving)) return
    let alive = true
    const load = () =>
      api('slots', { date, ids, staff })
        .then((r) => {
          if (alive) {
            slots(r)
            setTime((v) => (r.slots.includes(v) ? v : ''))
          }
        })
        .catch((e) => {
          if (alive) {
            slots(undefined)
            err(e)
          }
        })
    load()
    const timer = setInterval(load, 15000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [key, date, staff, book, !!current, moving, demo])
  async function act(op: string) {
    if (busy) return
    wait(true)
    warn('')
    try {
      const r = await api(
        op,
        op === 'book'
          ? { ...data, ids, date, staff, time, rev: times?.rev, lang: ta ? 'ta' : 'en' }
          : { ...ticket, date, time, staff },
      )
      if (op === 'book') {
        const v = { token: r.token, ref: r.booking.ref }
        track(v)
        const hash = '#track=' + v.ref + '.' + v.token
        history.replaceState(null, '', links + hash)
        sessionStorage.setItem('tracking', hash)
        update([])
      }
      view(r.booking)
      move(false)
      window.scrollTo(0, 0)
    } catch (e) {
      err(e as Error)
      review(false)
    } finally {
      wait(false)
    }
  }
  const contact = (
    <a className="line" href={'tel:+91' + c.phone}>
      {t('Call', 'அழைக்க')} +91 {c.phone}
    </a>
  )
  const errorBox = error && (
    <p role="alert" className="error">
      {error}
      <br />
      {contact}
    </p>
  )
  const duration = (n: number | null) =>
    n ? n + t(' min', ' நிமிடம்') : t('Duration on request', 'நேரம் விசாரிக்கவும்')
  const schedule = (
    <div className="fields">
      <label>
        {t('Preferred date', 'விரும்பும் தேதி')}
        <input
          type="date"
          required
          min={today()}
          max={today(Date.now() + 90 * 86400000)}
          value={date}
          onChange={(e) => {
            setDate(e.target.value)
            setTime('')
            slots(undefined)
            warn('')
          }}
        />
      </label>
      {allowed.length > 0 && (
        <label>
          {t('Stylist', 'சிகை அலங்கார நிபுணர்')}
          <select
            value={staff}
            onChange={(e) => {
              setStaff(e.target.value)
              setTime('')
              slots(undefined)
            }}
          >
            <option value="">{t('Any available stylist', 'யாராக இருந்தாலும்')}</option>
            {allowed.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {!demo &&
        date &&
        (!times ? (
          <p>{t('Checking availability…', 'நேரம் சரிபார்க்கப்படுகிறது…')}</p>
        ) : times.closed ? (
          <p>{t('Closed. Choose another date.', 'விடுமுறை. மற்றொரு தேதியைத் தேர்வு செய்யவும்.')}</p>
        ) : !times.ready ? (
          <p>
            {t(
              'Send your preferred date. The salon will confirm timing and price with you by phone.',
              'விரும்பும் தேதியை அனுப்புங்கள். சலூன் நேரத்தையும் கட்டணத்தையும் தொலைபேசியில் உறுதி செய்யும்.',
            )}
          </p>
        ) : (
          <div className="full">
            <p>
              {times.slots.length
                ? t('Available times · IST', 'கிடைக்கும் நேரம் · IST')
                : t('No slots. Choose a different date.', 'வேறு தேதியைத் தேர்வு செய்யவும்.')}
            </p>
            {times.slots.map((v) => (
              <button
                key={v}
                className="chip"
                aria-pressed={v === time}
                type="button"
                onClick={() => setTime(v)}
              >
                {formatTime(v)}
              </button>
            ))}
          </div>
        ))}
    </div>
  )
  const disabled = busy || !times || times.closed || (times.ready && !time) || !date
  if (current && booking)
    return (
      <section className="wrap section receipt">
        <div className="receiptImages">
          {c.services
            .filter((s) => booking.ids.includes(s.id) && s.photo)
            .map((s) => (
              <div className="receiptFilm" key={s.id}>
                <ServiceFilm service={s} ta={ta} playing={playing} />
              </div>
            ))}
        </div>
        <div className="receiptCopy">
          {c.services.some((s) => booking.ids.includes(s.id) && (s.slides?.length || 0) > 1) &&
            photoControl}
          <small className="kicker">{booking.ref}</small>
          <h2 aria-live="polite">{label(booking.status)}</h2>
          <p>
            {booking.items.join(' + ')}
            <br />
            {booking.date} {formatTime(booking.time)} · {money(booking.price, ta)} ·{' '}
            {duration(booking.minutes)}
          </p>
          {booking.status === 'pending' && (
            <p>
              {t('Hold ends at', 'நேர ஒதுக்கீடு முடிவு')}{' '}
              {new Date(booking.hold).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </p>
          )}
          {['pending', 'requested'].includes(booking.status) && (
            <p>
              {t(
                'This is a request. Wait for the salon to confirm before visiting.',
                'இது கோரிக்கை மட்டுமே. சலூன் உறுதி செய்த பின் வரவும்.',
              )}
            </p>
          )}
          <div className="actions">
            {!autoAlerts &&
              (c.whatsapp || c.phone === '8098849050') &&
              ['pending', 'requested'].includes(booking.status) && (
                <a
                  className="btn"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    'https://wa.me/91' +
                    (c.whatsapp || c.phone) +
                    '?text=' +
                    encodeURIComponent(message(booking, ta))
                  }
                >
                  <Whatsapp />
                  {t('Share request on WhatsApp', 'WhatsApp மூலம் கோரிக்கையைப் பகிரவும்')}
                </a>
              )}
            {contact}
            <button
              className="line"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href)
                  copy(true)
                } catch {
                  warn(t('Bookmark this page', 'இந்தப் பக்கத்தைச் சேமிக்கவும்'))
                }
              }}
            >
              {copied
                ? t('Copied', 'நகலெடுக்கப்பட்டது')
                : t('Copy private tracking link', 'தனிப்பட்ட இணைப்பை நகலெடு')}
            </button>
            {booking.status === 'confirmed' && (
              <button className="line" onClick={() => calendar(booking)}>
                {t('Add calendar reminder', 'நினைவூட்டல் சேர்')}
              </button>
            )}
          </div>
          {['confirmed', 'pending', 'requested'].includes(booking.status) && (
            <>
              <hr />
              <div className="actions">
                <button
                  className="line"
                  onClick={() => {
                    update(booking.ids)
                    setDate(booking.date)
                    move(!moving)
                  }}
                >
                  {t('Change date', 'தேதியை மாற்ற')}
                </button>
                <button
                  className="line"
                  disabled={busy}
                  onClick={() => {
                    if (confirm(t('Cancel this visit?', 'ரத்து செய்யவா?'))) act('cancel')
                  }}
                >
                  {t('Cancel request', 'ரத்து செய்ய')}
                </button>
              </div>
              {moving && (
                <>
                  {schedule}
                  <p>
                    {t(
                      'This releases your old time and requests a new confirmation.',
                      'பழைய நேரம் ரத்து செய்யப்பட்டு மீண்டும் உறுதிப்படுத்த வேண்டும்.',
                    )}
                  </p>
                  <button className="btn" disabled={disabled} onClick={() => act('move')}>
                    {t('Request change', 'மாற்றம் கோரவும்')}
                  </button>
                </>
              )}
            </>
          )}
          {errorBox}
          <p>
            <a href={links}>{t('New booking', 'புதிய முன்பதிவு')} ↗</a>
          </p>
        </div>
      </section>
    )
  if (ticket)
    return (
      <section className="wrap section">
        {errorBox || t('Checking…', 'சரிபார்க்கப்படுகிறது…')}{' '}
        <a href={links}>{t('Start again', 'மீண்டும் தொடங்கு')}</a>
      </section>
    )
  return (
    <section className={'wrap section ' + (group ? 'catalog' : 'cartLayout')}>
      <div className="bookingMenu">
        <div className="bookingHeading">
          {book ? (
            <h2>{t('Choose your services', 'சேவைகளைத் தேர்வு செய்யவும்')}</h2>
          ) : (
            <span>
              {filtered.length} {t('services', 'சேவைகள்')}
            </span>
          )}
          {filtered.some((s) => (s.slides?.length || 0) > 1) && photoControl}
        </div>
        {!group && (
          <div className="filters">
            <input
              type="search"
              aria-label={t('Search services', 'சேவைகளைத் தேடு')}
              placeholder={t('Search services', 'சேவைகளைத் தேடு')}
              value={query}
              onChange={(e) => {
                search(e.target.value)
                focusPhoto('')
              }}
            />
            <select
              aria-label={t('Category', 'வகை')}
              value={filter}
              onChange={(e) => {
                choose(e.target.value)
                focusPhoto('')
              }}
            >
              <option value="">{t('All services', 'அனைத்து சேவைகள்')}</option>
              {categories
                .filter((g) => showGroup(c, g))
                .map((g) => (
                  <option key={g} value={g}>
                    {groups[g][+ta]}
                  </option>
                ))}
            </select>
          </div>
        )}
        {!filtered.length && <p>{t('No matching services.', 'சேவை இல்லை.')}</p>}
        {categories.map((g) => {
          const options = filtered.filter((s) => s.group === g)
          if (!options.length) return null
          return (
            <div key={g} className="bookingGroup">
              {!group && (
                <h3>
                  {groups[g][+ta]} <small>{String(options.length).padStart(2, '0')}</small>
                </h3>
              )}
              {options.map((s, i) => (
                <button
                  type="button"
                  className="service"
                  key={s.id}
                  aria-pressed={ids.includes(s.id)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') focusPhoto(s.id)
                  }}
                  onFocus={() => focusPhoto(s.id)}
                  onClick={() =>
                    update(ids.includes(s.id) ? ids.filter((k) => k !== s.id) : [...ids, s.id])
                  }
                >
                  {s.photo && (
                    <ServiceFilm service={s} ta={ta} playing={playing} thumbnail stagger={i + 1} />
                  )}
                  <span className="serviceCopy">
                    <strong>{ta ? s.ta : s.name}</strong>
                    <span>{ta ? s.tamil : s.detail}</span>
                    <b>
                      {s.price === null && !s.minutes ? (
                        t('Price & time on request', 'கட்டணம் மற்றும் நேரம் விசாரிக்கவும்')
                      ) : (
                        <>
                          {money(s.price, ta)} · {duration(s.minutes)}
                        </>
                      )}
                    </b>
                  </span>
                  {ids.includes(s.id) ? <Check /> : <Plus />}
                </button>
              ))}
            </div>
          )
        })}
        {filtered.filter((v) => v.package).length >= 2 && (
          <details>
            <summary>{t('Compare packages', 'தொகுப்புகளை ஒப்பிடுக')}</summary>
            <div className="packages">
              {filtered
                .filter((s) => s.package)
                .map((s) => (
                  <div key={s.id}>
                    <h3>{ta ? s.ta : s.name}</h3>
                    <p>
                      {money(s.price, ta)} · {duration(s.minutes)}
                    </p>
                    <p>{ta ? s.tamil : s.detail}</p>
                  </div>
                ))}
            </div>
          </details>
        )}
        {!!list.length && (
          <a className="jumpCart btn" href="#visit">
            {t('Continue', 'தொடர்க')} · {list.length} ↓
          </a>
        )}
      </div>
      <aside id="visit" className="cart">
        {featured?.photo && (
          <ServiceFilm key={featured.id} service={featured} ta={ta} playing={playing} />
        )}
        <h3>{t('Your visit', 'உங்கள் வருகை')}</h3>
        {!list.length && <p>{t('Tap + to add a service.', 'சேவையைச் சேர்க்க + அழுத்தவும்.')}</p>}
        {list.map((s) => (
          <button
            key={s.id}
            className="between selected"
            aria-label={ta ? s.ta + ' நீக்கவும்' : 'Remove ' + s.name}
            onClick={() => update(ids.filter((i) => i !== s.id))}
          >
            {ta ? s.ta : s.name}
            <Minus size={16} />
          </button>
        ))}
        {!!list.length && (
          <p>
            {money(total.price, ta)} · {duration(total.minutes)}
          </p>
        )}
        {!book ? (
          <a href={links} className="btn">
            {t('Book appointment', 'முன்பதிவு செய்ய')}
            <ArrowUpRight size={17} />
          </a>
        ) : demo ? (
          <>
            {!!ids.length && schedule}
            <p>
              {t(
                'Demo only. Call the salon to confirm your date, time and price.',
                'இது மாதிரிப் பக்கம். தேதி, நேரம் மற்றும் கட்டணத்தை உறுதிப்படுத்த சலூனை அழைக்கவும்.',
              )}
            </p>
          </>
        ) : (
          !!ids.length && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (check) act('book')
                else review(true)
              }}
            >
              {!check ? (
                <>
                  {schedule}
                  <label>
                    {t('Name', 'பெயர்')}
                    <input
                      required
                      autoComplete="name"
                      minLength={2}
                      maxLength={120}
                      value={data.name}
                      onChange={(e) => form({ ...data, name: e.target.value })}
                    />
                  </label>
                  <label>
                    {t('Mobile number', 'கைபேசி எண்')} (+91)
                    <input
                      type="tel"
                      autoComplete="tel-national"
                      required
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      placeholder="9876543210"
                      value={data.phone}
                      onChange={(e) => {
                        let v = e.target.value.replace(/\D/g, '')
                        if (v.length > 10) v = v.replace(/^(91|0)/, '')
                        form({ ...data, phone: v.slice(0, 10), whatsappConsent: false })
                      }}
                    />
                  </label>
                  <label>
                    {t('Preferred time or notes', 'விரும்பும் நேரம் அல்லது குறிப்புகள்')}
                    <textarea
                      maxLength={700}
                      value={data.note}
                      onChange={(e) => form({ ...data, note: e.target.value })}
                    />
                  </label>
                  <label className="tick notifyOpt">
                    <input
                      type="checkbox"
                      checked={data.whatsappConsent}
                      onChange={(e) => form({ ...data, whatsappConsent: e.target.checked })}
                    />
                    {t(
                      'Allow Raja Black & White to send appointment confirmations and time changes to this number on WhatsApp (optional).',
                      'முன்பதிவு உறுதி மற்றும் நேர மாற்றங்களை இந்த எண்ணுக்கு WhatsApp மூலம் அனுப்ப ராஜா பிளாக் & ஒயிட் சலூனுக்கு அனுமதி அளிக்கிறேன் (விருப்பம்).',
                    )}
                  </label>
                  <input
                    hidden
                    tabIndex={-1}
                    autoComplete="off"
                    value={data.trap}
                    onChange={(e) => form({ ...data, trap: e.target.value })}
                  />
                  <button className="btn" disabled={disabled}>
                    {t('Review request', 'சரிபார்க்கவும்')}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {data.name} · +91 {data.phone}
                    <br />
                    {date} {formatTime(time)} {allowed.find((p) => p.id === staff)?.name}
                    <br />
                    {data.note}
                    {data.whatsappConsent && (
                      <>
                        <br />
                        {t('WhatsApp updates allowed', 'WhatsApp அறிவிப்புகளுக்கு அனுமதி அளிக்கப்பட்டது')}
                      </>
                    )}
                  </p>
                  <p>
                    {t(
                      'Send these details to the salon for confirmation.',
                      'உறுதிப்படுத்த இந்த விவரங்களைச் சலூனுக்கு அனுப்பவும்.',
                    )}{' '}
                    <a href={url('/privacy-policy', ta)} target="_blank">
                      {t('Privacy', 'தனியுரிமை')} ↗
                    </a>
                  </p>
                  <button type="button" onClick={() => review(false)} className="line">
                    {t('Edit', 'திருத்து')}
                  </button>{' '}
                  <button className="btn" disabled={disabled}>
                    {t('Send request', 'கோரிக்கை அனுப்பு')}
                  </button>
                </>
              )}
            </form>
          )
        )}
        {errorBox}
        <p>{contact}</p>
        {book && !demo && (
          <button
            className="line"
            onClick={() => {
              const hash = sessionStorage.getItem('tracking')
              if (hash) {
                location.hash = hash
                location.reload()
              } else
                warn(
                  t(
                    'Open your saved private link or call the salon.',
                    'தனிப்பட்ட இணைப்பைத் திறக்கவும் அல்லது அழைக்கவும்.',
                  ),
                )
            }}
          >
            {t('Track last request', 'கடைசி பதிவின் நிலை')}
          </button>
        )}
      </aside>
    </section>
  )
}
