'use client'
import { useState, useRef, useEffect } from 'react'
import {
  ArrowUpRight,
  ArrowDown,
  MapPin,
  Phone,
  Menu,
  X,
  Star,
  Scissors,
  CalendarDays,
  House,
  ChevronDown,
  ArrowRight,
  Plus,
} from 'lucide-react'
import {
  type Config,
  type Group,
  groups,
  categories,
  routeFor,
  showGroup,
  pages,
  instagram,
  maps,
  formatTime,
  active,
  day,
  today,
} from '@/lib/model'
import { url, faq, name } from '@/lib/site'
import { Gallery } from './Gallery'
import { Tool, Whatsapp } from './Art'
import Booking from './Booking'
import Ritual from './Ritual'
export default function Site({
  c,
  p,
  ta,
  group,
  preview,
}: {
  c: Config
  p: string
  ta: boolean
  group?: Group
  preview: boolean
}) {
  const t = (en: string, tm: string) => (ta ? tm : en),
    link = (v: string) => url(v, ta)
  const [menu, open] = useState(false),
    [drop, toggle] = useState(false)
  const services = c.services,
    available = categories.filter((k) => showGroup(c, k)),
    home = p === '/',
    groom = showGroup(c, 'groom')
  const head = useRef<HTMLElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const label = (v: string) => pages[v][+ta]
  const call = 'tel:+91' + c.phone,
    book = link('/booking'),
    wa = c.whatsapp ? 'https://wa.me/91' + c.whatsapp : call
  const top = ['/gallery', ...(groom ? ['/groom-makeup'] : []), '/pricing', '/contact']
  const nav = (v: string) => (
    <a key={v} href={link(v)} aria-current={p === v ? 'page' : undefined}>
      {label(v)}
    </a>
  )
  const detail = c.content[p]?.[+ta]
  const onHome = (v: string) => home || p === v
  useEffect(() => {
    const scroll = () => head.current?.classList.toggle('fixed', scrollY > 42)
    const outside = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) {
        open(false)
        toggle(false)
      }
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        open(false)
        toggle(false)
        trigger.current?.focus()
      }
    }
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => e.target.classList.toggle('seen', e.isIntersecting)),
    )
    document.querySelectorAll('.tool,.divider,.portrait,.ritual').forEach((el) => observer.observe(el))
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    document.addEventListener('click', outside)
    document.addEventListener('keydown', esc)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', scroll)
      document.removeEventListener('click', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [])
  const brand = (
    <a className="brand" href={link('/')} aria-label={name}>
      <img src="/logo.jpg" width="60" height="60" alt="" />
      <span>
        RAJA
        <br />
        BLACK & WHITE<small>SALON & SPA</small>
      </span>
    </a>
  )
  const rating = (
    <a href={maps} className="rating" target="_blank" rel="noreferrer">
      <Star fill="currentColor" size={17} /> 4.9 <i>/</i>{' '}
      {t('534 Google reviews', '534 கூகுள் விமர்சனங்கள்')}
    </a>
  )
  const directions = (
    <a href={maps} className="inline" target="_blank" rel="noreferrer">
      <MapPin size={17} />
      {t('Get directions', 'வழிகாட்டு')}
      <ArrowUpRight size={17} />
    </a>
  )
  const actions = (
    <div className="actions">
      <a className="btn" href={book}>
        {c.whatsapp ? <Whatsapp /> : <CalendarDays size={18} />}{' '}
        {c.whatsapp
          ? t('Book on WhatsApp', 'WhatsApp முன்பதிவு')
          : t('Book appointment', 'முன்பதிவு செய்ய')}
        <ArrowUpRight size={18} />
      </a>
      <a className="line" href={link('/services')}>
        {t('Explore services', 'சேவைகள்')} <ArrowUpRight size={18} />
      </a>
    </div>
  )
  const serviceSection = (
    <section className="wrap section" id="services">
      <div className="between">
        {home ? (
          <h2>{t('Our services', 'சேவைகள்')}</h2>
        ) : (
          <p>{t('Select a service to see the details.', 'விவரங்களுக்கு சேவையைத் தேர்வு செய்யவும்.')}</p>
        )}
        <a className="line" href={link('/pricing')}>
          {label('/pricing')} <ArrowUpRight />
        </a>
      </div>
      <div className="tiles">
        {available
          .filter((g) => !home || g !== 'groom')
          .map((g, i) => (
            <a key={g} href={link(routeFor(g))}>
              <small>0{i + 1}</small>
              {services.find((s) => s.group === g && s.photo) ? (
                <img loading="lazy" alt="" src={services.find((s) => s.group === g && s.photo)!.photo} />
              ) : (
                <Tool g={g} />
              )}
              <div className="between">
                <h3>{groups[g][+ta]}</h3>
                <ArrowUpRight />
              </div>
            </a>
          ))}
      </div>
    </section>
  )
  const about = (
    <section id="about" className="light">
      <div className="wrap split section">
        <figure className="portrait">
          <img
            src="/outside.webp"
            loading="lazy"
            alt={t(
              'Black & White Salon sign on Public Office Road',
              'பப்ளிக் ஆபீஸ் சாலையில் சலூனின் பெயர்ப் பலகை',
            )}
          />
        </figure>
        <div>
          <small className="kicker">{t('Velippalayam', 'வெளிப்பாளையம்')}</small>
          <h2>{t('Behind the chair', 'எங்கள் சலூன்')}</h2>
          <p>{ta ? c.aboutTa : c.about}</p>
          <a className="line" href={home ? link('/about') : book}>
            {home ? t('About the salon', 'எங்களைப் பற்றி') : label('/booking')} <ArrowUpRight />
          </a>
        </div>
      </div>
    </section>
  )
  const reviews = (
    <section className="light">
      <div className="wrap section centered">
        {rating}
        <blockquote>
          {t('“Good saloon with awesome atmosphere”', '“அருமையான சூழலுடன் கூடிய நல்ல சலூன்”')}
        </blockquote>
        <p>{t('Google review', 'கூகுள் விமர்சனம் · தமிழாக்கம்')}</p>
        <a href={home ? link('/reviews') : maps} className="line">
          {t('Read Google reviews', 'விமர்சனங்களைப் படிக்க')} <ArrowUpRight />
        </a>
      </div>
    </section>
  )
  const place = (
    <section className="wrap section split">
      <div>
        <small className="kicker">{t('Nagapattinam', 'நாகப்பட்டினம்')}</small>
        <h2>{t('Find us', 'வருக')}</h2>
        <p>{ta ? c.addressTa : c.address}</p>
        <a className="line" href={call}>
          <Phone size={15} /> +91 {c.phone.slice(0, 5)} {c.phone.slice(5)}
        </a>
        <div className="hours">
          {c.hours.map((h, i) => (
            <div key={i} className={'between ' + (i === day(today()) ? 'now' : '')}>
              <span>
                {t(
                  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i],
                  ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'][i],
                )}
              </span>
              {h.closed ? t('Closed', 'விடுமுறை') : formatTime(h.from) + ' – ' + formatTime(h.to)}
            </div>
          ))}
        </div>
        {c.holidays
          .filter((d) => d >= today())
          .map((d) => (
            <p key={d}>
              {d} · {t('Closed', 'விடுமுறை')}
            </p>
          ))}
        {directions}
      </div>
      <iframe
        title={t('Salon location', 'சலூன் இருக்கும் இடம்')}
        loading="lazy"
        className="map"
        src="https://www.google.com/maps?q=10.7758713,79.8406453&z=17&output=embed"
        allowFullScreen
      />
    </section>
  )
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header ref={head} className={(!home ? 'solid ' : '') + (menu ? 'opened' : '')}>
        <div className="top wrap">
          {brand}
          <nav className={menu ? 'expand' : ''}>
            <div className="drop">
              <button ref={trigger} aria-expanded={drop} onClick={() => toggle(!drop)}>
                {label('/services')} <ChevronDown size={15} />
              </button>
              {drop && (
                <div className="options">
                  {nav('/services')}
                  {available.map((g) => nav(routeFor(g)))}
                </div>
              )}
            </div>
            {top.map(nav)}
            {menu && ['/about', '/reviews', '/faq'].map(nav)}
          </nav>
          <div className="right">
            <a
              className="lang"
              href={url(p, !ta)}
              lang={ta ? 'en' : 'ta'}
              aria-label={t('தமிழில் பார்க்க', 'View in English')}
            >
              <span style={{ opacity: ta ? 0.75 : 1 }}>EN</span> / தமிழ்
            </a>
            <a className="btn" href={book}>
              {t('Book Now', 'முன்பதிவு')}
              <ArrowUpRight size={16} />
            </a>
            <button className="hamb" aria-label="Menu" aria-expanded={menu} onClick={() => open(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main">
        {home ? (
          <section className="hero">
            <img
              className="back"
              src={c.banner || '/interior.webp'}
              fetchPriority="high"
              alt={t(
                'Styling chair and mirror at Raja Black & White Salon',
                'ராஜா பிளாக் & ஒயிட் சலூனில் உள்ள நாற்காலியும் கண்ணாடியும்',
              )}
            />
            <div className="heroText wrap">
              <small className="kicker">
                {t('Nagapattinam  /  Tamil Nadu', 'நாகப்பட்டினம்  /  தமிழ்நாடு')}
              </small>
              <h1>
                {ta ? c.titleTa : c.title}
                <em>{ta ? c.tagTa : c.tag}</em>
              </h1>
              <p>
                {detail ||
                  t(
                    'Haircuts, styling and groom makeup in Velippalayam.',
                    'வெளிப்பாளையத்தில் முடி திருத்தம், சிகை மற்றும் மணமகன் அலங்காரம்.',
                  )}
              </p>
              {actions}
            </div>
            <div className="heroBottom wrap">
              {rating}
              <a href="#about" className="inline">
                <ArrowDown size={16} />
                {t('Scroll', 'கீழே')}
              </a>
              {directions}
            </div>
          </section>
        ) : (
          <div className="intro wrap">
            <div className="crumb">
              {nav('/')} / {group && <>{nav('/services')} / </>}
              {label(p)}
            </div>
            <h1>
              {p === '/groom-makeup' ? t('Groom makeup & wedding grooming', 'மணமகன் அலங்காரம்') : label(p)}
            </h1>
            {detail && <p>{detail}</p>}
          </div>
        )}
        {active(c) && (
          <div className="offer">
            {ta ? c.offerTa : c.offer} · {c.discount}% · {c.until}
          </div>
        )}
        {onHome('/about') && about}
        {p === '/about' && (
          <div className="wrap">
            <Ritual />
            {actions}
          </div>
        )}
        {home && (
          <div className="divider">
            <Scissors size={25} />
          </div>
        )}
        {onHome('/services') && serviceSection}
        {onHome('/groom-makeup') && groom && (
          <section className="wedding">
            <div className="wrap split section">
              <div>
                <small className="kicker">{t('Weddings', 'திருமணம்')}</small>
                <h2>{t('Ready for the big day', 'திருமண நாளுக்குத் தயார்')}</h2>
                <p>
                  {t(
                    'Planning your wedding look? Bring your outfit colours and a photo of the style you like. Ask about HD makeup and the time to set aside before the ceremony.',
                    'உங்கள் உடையின் நிறம், விரும்பும் தோற்றம் ஆகியவற்றைப் பகிருங்கள். எச்.டி. மேக்கப் மற்றும் தயாராகத் தேவைப்படும் நேரத்தைப் பற்றி கேளுங்கள்.',
                  )}
                </p>
                <a className="line" href={home ? link('/groom-makeup') : book + '?service=hd'}>
                  {home ? label('/groom-makeup') : t('Request a consultation', 'ஆலோசனை பெற')}
                  <ArrowUpRight />
                </a>
              </div>
              <Tool g="groom" />
            </div>
          </section>
        )}
        {(group || p === '/booking' || p === '/pricing') && (
          <Booking c={c} ta={ta} group={group} book={p === '/booking'} />
        )}
        {onHome('/gallery') && (
          <section className="wrap section">
            <div className="between">
              <h2>{t('From the salon', 'எங்கள் படைப்புகள்')}</h2>
              <a className="line" href={home ? link('/gallery') : instagram}>
                {home ? label('/gallery') : 'Instagram'} <ArrowUpRight />
              </a>
            </div>
            <Gallery c={c} ta={ta} preview={preview} home={home} />
          </section>
        )}
        {onHome('/reviews') && reviews}
        {onHome('/contact') && place}
        {p === '/faq' && (
          <div className="wrap section copy">
            {faq(c, ta).map(([q, a]) => (
              <details key={q}>
                <summary className="between">
                  {q}
                  <Plus />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        )}
        {p === '/terms' && (
          <section className="wrap copy section">
            <h2>{t('Requests and changes', 'கோரிக்கைகள் மற்றும் மாற்றங்கள்')}</h2>
            <p>
              {t(
                'An appointment request needs salon confirmation. A timed hold lasts 15 minutes. After it expires, please request a new time. Ask for a final quote before your visit. No online payment is collected here.',
                'சலூன் உறுதி செய்த பிறகே முன்பதிவு செல்லுபடியாகும். தேர்ந்தெடுத்த நேரம் 15 நிமிடங்கள் ஒதுக்கப்படும். அதன்பின் மீண்டும் கோரிக்கை அனுப்பவும். வருவதற்கு முன் கட்டணத்தை உறுதி செய்யவும். இங்கு பணம் பெறப்படுவதில்லை.',
              )}
            </p>
            <p>
              {t(
                'Change or cancel using the private link or by calling the salon. A change releases your previous time and requires fresh confirmation. Check any event-specific terms directly before agreeing to wedding arrangements.',
                'தனிப்பட்ட இணைப்பு அல்லது அழைப்பு மூலம் மாற்றலாம் அல்லது ரத்து செய்யலாம். மாற்றினால் பழைய நேரம் விடுவிக்கப்படும். மீண்டும் உறுதிப்படுத்த வேண்டும். திருமண ஏற்பாடுகளின் விதிகளை நேரடியாகக் கேட்டறியவும்.',
              )}
            </p>
          </section>
        )}
        {p === '/privacy-policy' && (
          <section className="wrap copy section">
            <h2>{t('Your appointment details', 'முன்பதிவு விவரங்கள்')}</h2>
            <p>
              {t(
                'The salon stores your name, phone, requested services, schedule and notes to handle your visit. Only include details needed for your appointment. Keep your private link safe. Anyone with it can view or change the request.',
                'சேவைக்காக உங்கள் பெயர், தொலைபேசி, சேவைகள், நேரம் மற்றும் குறிப்புகள் சேமிக்கப்படும். தேவையான தகவலை மட்டும் கொடுக்கவும். தனிப்பட்ட இணைப்பை பாதுகாக்கவும். இணைப்பு உள்ளவர்கள் பதிவைப் பார்க்கவும் மாற்றவும் முடியும்.',
              )}
            </p>
            <p>
              {t(
                'Google Maps and Instagram embeds may receive browser data. WhatsApp receives details if you use the chat link. This browser stores your selection and tracking link. Contact the salon about corrections or deletion.',
                'கூகுள் வரைபடம், இன்ஸ்டாகிராம் ஆகியவை உலாவித் தகவலைப் பெறலாம். WhatsApp இணைப்பில் விவரங்கள் பகிரப்படும். தேர்வும் பதிவு இணைப்பும் உலாவியில் சேமிக்கப்படும். திருத்த அல்லது நீக்க சலூனை அணுகவும்.',
              )}
            </p>
            {nav('/contact')}
          </section>
        )}
      </main>
      <footer>
        <div className="wrap">
          <div className="foot">
            {brand}
            <div>{['/about', '/services', '/pricing', '/gallery', '/reviews'].map(nav)}</div>
            <div>{['/booking', '/contact', '/faq', '/privacy-policy', '/terms'].map(nav)}</div>
            <div>
              <a href={instagram}>Instagram ↗</a>
              <a href="https://www.facebook.com/103231545795731">Facebook ↗</a>
              <a href="https://youtube.com/channel/UCecEBNoQdJQOw18WSTGIuXQ">YouTube ↗</a>
              <a href={call}>+91 {c.phone}</a>
              {directions}
            </div>
          </div>
          <div className="between bottom">
            <span>
              © {new Date().getFullYear()} {name}
            </span>
            <a href={link('/admin')}>{t('Staff login', 'ஊழியர் உள்நுழைவு')}</a>
          </div>
        </div>
      </footer>
      <nav className="dock">
        <a href={link('/')}>
          <House />
          {label('/')}
        </a>
        <a href={link('/services')}>
          <Scissors />
          {label('/services')}
        </a>
        <a href={book}>
          <CalendarDays />
          {t('Book now', 'முன்பதிவு')}
        </a>
        <a href={wa}>
          {c.whatsapp ? <Whatsapp /> : <Phone />}
          {c.whatsapp ? 'WhatsApp' : t('Call', 'அழைப்பு')}
        </a>
        <a href={maps}>
          <MapPin />
          {t('Directions', 'வழி')}
        </a>
      </nav>
    </>
  )
}
