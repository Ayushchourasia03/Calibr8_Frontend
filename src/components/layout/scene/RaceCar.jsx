import { useId } from 'react';

function Wheel({ x, r, band }) {
  return (
    <g transform={`translate(${x} ${62 - r})`}>
      <circle r={r} fill="#0b0c0e" />
      <circle r={r - 2.6} fill="none" stroke={band} strokeWidth="1.5" strokeDasharray={`${r * 2.1} ${r * 0.5}`} />
      <g className="race-wheel">
        <circle r={r * 0.58} fill="#2b2f36" />
        {[0, 36, 72, 108, 144].map((a) => <rect key={a} x={-r * 0.56} y="-1" width={r * 1.12} height="2" rx="1" fill="#aab1bd" transform={`rotate(${a})`} />)}
        <circle r={r * 0.17} fill="#e9ecf1" />
      </g>
      <path d={`M${-r * 0.72} ${-r * 0.5} A${r * 0.88} ${r * 0.88} 0 0 1 ${r * 0.3} ${-r * 0.82}`} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  );
}

/** A single-seater in profile, facing right. `livery` = [light, main, dark, tyre band]. */
export function RaceCar({ livery = ['#ff6a5c', '#e0303d', '#8f121d', '#ffd23f'], number = 8, width = 216, className }) {
  const id = useId().replace(/:/g, '');
  const [light, main, dark, band] = livery;
  return (
    <svg viewBox="0 0 264 66" width={width} className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={light} /><stop offset=".45" stopColor={main} /><stop offset="1" stopColor={dark} /></linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3f48" /><stop offset="1" stopColor="#0d0f12" /></linearGradient>
      </defs>
      <ellipse cx="134" cy="63" rx="118" ry="2.6" fill="#000" opacity=".38" />
      {/* rear wing */}
      <path d="M22 26 L34 48 L42 48 L33 24Z" fill={`url(#${id}c)`} />
      <path d="M6 9 H36 L39 31 H13 Z" fill={`url(#${id}b)`} />
      <path d="M4 7 H39 L40 12 H6Z" fill="#14161a" /><path d="M10 16 H37" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" />
      {/* floor */}
      <path d="M30 54 H214 L222 58 H36 Z" fill={`url(#${id}c)`} />
      {/* engine cover, airbox and sidepod */}
      <path d="M32 47 C48 37 66 29 92 22 L106 10 Q112 6.5 119 9 L125 22 L128 31 H160 L206 41 Q232 46 250 53 L246 56 H40 Q30 54 32 47Z" fill={`url(#${id}b)`} />
      <path d="M107 11 Q112 7.5 118 10 L120 17 H104Z" fill="#111317" />
      <path d="M50 42 Q74 30 100 25" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M84 53 Q86 39 102 37 H150 Q162 38 170 46 L176 53Z" fill={dark} /><path d="M101 38.5 H149 Q158 39 165 45 H92 Q94 40 101 38.5Z" fill={main} /><path d="M150 39 Q160 40 167 47 L152 48Z" fill="#0d0f12" />
      <path d="M176 38 L210 45 Q230 49 244 53.5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.8" strokeLinecap="round" />
      {/* cockpit, driver and halo */}
      <path d="M125 24 Q128 33 138 33 H160 Q154 27 146 26Z" fill="#0c0d10" />
      <circle cx="136.5" cy="21.5" r="7.4" fill="#f4f6f9" /><path d="M137 18 H144 Q145 22 143.4 24.4 H137Z" fill="#1b2a44" /><path d="M129.6 19.5 Q133 14.6 139 14.6" stroke={main} strokeWidth="2.6" fill="none" />
      <path d="M122 16.5 Q142 9 156 29" fill="none" stroke="#1a1d22" strokeWidth="3.2" strokeLinecap="round" />
      {/* number */}
      <circle cx="75" cy="42" r="8.4" fill="#fff" /><text x="75" y="46.3" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="Inter, system-ui, sans-serif" fill="#15171a">{number}</text>
      {/* front wing */}
      <path d="M226 55 H262 L260 59 H222Z" fill="#14161a" /><path d="M250 46 H262 V59 H247Z" fill={main} /><path d="M232 51 L256 53" stroke={light} strokeWidth="2" strokeLinecap="round" />
      <path d="M176 46 L208 50 M170 52 L206 54" stroke="#0d0f12" strokeWidth="1.8" />
      <rect className="race-light" x="27" y="42" width="4" height="6" rx="1" fill="#ff2e3d" />
      <Wheel x={54} r={17} band={band} />
      <Wheel x={210} r={15.5} band={band} />
    </svg>
  );
}

const SILVER = ['#ffffff', '#b8c0cc', '#5f6875', '#ff4d5a'];

/** The Racer theme's track along the foot of the page, with two cars going past. */
export function RaceTrack() {
  return (
    <div className="race" aria-hidden="true">
      <div className="race-road"><i className="race-kerb" /><i className="race-dash" /></div>
      <div className="race-run race-run--lead"><span className="race-wind" /><div className="race-body"><RaceCar /></div></div>
      <div className="race-run race-run--chase"><span className="race-wind race-wind--silver" /><div className="race-body"><RaceCar livery={SILVER} number={70} width={190} /></div></div>
    </div>
  );
}
