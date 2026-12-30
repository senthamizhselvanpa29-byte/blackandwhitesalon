'use client'

import { useEffect, useRef } from 'react'

export default function Scissors() {
  const cursor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = cursor.current!
    if (!el.showPopover) return
    const fine = matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    const arms = el.querySelectorAll('use')
    const events = new AbortController()
    const options = { capture: true, signal: events.signal }
    let animations: Animation[] = []

    function hide() {
      for (const animation of animations) animation.cancel()
      if (el.matches(':popover-open')) el.hidePopover()
      delete root.dataset.shears
    }

    function track(e: PointerEvent) {
      if (!fine.matches || e.pointerType !== 'mouse') return hide()
      el.style.transform = 'translate3d(' + (e.clientX - 5) + 'px,' + (e.clientY - 5) + 'px,0)'
      if (!el.matches(':popover-open')) {
        el.showPopover()
        root.dataset.shears = ''
      }
    }

    function snip(e: PointerEvent) {
      track(e)
      if (e.button !== 0 || !el.matches(':popover-open')) return
      for (const animation of animations) animation.cancel()
      const open = { transform: 'rotate(19deg)' }
      const closed = { transform: 'rotate(0deg)' }
      const frames = reduce.matches
        ? [closed, closed]
        : [open, { ...closed, offset: 0.26 }, { ...closed, offset: 0.52 }, open]
      animations = Array.from(arms, (arm) =>
        arm.animate(frames, {
          duration: reduce.matches ? 140 : 285,
          easing: 'ease-in-out',
        }),
      )
    }

    // Place the pointer above the gallery and intro when they enter the top layer.
    document.addEventListener(
      'toggle',
      (e) => {
        if (e.target instanceof HTMLDialogElement && e.target.open && el.matches(':popover-open')) {
          el.hidePopover()
          el.showPopover()
        }
      },
      options,
    )
    window.addEventListener('pointermove', track, options)
    window.addEventListener('pointerdown', snip, options)
    window.addEventListener(
      'pointerout',
      (e) => {
        if (!e.relatedTarget) hide()
      },
      options,
    )
    window.addEventListener('pointercancel', hide, options)
    window.addEventListener('blur', hide, { signal: events.signal })
    window.addEventListener('pagehide', hide, options)
    document.addEventListener('visibilitychange', hide, options)
    fine.addEventListener('change', hide, options)
    return () => {
      events.abort()
      hide()
    }
  }, [])

  return (
    <div className="shears" ref={cursor} popover="manual" aria-hidden="true">
      <svg
        width="38"
        height="38"
        viewBox="0 0 38 38"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <path
            id="shear-arm"
            d="M0 0 Q-5 -2.2 -18 -.3 Q-14 1.8 0 1 L8 4.6 M0 0 L8 4.6 M16 6 A4.3 4.3 0 1 1 7.4 6 A4.3 4.3 0 1 1 16 6Z"
          />
        </defs>
        <circle cx="5" cy="5" r="1.45" fill="white" stroke="#101010" />
        <g transform="translate(17.6 17.6) rotate(45)">
          {['#101010', '#fff'].map((stroke, i) => (
            <g key={stroke} stroke={stroke} strokeWidth={i ? 1.8 : 3.9}>
              <use href="#shear-arm" transform="rotate(19)" />
              <g transform="scale(1 -1)">
                <use href="#shear-arm" transform="rotate(19)" />
              </g>
            </g>
          ))}
          <circle r="2.2" fill="#fff" stroke="#171717" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  )
}
