'use client'
import { useState, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import { type Config } from '@/lib/model'
import { type Look } from '@/lib/portfolio'
import { photos } from '@/lib/photos'

const duration = 4400
type Slide = { photo: string; title: string; position: string; clip?: { src: string; start: number } }

export function Showcase({
  c,
  ta,
  looks,
  children,
  rating,
}: {
  c: Config
  ta: boolean
  looks: Look[]
  children: ReactNode
  rating: ReactNode
}) {
  const slides: Slide[] = []
  function include(
    photo: string | undefined,
    en: string,
    tamil: string,
    position = '50% 44%',
    clip?: Slide['clip'],
  ) {
    if (photo && !slides.some((slide) => slide.photo === photo))
      slides.push({ photo, title: ta ? tamil : en, position, clip })
  }
  function pick(id: string, y: number, start?: number) {
    const look = looks.find((item) => item.id === id)
    if (!look) return
    const clip = look.video && start !== undefined ? { src: look.video, start } : undefined
    include(look.photo, look.caption, look.ta, '50% ' + y + '%', clip)
  }
  const service = (id: string) => c.services.find((s) => s.id === id)?.photo
  if (c.banner && c.banner !== photos.main?.photo) include(c.banner, 'Inside the salon', 'சலூனின் உட்புறம்')
  pick('CjdElA2pw8M', 32)
  include(service('cut'), 'Sculpted quiff', 'க்விஃப் சிகை அலங்காரம்', '50% 32%')
  pick('C5IyYs1sE13', 38, 0)
  pick('C4DilMysgwr', 38)
  pick('C4NbA0myx_7', 39)
  pick('C3kVPKrPfWz', 26)
  pick('DHlITFmirmt', 16, 6.65)
  include(service('hd'), 'Wedding styling', 'மணமகன் அலங்காரம்', '50% 12%')
  pick('C6GHtJWi17T', 42)
  pick('C317QNlyTpO', 41)
  pick('C4fl2vDyc67', 32)
  pick('C5P8oNgMAIw', 32, 8.5)
  pick('CjVokTYJ435', 40)
  include(service('fade'), 'Low fade', 'லோ ஃபேட்', '50% 40%')
  pick('C4Nz4U5SjY3', 55)
  pick('DOWDMB6DOJP', 30)
  pick('CjVoGx3Ja7x', 36)
  pick('C6lefbfCJ0T', 27, 8.35)
  pick('CppgtfGJx9I', 50)
  pick('CxSbWYoM2Hb', 12)
  include(photos.main?.photo, 'Inside the salon', 'சலூனின் உட்புறம்')
  const film = useRef<HTMLVideoElement>(null)
  const [at, set] = useState(0),
    [playing, play] = useState(false)
  const start = useRef<number | null>(null)
  const count = slides.length
  const clipStart = slides[at]?.clip?.start
  useEffect(() => {
    // A quick return to an adjacent slide should replay its selected excerpt.
    const clip = film.current
    if (clip && clip.readyState >= 1 && clipStart !== undefined) clip.currentTime = clipStart
  }, [at, clipStart])
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => play(!motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    const intro = document.querySelector('.salonIntro')
    const video = film.current
    let timer = 0
    function schedule() {
      clearTimeout(timer)
      if (!playing || document.hidden || intro?.hasAttribute('open')) {
        video?.pause()
        return
      }
      // Keep the cover photograph visible if the browser blocks inline playback.
      video?.play().catch(() => {})
      if (count > 1) timer = window.setTimeout(() => set((i) => (i + 1) % count), duration)
    }
    schedule()
    intro?.addEventListener('toggle', schedule)
    intro?.addEventListener('close', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      clearTimeout(timer)
      video?.pause()
      intro?.removeEventListener('toggle', schedule)
      intro?.removeEventListener('close', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [playing, count, at])
  function choose(n: number) {
    if (count) {
      set((n + count) % count)
    }
  }
  return (
    <section
      className="hero showcase"
      style={{ '--slide-time': duration + 'ms' } as CSSProperties}
      aria-label={ta ? 'சலூன் படங்கள் மற்றும் காணொளிகள்' : 'Salon photos and videos'}
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (start.current === null) return
        const diff = e.changedTouches[0].clientX - start.current
        start.current = null
        if (Math.abs(diff) > 55) choose(at + (diff < 0 ? 1 : -1))
      }}
    >
      <div className="slides">
        {slides.map(
          (slide, i) =>
            (i === at || i === (at + 1) % count || i === (at + count - 1) % count) && (
              <div
                key={slide.photo}
                className={'heroFrame' + (i === at ? ' show' : '')}
                style={{ objectPosition: slide.position }}
                aria-hidden={i !== at}
              >
                <img fetchPriority={i === 0 ? 'high' : 'low'} src={slide.photo} alt={slide.title} />
                {slide.clip && (
                  <video
                    ref={i === at ? film : null}
                    src={slide.clip.src + '#t=' + slide.clip.start}
                    poster={slide.photo}
                    muted
                    playsInline
                    preload="none"
                    aria-hidden="true"
                    onPlaying={(e) => {
                      e.currentTarget.dataset.ready = 'true'
                    }}
                    onError={(e) => {
                      delete e.currentTarget.dataset.ready
                    }}
                  />
                )}
              </div>
            ),
        )}
      </div>
      {children}
      <div className="slideRail wrap">
        {count > 1 && playing && <i className="slideProgress" aria-hidden="true" key={at} />}
        {rating}
        {count > 1 && (
          <div className="slideControls">
            <span className="lookName" key={at}>
              {slides[at].title}
            </span>
            <span className="slideNum">
              {String(at + 1).padStart(2, '0')} <span>/</span> {String(count).padStart(2, '0')}
            </span>
            <button onClick={() => choose(at - 1)} aria-label={ta ? 'முந்தைய படம்' : 'Previous photo'}>
              <ArrowLeft />
            </button>
            <button
              onClick={() => play(!playing)}
              aria-label={
                playing ? (ta ? 'நிறுத்து' : 'Pause slideshow') : ta ? 'தொடங்கு' : 'Play slideshow'
              }
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button onClick={() => choose(at + 1)} aria-label={ta ? 'அடுத்த படம்' : 'Next photo'}>
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
