'use client'
import { useState, useRef } from 'react'
import { X, Play, ChevronLeft, ChevronRight, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { groups, type Config, type Group } from '@/lib/model'
import type { Look } from '@/lib/portfolio'
import { photos, workPhotos } from '@/lib/photos'

type Entry = {
  photo: string
  caption: string
  ta: string
  group?: string
  video?: string
  after?: string
}

export function Gallery({ c, ta, looks }: { c: Config; ta: boolean; looks: Look[] }) {
  const [filter, choose] = useState(''),
    [at, set] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [pos, slide] = useState(50)
  const [zoom, magnify] = useState(false)
  const zoomArea = useRef<HTMLDivElement>(null)
  const pan = (x: number, y: number) => {
    const el = zoomArea.current
    if (!el) return
    const box = (el.querySelector('.zoomPhoto') ?? el).getBoundingClientRect()
    const percent = (n: number) => Math.max(0, Math.min(100, n * 100)) + '%'
    el.style.setProperty(
      '--focus',
      percent((x - box.left) / box.width) + ' ' + percent((y - box.top) / box.height),
    )
  }
  const t = (en: string, tm: string) => (ta ? tm : en)
  const featured = [
    'CjdElA2pw8M',
    'DHlITFmirmt',
    'C4DilMysgwr',
    'C3kVPKrPfWz',
    'C4NbA0myx_7',
    'C6GHtJWi17T',
    'C317QNlyTpO',
    'C5IyYs1sE13',
    'C3Zf5PxP-gq',
    'C5gCcV7Smzh',
    'CjVokTYJ435',
    'DOWDMB6DOJP',
    'C3cXGuIvCyI',
    'C58ZK4kiMpP',
    'C4fl2vDyc67',
    'C3FzbCbPZZl',
    'C4DIga7y_5V',
    'CqdY7iNpmeC',
    'C5qej90SX0k',
    'CjVoGx3Ja7x',
    'DOIDmFwk4ZP',
    'C4Nz4U5SjY3',
    'C4-IIgKSLCq',
    'C34g_B9S_cy',
    'C4dFAy0STKe',
    'C48GQ5LSEYV',
    'C5P8oNgMAIw',
    'C6lefbfCJ0T',
    'CjFwsgQpjVl',
    'C8cSeGNy1Cq',
    'CjFw3p5JU4U',
    'CxSbWYoM2Hb',
    'C4gRnKvy2nz',
    'CvH3sP1J2XA',
    'CppgtfGJx9I',
    'C5YBmPySNdv',
  ]
  const items: Entry[] = [
    ...workPhotos,
    ...c.gallery,
    ...featured.flatMap((id) => looks.filter((l) => l.id === id)),
    ...(photos.main ? [photos.main] : []),
  ]
  const categories = Object.keys(groups).filter((g) => items.some((v) => v.group === g)) as Group[]
  const shown = items.filter((v) => !filter || v.group === filter)
  const current = at === null ? null : shown[at]
  function change(n: number) {
    magnify(false)
    set((n + shown.length) % shown.length)
    slide(50)
  }
  return (
    <section className="wrap folio">
      {categories.length > 0 && (
        <div className="folioTabs">
          <button aria-pressed={!filter} onClick={() => choose('')}>
            {t('All work', 'அனைத்தும்')}
          </button>
          {categories.map((g) => (
            <button key={g} aria-pressed={filter === g} onClick={() => choose(g)}>
              {groups[g][+ta]}
            </button>
          ))}
        </div>
      )}
      <div className="photoGrid">
        {shown.map((v, i) => (
          <button
            key={v.photo}
            onClick={() => {
              change(i)
              dialog.current?.showModal()
            }}
          >
            <img src={v.photo} loading={i < 3 ? 'eager' : 'lazy'} alt={ta ? v.ta : v.caption} />
            <span>{ta ? v.ta : v.caption}</span>
            <i>
              {v.video ? (
                <Play size={19} fill="currentColor" aria-label={t('Play', 'இயக்கு')} />
              ) : (
                <Maximize2 size={16} />
              )}
            </i>
          </button>
        ))}
      </div>
      <dialog
        className="viewer"
        ref={dialog}
        aria-label={t('Gallery', 'புகைப்படங்கள்')}
        onClose={() => set(null)}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLInputElement || e.target instanceof HTMLVideoElement) return
          if (e.key === 'ArrowLeft') change((at ?? 0) - 1)
          if (e.key === 'ArrowRight') change((at ?? 0) + 1)
        }}
      >
        <div className="viewerTools">
          <span>
            {(at ?? 0) + 1} / {shown.length}
          </span>
          {current && !current.video && !current.after && (
            <button
              aria-label={zoom ? t('Zoom out', 'சிறிதாக்கு') : t('Zoom in', 'பெரிதாக்கு')}
              onClick={() => {
                zoomArea.current?.style.removeProperty('--focus')
                magnify(!zoom)
              }}
            >
              {zoom ? <ZoomOut /> : <ZoomIn />}
            </button>
          )}
          <button autoFocus aria-label={t('Close', 'மூடு')} onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {current && (
          <>
            <div
              className={'compare' + (zoom ? ' zoomed' : '')}
              key={current.photo}
              ref={zoomArea}
              onPointerMove={(e) => {
                if (zoom) pan(e.clientX, e.clientY)
              }}
            >
              {current.video ? (
                <video
                  controls
                  playsInline
                  autoPlay
                  muted
                  loop
                  src={current.video}
                  aria-label={ta ? current.ta : current.caption}
                  poster={current.photo}
                />
              ) : current.after ? (
                <img src={current.photo} alt={ta ? current.ta : current.caption} />
              ) : (
                <button
                  type="button"
                  className="zoomPhoto"
                  aria-pressed={zoom}
                  onClick={(e) => {
                    if (!zoom && e.detail) pan(e.clientX, e.clientY)
                    magnify(!zoom)
                  }}
                >
                  <img draggable={false} src={current.photo} alt={ta ? current.ta : current.caption} />
                </button>
              )}
              {current.after && (
                <>
                  <img
                    src={current.after}
                    style={{ clipPath: 'inset(0 0 0 ' + pos + '%)' }}
                    alt={ta ? 'பிறகு' : 'After'}
                  />
                  <input
                    aria-label={t('Compare before and after', 'முன் பின் ஒப்பிடு')}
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
              <button aria-label={t('Previous', 'முந்தையது')} onClick={() => change((at ?? 0) - 1)}>
                <ChevronLeft />
              </button>
              {ta ? current.ta : current.caption}
              <button aria-label={t('Next', 'அடுத்தது')} onClick={() => change((at ?? 0) + 1)}>
                <ChevronRight />
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  )
}
