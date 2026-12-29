'use client'
import { useEffect, useRef } from 'react'
import { createGrainCanvas, createScissorsEngine } from '@/lib/shears'

export default function Intro({ ta }: { ta: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches || location.hash || scrollY > 0 || !dialog.showModal) return
    try {
      if (sessionStorage.getItem('salonIntro')) return
    } catch {
      return
    }
    const canvas = dialog.querySelector('canvas')!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const engine = createScissorsEngine()
    const grain = createGrainCanvas(160)
    let frame = 0,
      count = 0,
      timer = 0
    const stop = () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      dialog.close()
      motion.removeEventListener('change', stop)
      window.removeEventListener('resize', fit)
      window.removeEventListener('pagehide', stop)
      dialog.removeEventListener('close', stop)
    }
    function fit() {
      const ratio = Math.min(devicePixelRatio, 2)
      canvas.width = innerWidth * ratio
      canvas.height = innerHeight * ratio
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
      engine.reset(innerWidth, innerHeight)
    }
    fit()
    let start = 0
    function draw(now: number) {
      if (!start) {
        start = now
        try {
          sessionStorage.setItem('salonIntro', '1')
        } catch {
          return
        }
        dialog.showModal()
        timer = window.setTimeout(stop, 2100)
        dialog.addEventListener('close', stop)
        window.addEventListener('resize', fit)
        window.addEventListener('pagehide', stop)
        motion.addEventListener('change', stop)
      }
      const p = Math.min((now - start) / 1600, 1)
      engine.render(ctx, innerWidth, innerHeight, p, now - start, false, grain, ++count)
      if (p < 1) frame = requestAnimationFrame(draw)
      else dialog.classList.add('reveal')
    }
    frame = requestAnimationFrame(draw)
    return stop
  }, [])
  return (
    <dialog className="salonIntro" ref={ref} aria-label="Raja Black & White Salon">
      <canvas aria-hidden="true" />
      <div>
        Raja Black &amp; White<small>Salon &amp; Spa</small>
      </div>
      <button onClick={() => ref.current?.close()}>{ta ? 'தவிர்க்கவும்' : 'Skip intro'} ↗</button>
    </dialog>
  )
}
