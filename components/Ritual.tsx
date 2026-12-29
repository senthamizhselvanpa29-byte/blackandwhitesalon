import { useId } from 'react'

// A short line-art study of the tools. It runs only when the section enters view.
export default function Ritual() {
  const uid = useId(),
    steel = 'url(#' + uid + ')',
    pole = uid + '-pole'
  return (
    <svg
      className="ritual"
      viewBox="0 0 980 162"
      aria-hidden="true"
      fill={steel}
      stroke="#888"
      strokeWidth=".8"
    >
      <defs>
        <linearGradient id={uid}>
          <stop stopColor="#383838" />
          <stop offset=".3" stopColor="#d4d4d4" />
          <stop offset=".43" stopColor="white" />
          <stop offset=".74" stopColor="#727272" />
          <stop offset="1" stopColor="#222" />
        </linearGradient>
        <clipPath id={pole}>
          <rect x="37" y="37" width="42" height="87" rx="4" />
        </clipPath>
      </defs>
      <g>
        <path d="M37 28a21 17 0 0 1 42 0zM37 133a21 17 0 0 0 42 0z" />
        <rect x="30" y="28" width="56" height="9" rx="4" />
        <rect x="30" y="124" width="56" height="9" rx="4" />
        <g clipPath={'url(#' + pole + ')'}>
          <rect x="36" y="37" width="45" height="88" />
          <g className="spiral">
            {Array.from({ length: 9 }, (_, i) => (
              <path key={i} d={'M32 ' + i * 22 + 'l52 -22'} stroke="#111" strokeWidth="10" />
            ))}
          </g>
        </g>
      </g>
      <g className="dryer" transform="translate(196 30) rotate(12)">
        <path d="M27 40h24l17 53-4 6H45z" />
        <path d="M30-4C-11-7-15 59 31 55l79-13V10Z" />
        <path fill="#262626" d="M110 10l25 8v17l-25 7Z" />
        <circle cx="29" cy="25" r="23" fill="#222" />
        {[5, 10, 15, 20].map((r) => (
          <circle key={r} cx="29" cy="25" r={r} fill="none" />
        ))}
        <g className="air" fill="none">
          {[15, 23, 31, 39].map((y) => (
            <path key={y} d={'M141 ' + y + 'q25 -10 55 -2t53 -3'} />
          ))}
        </g>
      </g>
      <g transform="translate(525 14) rotate(-12 45 50)">
        <g className="clipper">
          <path d="M17 18h53L58 116q-14 15-30 0Z" />
          <path d="M24 35h39l-6 55H30Z" fill="#202020" />
          <circle cx="43" cy="57" r="6" />
          <rect x="13" y="10" width="60" height="12" rx="2" />
          {Array.from({ length: 20 }, (_, i) => (
            <path key={i} d={'M' + (14 + 3 * i) + ' 10v-7'} strokeWidth={2} />
          ))}
        </g>
      </g>
      <g transform="translate(710 10)">
        <path d="M12 69h108q-2 60-54 60T12 69Z" />
        <ellipse cx="66" cy="69" rx="54" ry="10" fill="#444" />
        <g className="foam" fill="#eee" stroke="none">
          {Array.from({ length: 60 }, (_, i) => (
            <circle
              key={i}
              cx={66 + Math.sin(i * 6.8) * i * 0.69}
              cy={70 - Math.abs(Math.cos(i)) * (59 - i) * 0.68}
              r={7 + Math.sin(i) * 3}
            />
          ))}
        </g>
      </g>
      <g transform="translate(895 14)" fill="none" className="strands">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={'M' + i * 3 + ' 5c95 35 -45 68 25 128'} />
        ))}
      </g>
    </svg>
  )
}
