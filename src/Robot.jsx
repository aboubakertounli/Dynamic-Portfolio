// Materials for the forecasting robot.
export function RobotMaterials() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <radialGradient id="porcelain" cx=".34" cy=".15" r=".85">
          <stop stopColor="#fff" />
          <stop offset=".42" stopColor="#e4ebf6" />
          <stop offset=".7" stopColor="#9faaba" />
          <stop offset=".92" stopColor="#555f74" />
          <stop offset="1" stopColor="#cad4ee" />
        </radialGradient>
        <linearGradient id="chrome-trim" x1="0" y1="0" x2=".2" y2="1">
          <stop stopColor="#6e7991" />
          <stop offset=".22" stopColor="#fafcff" />
          <stop offset=".48" stopColor="#8d98af" />
          <stop offset=".59" stopColor="#25293c" />
          <stop offset=".83" stopColor="#68718c" />
          <stop offset="1" stopColor="#d0d9fa" />
        </linearGradient>
        <linearGradient id="dark-metal" x2=".3" y2="1">
          <stop stopColor="#52586d" />
          <stop offset=".42" stopColor="#1d2132" />
          <stop offset="1" stopColor="#060711" />
        </linearGradient>
        <radialGradient id="glass" cy=".3" cx=".42" r=".84">
          <stop stopColor="#232942" />
          <stop offset=".67" stopColor="#060813" />
          <stop offset="1" stopColor="#343a55" />
        </radialGradient>
        <linearGradient id="glint" x2=".25" y2="1">
          <stop stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#bacaff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="projection" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#b48bff" stopOpacity="0" />
          <stop offset=".76" stopColor="#a671ff" stopOpacity=".17" />
          <stop offset="1" stopColor="#f4e5ff" stopOpacity=".95" />
        </linearGradient>
        <filter id="bot-bloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
    </svg>
  )
}

// All parts are positioned relative to the centre of the visor.
export function Helmet({ large = false }) {
  return (
    <g>
      <g transform="translate(-47 -71) rotate(-16)">
        <rect x="-4" y="-31" width="8" height="36" rx="4" fill="url(#chrome-trim)" />
        <circle cy="-31" r="13" fill="url(#dark-metal)" />
        <circle cy="-31" r="10" fill="currentColor" className="beacon" />
        <circle cx="-3" cy="-34" r="4" fill="white" />
      </g>
      <rect x="-143" y="-38" width="286" height="76" rx="33" fill="url(#chrome-trim)" />
      <rect x="-126" y="-92" width="252" height="180" rx="79" fill="url(#porcelain)" stroke="#edf2ff" strokeWidth="2" />
      <path d="M-108 -50 Q-93 -87 -41 -86 H33 Q-77 -76 -108 -50" fill="white" />
      <rect x="-92" y="-65" width="205" height="136" rx="59" fill="url(#chrome-trim)" />
      <rect x="-87" y="-60" width="195" height="126" rx="54" fill="url(#glass)" stroke="#131626" strokeWidth="4" />
      <path d="M-78 -13 Q-71 -55 -30 -55 H51 Q83 -55 95 -24 Q42 -43 -78 -13" fill="url(#glint)" />
      <ellipse cx="-119" cy="4" rx="25" ry="44" fill="url(#dark-metal)" />
      <ellipse cx="-125" cy="2" rx="23" ry="40" fill="url(#porcelain)" />
      <ellipse cx="-131" cy="3" rx="13" ry="28" fill="#383b50" stroke="currentColor" strokeWidth="4" />
      <g className={large ? 'robot-gaze' : undefined}>
        <g className="bot-eyes" fill="currentColor">
          {[-27, 53].map(x => (
            <g key={x}>
              {large && <rect x={x - 12} y="-22" width="24" height="47" rx="12" filter="url(#bot-bloom)" />}
              <rect x={x - 10} y="-22" width="20" height="46" rx="10" />
              <rect x={x - 6} y="-18" width="12" height="35" rx="6" fill="white" opacity=".65" />
            </g>
          ))}
        </g>
        <path d="M2 25 Q13 37 24 25" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </g>
    </g>
  )
}

export function PredictionRobot() {
  return (
    <g className="prediction-robot">
      <g className="projector-arm">
        <path d="M289 294 Q335 406 413 354" fill="none" stroke="url(#dark-metal)" strokeWidth="39" strokeLinecap="round" />
        <path d="M288 286 L329 352" stroke="url(#porcelain)" strokeWidth="54" strokeLinecap="round" />
        <circle cx="342" cy="365" r="23" fill="url(#chrome-trim)" />
        <circle cx="342" cy="365" r="12" fill="url(#dark-metal)" stroke="currentColor" strokeWidth="3" />
        <path d="M364 347 Q383 328 421 326 L435 361 Q404 393 371 387 Q358 377 364 347" fill="url(#porcelain)" />
        <path d="M427 345 L445 340" stroke="url(#dark-metal)" strokeWidth="28" />
        <g fill="url(#porcelain)">
          <rect x="430" y="323" width="74" height="34" rx="17" />
          {[0, 1, 2].map(i => (
            <rect key={i} x={476 + 10 * i} y={320 + 5 * i} width="45" height="16" rx="8"
              transform={'rotate(-30 ' + (478 + 10 * i) + ' 330)'} stroke="#757991" />
          ))}
          <rect x="419" y="304" width="19" height="39" rx="10" transform="rotate(-35 428 317)" />
        </g>
        <ellipse cx="463" cy="326" rx="31" ry="7" fill="currentColor" />
      </g>
      <rect x="188" y="221" width="68" height="73" rx="24" fill="url(#chrome-trim)" />
      <path d="M122 301 Q120 260 180 259 H263 Q321 264 304 327 Q284 405 222 411 Q153 411 122 301" fill="url(#porcelain)" />
      <path d="M137 297 Q161 270 290 282 L280 263 L153 251Z" fill="#3c4459" opacity=".55" />
      <path d="M171 385 Q223 411 277 379 Q225 436 171 385" fill="url(#dark-metal)" />
      <path d="M190 405 Q221 417 251 403" stroke="currentColor" strokeWidth="5" fill="none" />
      <g transform="translate(231 333) rotate(6)">
        <circle r="33" fill="url(#chrome-trim)" />
        <circle r="28" fill="url(#glass)" />
        <path d="M-17 12 L0 -18 L5 -9 L-7 12Z" fill="white" />
        <path d="M0 12 L8 -3 L17 12Z" fill="currentColor" />
      </g>
      <g className="robot-arm">
        <circle cx="136" cy="297" r="32" fill="url(#dark-metal)" />
        <rect x="91" y="276" width="60" height="96" rx="31" transform="rotate(20 121 324)" fill="url(#porcelain)" />
        <circle cx="109" cy="362" r="22" fill="url(#chrome-trim)" />
        <rect x="82" y="366" width="58" height="51" rx="23" fill="url(#porcelain)" transform="rotate(-15 111 390)" />
        <path d="M99 400 L102 416 M113 398 L117 416" stroke="#485069" strokeWidth="3" />
      </g>
      <g transform="translate(227 167) rotate(-7)">
        <g className="robot-head"><Helmet large /></g>
      </g>
    </g>
  )
}
