'use client'
import { useState, useRef, useEffect } from 'react'
import {
  ArrowUpRight,
  MapPin,
  Phone,
  Menu,
  X,
  Star,
  Scissors,
  CalendarDays,
  House,
  Plus,
} from 'lucide-react'
import {
  type Config,
  type Group,
  showGroup,
  pages,
  maps,
  formatTime,
  active,
  day,
  today,
} from '@/lib/model'
import { url, faq, name } from '@/lib/site'
import { photos } from '@/lib/photos'
import { Gallery } from './Gallery'
import { Whatsapp } from './Art'
import Booking from './Booking'
import { Showcase } from './Showcase'
import { Services } from './Services'
import type { Look } from '@/lib/portfolio'
export default function Site({
  c,
  p,
  ta,
  group,
  looks,
  demo,
  autoAlerts,
}: {
  c: Config
  p: string
  ta: boolean
  group?: Group
  looks: Look[]
  demo: boolean
  autoAlerts: boolean
}) {
  const t = (en: string, tm: string) => (ta ? tm : en),
    link = (v: string) => url(v, ta)
  const [menu, open] = useState(false)
  const services = c.services,
    home = p === '/',
    groom = showGroup(c, 'groom')
  const head = useRef<HTMLElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const label = (v: string) => pages[v][+ta]
  const call = 'tel:+91' + c.phone,
    book = link('/booking')
  const top = [
    '/services',
    '/gallery',
    ...(groom ? ['/groom-makeup'] : []),
    '/pricing',
    '/about',
    '/contact',
  ]
  const nav = (v: string) => (
    <a key={v} href={link(v)} aria-current={p === v ? 'page' : undefined}>
      {label(v)}
    </a>
  )
  const detail = c.content[p]?.[+ta]
  const aboutImage = photos.team ?? photos.front
  const groomImage = services.find((s) => s.group === 'groom' && s.photo)?.photo
  const weddingMenu = ['bridal', 'hd', 'reception', 'wedding'].flatMap((id) =>
    services.filter((s) => s.id === id),
  )
  const weddingPortrait = weddingMenu.find((s) => s.id === 'hd')?.photo
  const weddingProfile = looks.find((v) => v.id === 'DOWDMB6DOJP')?.photo
  useEffect(() => {
    const scroll = () => head.current?.classList.toggle('fixed', scrollY > 42)
    const outside = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) {
        open(false)
      }
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        open(false)
        if (menu) trigger.current?.focus()
      }
    }
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => e.target.classList.toggle('seen', e.isIntersecting)),
    )
    document.querySelectorAll('.divider,.portrait').forEach((el) => observer.observe(el))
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
  }, [menu])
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
  const about = (
    <section id="about" className="light">
      <div className={aboutImage ? 'wrap split section' : 'wrap section'}>
        {aboutImage && (
          <figure className={photos.team ? 'portrait' : 'signboard'}>
            <img src={aboutImage.photo} alt={t(aboutImage.caption, aboutImage.ta)} />
          </figure>
        )}
        <div>
          <small className="kicker">{t('Velippalayam', 'வெளிப்பாளையம்')}</small>
          <h2>{t('Behind the chair', 'எங்கள் சலூன்')}</h2>
          <p>{ta ? c.aboutTa : c.about}</p>
          {actions}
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
        <a href={maps} className="line">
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
        {t('Skip to content', 'உள்ளடக்கத்திற்குச் செல்ல')}
      </a>
      <header ref={head} className={(!home ? 'solid ' : '') + (menu ? 'opened' : '')}>
        <div className="top wrap">
          {brand}
          <nav className={menu ? 'expand' : ''}>
            {top.map(nav)}
            {menu && ['/reviews', '/faq'].map(nav)}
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
            <button
              className="hamb"
              ref={trigger}
              aria-label={t('Menu', 'பட்டி')}
              aria-expanded={menu}
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" className={home ? 'landing' : undefined}>
        {home ? (
          <Showcase c={c} ta={ta} looks={looks} rating={rating}>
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
                    'Haircuts, styling and wedding makeup in Velippalayam.',
                    'வெளிப்பாளையத்தில் முடி திருத்தம், சிகை மற்றும் திருமண அலங்காரம்.',
                  )}
              </p>
              {actions}
              {weddingMenu.length > 0 && (
                <a className="weddingShortcut" href="#weddings">
                  {t('Bridal & HD makeup', 'மணமகள் மற்றும் எச்.டி. மேக்கப்')} <span aria-hidden="true">↓</span>
                </a>
              )}
            </div>
          </Showcase>
        ) : (
          p !== '/services' && (
            <div
              className={'intro wrap' + (p === '/gallery' || p === '/booking' ? ' compactIntro' : '')}
            >
              <div className="crumb">
                {nav('/')} / {group && <>{nav('/services')} / </>}
                {label(p)}
              </div>
              <h1>
                {p === '/groom-makeup'
                  ? t('Bridal & HD groom makeup', 'மணமகள் மற்றும் மணமகன் அலங்காரம்')
                  : label(p)}
              </h1>
              {detail && <p>{detail}</p>}
            </div>
          )
        )}
        {home && weddingMenu.length > 0 && (
          <section className="weddingEdit wrap" id="weddings">
            <div>
              <small className="kicker">{t('Wedding services', 'திருமணச் சேவைகள்')}</small>
              <h2>
                {t('Bridal & HD', 'மணமகள் மற்றும் எச்.டி.')} <em>{t('makeup', 'மேக்கப்')}</em>
              </h2>
              <p>
                {t(
                  'Choose a service to request a consultation. Tell us your ceremony time and the look you have in mind.',
                  'ஆலோசனைக்கு ஒரு சேவையைத் தேர்வு செய்யுங்கள். விழா நேரத்தையும் நீங்கள் விரும்பும் அலங்காரத்தையும் குறிப்பிடுங்கள்.',
                )}
              </p>
              {weddingMenu.map((s, i) => (
                <a key={s.id} href={book + '?service=' + s.id}>
                  <small>0{i + 1}</small>
                  {ta ? s.ta : s.name}
                  <ArrowUpRight size={20} />
                </a>
              ))}
            </div>
            {weddingPortrait && (
              <figure>
                <img
                  loading="lazy"
                  src={weddingPortrait}
                  alt={t('HD groom makeup', 'மணமகன் எச்.டி. மேக்கப்')}
                />
                {weddingProfile && (
                  <img
                    loading="lazy"
                    src={weddingProfile}
                    alt={t('Wedding styling in profile', 'மணமகன் அலங்காரம்')}
                  />
                )}
              </figure>
            )}
          </section>
        )}
        {active(c) && (
          <div className="offer">
            {ta ? c.offerTa : c.offer} · {c.discount}% · {c.until}
          </div>
        )}
        {p === '/about' && about}
        {p === '/services' && <Services services={services} ta={ta} detail={detail} />}
        {p === '/groom-makeup' && groom && (
          <section className="wedding">
            <div className={'wrap split section' + (groomImage ? ' withGroom' : '')}>
              <div>
                <small className="kicker">{t('Weddings', 'திருமணம்')}</small>
                <h2>{t('Ready for the big day', 'திருமண நாளுக்குத் தயார்')}</h2>
                <p>
                  {t(
                    'Planning your wedding look? Bring your outfit colours and a photo of the style you like. Ask about HD makeup and the time to set aside before the ceremony.',
                    'உங்கள் உடையின் நிறம், விரும்பும் தோற்றம் ஆகியவற்றைப் பகிருங்கள். எச்.டி. மேக்கப் மற்றும் தயாராகத் தேவைப்படும் நேரத்தைப் பற்றி கேளுங்கள்.',
                  )}
                </p>
                <a
                  className="line"
                  href={
                    book +
                    '?service=' +
                    encodeURIComponent(services.find((s) => s.group === 'groom')!.id)
                  }
                >
                  {t('Request a consultation', 'ஆலோசனை பெற')}
                  <ArrowUpRight />
                </a>
              </div>
              {groomImage && (
                <figure className="portrait">
                  <img loading="lazy" src={groomImage} alt={label('/groom-makeup')} />
                </figure>
              )}
            </div>
          </section>
        )}
        {(group || p === '/booking' || p === '/pricing') && (
          <Booking
            c={c}
            ta={ta}
            group={group}
            book={p === '/booking'}
            demo={demo}
            autoAlerts={autoAlerts}
          />
        )}
        {p === '/gallery' && <Gallery c={c} ta={ta} looks={looks} />}
        {p === '/reviews' && reviews}
        {p === '/contact' && place}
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
                'The salon may send the owner your booking reference, services and requested date through WhatsApp. If you opt in, your phone number and appointment details are shared with WhatsApp for confirmations and time changes. You can decline and still book. Contact the salon to stop updates.',
                'முன்பதிவு எண், சேவைகள் மற்றும் தேதியை சலூன் உரிமையாளருக்கு WhatsApp மூலம் தெரிவிக்கலாம். உங்கள் அனுமதியுடன் முன்பதிவு உறுதி மற்றும் நேர மாற்றங்களுக்கு உங்கள் கைபேசி எண்ணும் பதிவு விவரங்களும் WhatsApp உடன் பகிரப்படும். அனுமதியின்றியும் முன்பதிவு செய்யலாம். அறிவிப்புகளை நிறுத்த சலூனைத் தொடர்பு கொள்ளவும்.',
              )}
            </p>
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
      {!home && (
        <footer>
          <div className="wrap">
            <div className="foot">
              {brand}
              <div>{['/about', '/services', '/pricing', '/reviews'].map(nav)}</div>
              <div>{['/booking', '/contact', '/faq', '/privacy-policy', '/terms'].map(nav)}</div>
              <div>
                {nav('/gallery')}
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
      )}
      <nav className="dock" aria-label={t('Quick links', 'விரைவு இணைப்புகள்')}>
        <a href={link('/')} aria-current={home ? 'page' : undefined}>
          <House />
          {label('/')}
        </a>
        <a
          href={link('/services')}
          aria-current={p === '/services' ? 'page' : group ? 'location' : undefined}
        >
          <Scissors />
          {label('/services')}
        </a>
        <a href={book} aria-current={p === '/booking' ? 'page' : undefined}>
          <CalendarDays />
          {t('Book now', 'முன்பதிவு')}
        </a>
        <a href={call}>
          <Phone />
          {t('Call', 'அழைப்பு')}
        </a>
        <a href={maps} target="_blank" rel="noreferrer">
          <MapPin />
          {t('Directions', 'வழி')}
        </a>
      </nav>
    </>
  )
}
