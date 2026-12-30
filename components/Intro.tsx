'use client'
import { useEffect, useRef } from 'react'
import { createGrainCanvas, createChairEngine } from '@/lib/chair'

export default function Intro({ ta }: { ta: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    // Removes the black cover that hides the page until the intro is ready
    const uncover = () => document.documentElement.classList.remove('intro-pending')
    // Too slow to load: show the page, do not interrupt the visitor
    if (performance.now() > 3500) return uncover()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches || location.hash || scrollY > 0 || !dialog.showModal) return uncover()
    try {
      if (sessionStorage.getItem('salonIntro')) return uncover()
    } catch {
      return uncover()
    }
    const canvas = dialog.querySelector('canvas')!
    const ctx = canvas.getContext('2d')
    if (!ctx) return uncover()
    const engine = createChairEngine()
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
    }
    fit()
    let start = 0
    function draw(now: number) {
      if (!start) {
        start = now
        try {
          sessionStorage.setItem('salonIntro', '1')
        } catch {
          return uncover()
        }
        dialog.showModal()
        uncover()
        dialog.focus()
        timer = window.setTimeout(stop, 2750)
        dialog.addEventListener('close', stop)
        window.addEventListener('resize', fit)
        window.addEventListener('pagehide', stop)
        motion.addEventListener('change', stop)
      }
      const p = Math.min((now - start) / 2200, 1)
      engine.render(ctx, innerWidth, innerHeight, p, now - start, false, grain, ++count)
      if (p < 1) frame = requestAnimationFrame(draw)
      else dialog.classList.add('reveal')
    }
    frame = requestAnimationFrame(draw)
    return stop
  }, [])
  return (
    <dialog className="salonIntro" tabIndex={-1} ref={ref} aria-label="Raja Black & White Salon">
      <canvas aria-hidden="true" />
      <div>
        Raja Black &amp; White<small>Salon &amp; Spa</small>
      </div>
      <button onClick={() => ref.current?.close()}>{ta ? 'தவிர்க்கவும்' : 'Skip intro'} ↗</button>
    </dialog>
  )
}
