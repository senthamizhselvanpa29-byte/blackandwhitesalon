'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Service } from '@/lib/model'

type Props = {
  service: Service
  ta: boolean
  playing: boolean
  thumbnail?: boolean
  stagger?: number
}

export function ServiceFilm({ service, ta, playing, thumbnail, stagger = 0 }: Props) {
  const photos = service.slides?.length ? service.slides : [service.photo]
  const count = photos.length
  const root = useRef<HTMLSpanElement>(null)
  const touch = useRef<number | null>(null)
  const [visible, show] = useState(false)
  const [step, set] = useState({ at: 0, direction: 0 })
  const name = ta ? service.ta : service.name
  const index = step.at % count
  const at = (offset: number) => photos[(index + offset + count) % count]

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting))
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])

  function advance(direction: number) {
    set((old) => ({ at: (old.at + direction + count) % count, direction }))
  }
  useEffect(() => {
    if (!playing || !visible || count <= 1) return
    const timer = window.setTimeout(() => advance(1), 4100 + (stagger % 5) * 380)
    return () => window.clearTimeout(timer)
  }, [playing, visible, step, count, stagger])

  return (
    <span
      ref={root}
      className={thumbnail ? 'serviceFilm thumbFilm' : 'serviceFilm featureFilm'}
      aria-hidden={thumbnail || undefined}
      onTouchStart={
        thumbnail
          ? undefined
          : (e) => {
              touch.current = e.touches[0].clientX
            }
      }
      onTouchEnd={
        thumbnail
          ? undefined
          : (e) => {
              if (touch.current === null || count < 2) return
              const distance = e.changedTouches[0].clientX - touch.current
              if (Math.abs(distance) > 42) advance(distance < 0 ? 1 : -1)
              touch.current = null
            }
      }
    >
      <span
        key={index}
        className={'filmFrame' + (!step.direction ? '' : step.direction > 0 ? ' forward' : ' reverse')}
      >
        {step.direction !== 0 && <img src={at(-step.direction)} alt="" className="depart" />}
        <img loading="lazy" src={at(0)} alt={thumbnail ? '' : name} draggable={false} />
        {visible && count > 1 && <img src={at(1)} alt="" className="preloadFrame" fetchPriority="low" />}
      </span>
      {count > 1 && (
        <span className="filmSteps">
          {photos.map((src, i) => (
            <i key={src} className={i === index ? 'lit' : ''} />
          ))}
        </span>
      )}
      {!thumbnail && (
        <span className="filmCaption">
          <span>{name}</span>
          {count > 1 && (
            <>
              <button
                type="button"
                aria-label={ta ? 'முந்தைய படம்' : 'Previous photo'}
                onClick={() => advance(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              <small>
                {index + 1} / {count}
              </small>
              <button
                type="button"
                aria-label={ta ? 'அடுத்த படம்' : 'Next photo'}
                onClick={() => advance(1)}
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </span>
      )}
    </span>
  )
}
