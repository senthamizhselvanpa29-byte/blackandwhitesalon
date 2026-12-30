'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, Pause, Play } from 'lucide-react'
import { money, routeFor, type Service } from '@/lib/model'
import { matchesService } from '@/lib/catalog'
import { url } from '@/lib/site'

export function Services({
  services,
  ta,
  detail,
}: {
  services: Service[]
  ta: boolean
  detail?: string
}) {
  const [query, search] = useState('')
  const [playing, play] = useState(false)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => play(!motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])
  const filtered = services.filter((s) => matchesService(s, query))
  const placeholder = ta ? 'சேவைகளைத் தேடு' : 'Search services'
  return (
    <section className="collection">
      <div className="wrap menuBar">
        <h1>{ta ? 'சேவைகள்' : 'Services'}</h1>
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label={placeholder}
            placeholder={placeholder}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <span aria-live="polite">
          {filtered.length} {ta ? 'சேவைகள்' : filtered.length === 1 ? 'service' : 'services'}
        </span>
        <a href={url('/pricing', ta)}>
          {ta ? 'விலைப் பட்டியல்' : 'Pricing'} <ArrowUpRight size={16} />
        </a>
        <a href={url('/booking', ta)}>
          {ta ? 'முழுப் பட்டியல்' : 'Full menu'} <ArrowUpRight size={16} />
        </a>
      </div>
      {detail && <p className="wrap">{detail}</p>}
      {filtered.length ? (
        <Shelf
          key={query}
          services={filtered}
          ta={ta}
          playing={playing}
          toggle={() => play((p) => !p)}
        />
      ) : (
        <p className="wrap">{ta ? 'வேறு பெயரில் தேடவும்.' : 'No matching services. Try another name.'}</p>
      )}
    </section>
  )
}

function Shelf({
  services,
  ta,
  playing,
  toggle,
}: {
  services: Service[]
  ta: boolean
  playing: boolean
  toggle: () => void
}) {
  const [index, select] = useState(0)
  const [pressed, setPressed] = useState(false)
  const drag = useRef<number | null>(null),
    moved = useRef(false)
  const [shift, move] = useState(0)
  const count = services.length
  const item = services[index]
  const nav = useRef<HTMLDivElement>(null)
  // A held pointer protects the chosen booking link and suspends the timer during drags.
  useEffect(() => {
    if (!pressed) return
    const release = () => {
      drag.current = null
      move(0)
      setPressed(false)
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('blur', release)
    }
  }, [pressed])
  useEffect(() => {
    if (!playing || count < 2 || pressed) return
    let timer = 0
    const schedule = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = window.setTimeout(() => select((i) => (i + 1) % count), 4500)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [count, playing, index, pressed])
  useEffect(() => {
    const rail = nav.current
    const tab = rail?.children[index] as HTMLElement | undefined
    if (rail && tab && rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({
        left: tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2,
        behavior: index === 0 ? 'instant' : 'auto',
      })
    }
  }, [index])
  if (!item) return null
  const number = (i: number) => String(i + 1).padStart(2, '0')
  const go = (n: number) => {
    select((n + count) % count)
  }
  const label = (s: Service) => (ta ? s.ta : s.name)
  const book = url('/booking', ta) + '?service=' + encodeURIComponent(item.id)
  const offset = (i: number) => {
    const delta = (i - index + count) % count
    return delta > count / 2 ? delta - count : delta
  }
  return (
    <section
      className="collectionStage"
      onPointerDownCapture={(e) => {
        if (e.button === 0 && e.isPrimary) setPressed(true)
      }}
      aria-label={ta ? 'சேவையைத் தேர்வு செய்யவும்' : 'Choose a service'}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          go(index + (e.key === 'ArrowLeft' ? -1 : 1))
        }
      }}
    >
      <div className="serviceRail wrap">
        {count > 1 && (
          <button
            className="autoService"
            onClick={toggle}
            aria-label={
              playing
                ? ta
                  ? 'சேவைக் காட்சியை நிறுத்து'
                  : 'Pause services'
                : ta
                  ? 'சேவைக் காட்சியை இயக்கு'
                  : 'Play services'
            }
          >
            {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>
        )}
        <div className="serviceNav" ref={nav}>
          {services.map((s, i) => (
            <button key={s.id} aria-pressed={index === i} onClick={() => go(i)}>
              <span>{number(i)}</span>
              {label(s)}
            </button>
          ))}
        </div>
      </div>
      <div
        className={'shelf' + (shift ? ' dragging' : '')}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          drag.current = e.clientX
          moved.current = false
        }}
        onPointerMove={(e) => {
          if (drag.current === null) return
          const delta = e.clientX - drag.current
          if (Math.abs(delta) > 7) {
            moved.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            move(Math.max(-100, Math.min(100, delta)))
          }
        }}
        onPointerCancel={() => {
          drag.current = null
          move(0)
        }}
        onPointerUp={(e) => {
          if (drag.current === null) return
          const dx = e.clientX - drag.current
          if (Math.abs(dx) > 36) go(index + (dx < 0 ? 1 : -1))
          drag.current = null
          move(0)
        }}
        onClickCapture={(e) => {
          if (moved.current && e.detail) {
            e.preventDefault()
            e.stopPropagation()
          }
          moved.current = false
        }}
      >
        <div className="arc" style={{ transform: 'translateX(' + shift + 'px)' }}>
          {services.map((s, i) => {
            const r = offset(i),
              dist = Math.abs(r),
              side = Math.sign(r)
            const style = {
              '--dx': side * (dist === 1 ? 98 : dist === 2 ? 176 : 234) + '%',
              '--depth': -dist * 155 + 'px',
              '--angle': -side * (dist === 1 ? 32 : 50) + 'deg',
              '--shade': dist * 0.22,
              visibility: dist > 2 ? 'hidden' : 'visible',
              opacity: dist > 2 ? 0 : 1,
            } as CSSProperties
            return (
              <button
                className="album"
                style={style}
                key={s.id}
                data-center={r === 0}
                tabIndex={r === 0 ? 0 : -1}
                aria-label={r === 0 ? (ta ? 'முன்பதிவு செய்ய ' : 'Book ') + label(s) : label(s)}
                onClick={() => {
                  if (r === 0) location.assign(book)
                  else go(i)
                }}
                onPointerMove={(e) => {
                  if (r || e.pointerType !== 'mouse' || drag.current !== null) return
                  const el = e.currentTarget,
                    box = el.getBoundingClientRect()
                  el.style.setProperty('--tilt', ((e.clientX - box.left) / box.width - 0.5) * 14 + 'deg')
                  el.style.setProperty('--lean', (0.5 - (e.clientY - box.top) / box.height) * 10 + 'deg')
                }}
                onPointerLeave={(e) => {
                  e.currentTarget.style.removeProperty('--tilt')
                  e.currentTarget.style.removeProperty('--lean')
                }}
              >
                <span className="spine" />
                <span className="edge" />
                <span className="cover">
                  {s.photo && dist <= 3 ? (
                    <img src={s.photo} alt="" draggable={false} />
                  ) : (
                    <strong>{label(s)}</strong>
                  )}
                  <small>
                    {number(i)}
                    {r === 0 && ' / ' + number(count - 1)}
                  </small>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="serviceCaption wrap">
        <button
          disabled={count === 1}
          aria-label={ta ? 'முந்தைய சேவை' : 'Previous service'}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft />
        </button>
        <div className="serviceDescriptions" aria-live={playing ? 'off' : 'polite'}>
          {services.map((s) => (
            <div key={s.id} aria-hidden={s.id !== item.id}>
              <h2>{label(s)}</h2>
              <p>{ta ? s.tamil : s.detail}</p>
              {(s.price !== null || s.minutes) && (
                <p>
                  {money(s.price, ta)} {s.minutes && ' · ' + s.minutes + (ta ? ' நிமிடம்' : ' min')}
                </p>
              )}
            </div>
          ))}
        </div>
        <button
          disabled={count === 1}
          aria-label={ta ? 'அடுத்த சேவை' : 'Next service'}
          onClick={() => go(index + 1)}
        >
          <ArrowRight />
        </button>
      </div>
      <div className="actions shelfActions">
        <a className="btn" href={book}>
          {ta ? 'முன்பதிவு செய்ய' : 'Book this service'} <ArrowUpRight size={18} />
        </a>
        <a className="line" href={url(routeFor(item.group), ta)}>
          {ta ? 'விவரங்கள்' : 'Service details'} <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  )
}
