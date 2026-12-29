import { useId } from 'react'
import { type Group } from '@/lib/model'
export function Whatsapp() {
  return (
    <svg width="21" height="21" aria-hidden="true" viewBox="0 0 24 24">
      <path fill="#25d366" d="M12 1a11 11 0 1 1-5.35 20.61L1 23l1.44-5.44A11 11 0 0 1 12 1" />
      <path
        fill="#fff"
        d="M7.7 6.3c-.9 0-1.8 1.2-1.8 2.7 0 3 5 8.6 9.4 8.6 1.5 0 2.8-1.2 2.8-2.6 0-.4-2.9-1.8-3.2-1.8-.5 0-1.2 1.6-1.6 1.5-1.9-.5-3.9-2.6-4.3-3.5-.2-.6 1.2-1.2 1-2L8.8 6.5c-.2-.3-.6-.2-1.1-.2"
      />
    </svg>
  )
}
export function Tool({ g }: { g: Group }) {
  const id = useId(),
    silver = 'url(#' + id + ')'
  return (
    <svg viewBox="0 0 360 230" aria-hidden="true" className={'tool ' + g}>
      <defs>
        <linearGradient id={id} x2=".2" y2="1">
          <stop stopColor="#555" />
          <stop offset=".25" stopColor="#fff" />
          <stop offset=".46" stopColor="#999" />
          <stop offset=".6" stopColor="#373737" />
          <stop offset=".9" stopColor="#ccc" />
          <stop offset="1" stopColor="#606060" />
        </linearGradient>
      </defs>
      <g fill={silver} stroke="#aaa" strokeWidth=".6">
        {g === 'haircut' ? (
          <g transform="rotate(-25 180 115)">
            {[1, -1].map((k) => (
              <g key={k} transform={k === 1 ? undefined : 'translate(0 230) scale(1 -1)'}>
                <g className="blade">
                  <path
                    fillRule="evenodd"
                    d="M328 85 Q316 81 186 105 L155 115 Q126 129 95 129 C65 94 29 133 52 158 C65 174 96 166 99 141 L165 121 L196 118 Z M88 141 A17 16 0 1 1 54 141 A17 16 0 1 1 88 141"
                  />
                  <path stroke="#fff" d="M188 114L320 86" />
                  {k === 1 && <path d="M52 154q-7 10-26 8l1 6q20 4 31-10Z" />}
                </g>
              </g>
            ))}
            <circle cx="174" cy="115" r="8" />
            <circle cx="174" cy="115" r="5" fill="#333" />
            <path d="M171 118l6-6" />
          </g>
        ) : g === 'beard' ? (
          <g transform="rotate(-24 180 115)">
            <g className="razor">
              <path d="M62 99h63l30-18h158v43H157l-28-13H62q-8-6 0-12Z" />
              <path fill="#eee" d="M160 118h152v6H160Z" />
              <path fill="#222" d="M66 99q106 26 194 78q25 19-11 19q-64-48-187-85Z" />
              <circle cx="88" cy="110" r="5" />
            </g>
          </g>
        ) : g === 'groom' ? (
          <g transform="rotate(-34 180 115)">
            <g className="brush">
              <path d="M80 77Q35 90 54 142Q61 157 80 158L134 132V99Z" />
              {Array.from({ length: 22 }, (_, i) => (
                <path
                  key={i}
                  d={
                    'M130 ' +
                    (101 + i * 1.3) +
                    'L' +
                    (56 + Math.abs(i - 11) * 1.5) +
                    ' ' +
                    (82 + i * 3.4)
                  }
                  stroke="#ddd"
                />
              ))}
              <path d="M129 96h56v39h-56z" />
              <path fill="#252525" d="M185 99q135 0 135 17t-135 16Z" />
              <path d="M189 103l116 9" />
            </g>
          </g>
        ) : (
          <g transform="rotate(-22 180 115)">
            <g className="comb">
              <rect x="40" y="80" width="280" height="16" rx="5" />
              {Array.from({ length: 52 }, (_, i) => (
                <path key={i} d={'M' + (43 + 5.35 * i) + ' 96l2 60 2-60Z'} />
              ))}
            </g>
            <g className="mist">
              {Array.from({ length: 38 }, (_, i) => (
                <circle
                  key={i}
                  cx={65 + i * 7}
                  cy={47 + Math.sin(i * 5) * 22}
                  r={(i % 3) * 0.55 + 0.3}
                />
              ))}
            </g>
          </g>
        )}
      </g>
    </svg>
  )
}
