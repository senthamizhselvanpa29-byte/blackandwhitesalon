'use client'
import { useState, useRef } from 'react'
import { X, ArrowUpRight, Play, ChevronLeft, ChevronRight } from 'lucide-react'
import { media, post } from '@/lib/media'
import { type Config } from '@/lib/model'
export function Gallery({
  c,
  ta,
  preview,
  home = false,
}: {
  c: Config
  ta: boolean
  preview: boolean
  home?: boolean
}) {
  const [at, set] = useState(0),
    dialog = useRef<HTMLDialogElement>(null)
  const [pos, slide] = useState(50)
  const [loadPosts, load] = useState(!home)
  const items = home
    ? c.gallery
    : [
        ...c.gallery,
        { photo: '/interior.webp', caption: 'Inside the salon', ta: 'சலூனின் உட்புறம்', after: '' },
        {
          photo: '/outside.webp',
          caption: 'Entrance on Public Office Road',
          ta: 'பப்ளிக் ஆபீஸ் சாலை நுழைவாயில்',
          after: '',
        },
      ]
  const current = items[at]
  const social = media.filter((m) => m.group === 'shop' || c.approved.includes(m.id) || preview)
  const entries = social.filter((m) => !m.reel).slice(0, home ? 3 : undefined)
  const reels = social.filter(
    (m) => m.reel && (!home || ['DWy7b12jRuV', 'C5qej90SX0k', 'DHlITFmirmt'].includes(m.id)),
  )
  return (
    <>
      <div className="masonry">
        {items.slice(0, home ? 3 : undefined).map((v, i) => (
          <button
            key={i}
            onClick={() => {
              set(i)
              slide(50)
              dialog.current?.showModal()
            }}
          >
            <img loading="lazy" alt={ta ? v.ta : v.caption} src={v.photo} />
            {ta ? v.ta : v.caption}
            {v.after && ' ↔'}
          </button>
        ))}
      </div>
      {current && (
        <dialog ref={dialog} className="viewer">
          <button autoFocus aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
          <div className="compare">
            <img src={current.photo} alt={ta ? current.ta : current.caption} />
            {current.after && (
              <>
                <img
                  src={current.after}
                  style={{ clipPath: 'inset(0 0 0 ' + pos + '%)' }}
                  alt={ta ? 'பிறகு' : 'After'}
                />
                <input
                  aria-label="Compare before and after"
                  type="range"
                  min="0"
                  max="100"
                  value={pos}
                  onChange={(e) => slide(+e.target.value)}
                />
              </>
            )}
          </div>
          <div className="between">
            <button aria-label="Previous" onClick={() => set((at + items.length - 1) % items.length)}>
              <ChevronLeft />
            </button>
            {ta ? current.ta : current.caption}
            <button aria-label="Next" onClick={() => set((at + 1) % items.length)}>
              <ChevronRight />
            </button>
          </div>
        </dialog>
      )}
      {entries.length > 0 && !loadPosts && (
        <button className="chip" onClick={() => load(true)}>
          {ta ? 'இன்ஸ்டாகிராம் படங்களைக் காண்க' : 'Show photos from Instagram'}
        </button>
      )}
      {entries.length > 0 && loadPosts && (
        <div className="social">
          {entries.map((m) => (
            <article key={m.id}>
              <iframe
                loading="lazy"
                title={ta ? m.ta : m.en}
                src={post(m) + 'embed/'}
                height="510"
                allowFullScreen
              />
              <a className="between" target="_blank" rel="noreferrer" href={post(m)}>
                {ta ? m.ta : m.en}
                <ArrowUpRight size={18} />
              </a>
            </article>
          ))}
        </div>
      )}
      <div className="film">
        <img loading="lazy" src="/outside.webp" alt={ta ? 'சலூன் நுழைவாயில்' : 'Salon entrance'} />
        <div>
          <small className="kicker">Instagram Reels</small>
          {reels.map((m) => (
            <a key={m.id} href={post(m)} target="_blank" rel="noreferrer">
              <Play size={18} />
              <span>{ta ? m.ta : m.en}</span>
              <ArrowUpRight size={19} />
            </a>
          ))}
        </div>
      </div>
    </>
  )
}
