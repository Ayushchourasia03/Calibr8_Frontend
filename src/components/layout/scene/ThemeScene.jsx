import { Particles } from './Particles';

/*
 * What lives behind the signed-in pages. Each theme has a drawn scene (here), a few moving
 * particles (Particles.jsx) and its motion in styles/scenes.css. All of it is decorative.
 */
const PARTICLES = { default: 'needles', frost: 'snow', arcade: 'pixels', pearl: 'bubbles', orbit: 'stars', anime: 'petals', storybook: 'motes' };
const TICKS = Array.from({ length: 55 }, (_, i) => -135 + i * 5);

const INVADER = ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'];

const DRAWN = {
  default: () => (
    <svg className="sc-dial" viewBox="0 0 600 600" fill="none" stroke="currentColor">
      <circle cx="300" cy="300" r="286" strokeOpacity=".35" />
      <circle cx="300" cy="300" r="196" strokeOpacity=".3" strokeDasharray="2 9" />
      <g className="sc-spin">{TICKS.map((a, i) => <line key={a} x1="300" y1={i % 9 ? 30 : 22} x2="300" y2={i % 9 ? 42 : 58} strokeWidth={i % 9 ? 1.2 : 2.4} transform={`rotate(${a} 300 300)`} />)}</g>
      <path d="M163 437 A194 194 0 1 1 457 186" strokeWidth="7" strokeOpacity=".55" strokeLinecap="round" />
      <g className="sc-needle"><line x1="300" y1="330" x2="300" y2="112" strokeWidth="5" strokeLinecap="round" /><circle cx="300" cy="300" r="15" fill="currentColor" stroke="none" /></g>
    </svg>
  ),
  frost: () => (
    <>
      <div className="sc-aurora"><i /><i /><i /></div>
      <svg className="sc-floor" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice">
        <path d="M0 320 V190 L120 110 L210 176 L330 62 L470 190 L560 134 L690 214 L840 78 L980 196 L1080 128 L1200 204 V320Z" fill="var(--accent)" opacity=".1" />
        <path d="M330 62 L285 105 L318 98 L338 118 L356 96 L384 112Z M840 78 L796 122 L828 112 L850 134 L868 112 L896 128Z" fill="var(--accent-2)" opacity=".4" />
        <path d="M0 320 V256 L160 190 L300 262 L440 204 L620 276 L780 208 L930 270 L1080 214 L1200 262 V320Z" fill="var(--accent)" opacity=".15" />
      </svg>
    </>
  ),
  arcade: () => (
    <>
      <div className="sc-invaders">{[0, 1, 2, 3, 4, 5].map((k) => <svg key={k} viewBox="0 0 11 8" width="44" shapeRendering="crispEdges">{INVADER.flatMap((row, y) => [...row].map((on, x) => on === '1' && <rect key={`${x}${y}`} x={x} y={y} width="1.02" height="1.02" fill={k % 3 === 1 ? 'var(--accent-3)' : 'var(--accent)'} />))}</svg>)}</div>
      <div className="sc-sun" />
      <div className="sc-grid"><i /></div>
    </>
  ),
  racer: () => (
    <>
      <svg className="sc-circuit" viewBox="0 0 700 420" fill="none">
        <path d="M70 330 C20 250 90 190 170 210 S270 150 220 90 S360 10 430 70 S560 60 620 130 S640 250 540 250 S430 300 470 350 S300 410 230 360 S110 390 70 330Z" stroke="var(--line-strong)" strokeWidth="22" strokeLinejoin="round" />
        <path className="sc-lap" pathLength="1" d="M70 330 C20 250 90 190 170 210 S270 150 220 90 S360 10 430 70 S560 60 620 130 S640 250 540 250 S430 300 470 350 S300 410 230 360 S110 390 70 330Z" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <div className="sc-flag" />
      <div className="sc-streaks"><i /><i /><i /><i /></div>
    </>
  ),
  pearl: () => (
    <svg className="sc-silk" viewBox="0 0 1400 700" preserveAspectRatio="none">
      <defs><linearGradient id="silk" x1="0" x2="1"><stop offset="0" stopColor="#c77dff" /><stop offset=".5" stopColor="#f2a3cd" /><stop offset="1" stopColor="#7cc8dc" /></linearGradient></defs>
      {[0, 1, 2].map((k) => <path key={k} className={`sc-wave sc-wave--${k}`} fill="url(#silk)" opacity={0.17 - k * 0.035} d={`M-200 ${300 + k * 90} C100 ${120 + k * 90} 350 ${470 + k * 70} 700 ${300 + k * 80} S1250 ${130 + k * 90} 1600 ${330 + k * 70} V${440 + k * 90} C1250 ${260 + k * 80} 1050 ${560 + k * 70} 700 ${420 + k * 80} S100 ${300 + k * 80} -200 ${450 + k * 80}Z`} />)}
    </svg>
  ),
  editorial: () => (
    <>
      <div className="sc-columns" />
      <span className="sc-amp">&amp;</span>
    </>
  ),
  orbit: () => (
    <svg className="sc-planet" viewBox="0 0 800 800" fill="none">
      <defs>
        <radialGradient id="pl" cx=".32" cy=".28" r=".85"><stop offset="0" stopColor="#8ff3ff" /><stop offset=".35" stopColor="#5b7bff" /><stop offset=".72" stopColor="#3a1f86" /><stop offset="1" stopColor="#0a0524" /></radialGradient>
        <linearGradient id="rg" x1="0" x2="1"><stop offset="0" stopColor="#35e6ff" stopOpacity="0" /><stop offset=".3" stopColor="#35e6ff" /><stop offset=".7" stopColor="#a78bfa" /><stop offset="1" stopColor="#f472b6" stopOpacity="0" /></linearGradient>
      </defs>
      <g stroke="var(--line-strong)"><ellipse cx="400" cy="400" rx="385" ry="150" transform="rotate(-18 400 400)" strokeDasharray="3 9" /><ellipse cx="400" cy="400" rx="300" ry="110" transform="rotate(-18 400 400)" /></g>
      <path d="M190 468 A222 62 -18 0 1 610 332" stroke="url(#rg)" strokeWidth="13" opacity=".55" />
      <circle cx="400" cy="400" r="138" fill="url(#pl)" />
      <path d="M272 372 Q400 424 534 366 M264 420 Q400 478 530 428" stroke="#fff" strokeOpacity=".13" strokeWidth="11" />
      <path d="M190 468 A222 62 -18 0 0 610 332" stroke="url(#rg)" strokeWidth="13" />
      <g className="sc-moon"><circle r="15" fill="#dbe4ff" /><circle cx="-4" cy="-4" r="4" fill="#9fb0e0" /><circle cx="5" cy="5" r="2.6" fill="#9fb0e0" /></g>
    </svg>
  ),
  anime: () => (
    <>
      <div className="sc-hinomaru" />
      <svg className="sc-branch" viewBox="0 0 620 420" fill="none">
        <path d="M620 20 C520 40 470 92 380 104 S240 150 150 138 M470 74 C440 130 400 170 340 196 M330 114 C300 74 262 52 214 46 M250 138 C232 178 200 206 158 220" stroke="var(--sakura-bark)" strokeWidth="9" strokeLinecap="round" />
        {[[150, 138, 1.1], [188, 126, 0.8], [214, 46, 1.15], [262, 66, 0.85], [158, 220, 1], [206, 196, 0.75], [290, 130, 1], [340, 196, 1.2], [374, 166, 0.85], [412, 92, 1.05], [330, 96, 0.8], [470, 92, 1.25], [520, 50, 1], [440, 130, 0.9], [566, 52, 1.2], [500, 84, 0.8]].map(([x, y, s]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s}) rotate(${x})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0 C-15 -9 -13 -25 -4 -27 L0 -22 L4 -27 C13 -25 15 -9 0 0Z" fill={a % 144 ? 'var(--accent-2)' : 'var(--sakura-light)'} />)}<circle r="4.2" fill="var(--accent)" /></g>
        ))}
      </svg>
    </>
  ),
  comic: () => (
    <>
      <div className="sc-rays" />
      <div className="sc-tone" />
      <svg className="sc-pow" viewBox="0 0 300 220"><path d="M150 6 L176 52 L232 22 L222 76 L292 82 L240 118 L286 160 L220 156 L222 212 L172 172 L138 216 L120 166 L60 198 L74 146 L8 138 L60 104 L18 58 L84 64 L88 12 L128 50Z" fill="var(--accent-3)" stroke="#111" strokeWidth="7" strokeLinejoin="round" /><text x="150" y="134" textAnchor="middle" fontFamily="Bangers, Impact, sans-serif" fontSize="68" fill="var(--pow)" stroke="#111" strokeWidth="2.5" transform="rotate(-8 150 120)">SOLVED!</text></svg>
    </>
  ),
  storybook: () => (
    <>
      <div className="sc-orb" />
      <svg className="sc-floor" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" fill="var(--tale-ink)">
        <path opacity=".45" d="M0 360 V250 Q150 180 320 236 T640 214 T960 236 T1200 198 V360Z" />
        <path opacity=".8" d="M806 262 V150 h-8 v-16 h10 v8 h10 v-8 h10 v8 h10 v-8 h10 v16 h-6 v44 h30 V112 h-8 V96 h10 v8 h9 v-8 h9 v8 h9 v-8 h10 v16 h-7 v74 h28 v-66 h-7 V104 h9 v8 h9 v-8 h10 v8 h9 v-8 h9 v16 h-7 v142Z M870 94 L895 34 L920 94Z M798 132 L823 84 L848 132Z M934 102 L962 46 L990 102Z M894 34 V14 l20 7 l-20 8Z" />
        <g fill="var(--accent-2)" className="sc-windows"><path d="M890 140 v-9 a5 5 0 0 1 10 0 v9Z M820 172 v-9 a4 4 0 0 1 8 0 v9Z M956 150 v-9 a5 5 0 0 1 10 0 v9Z" /></g>
        <path d="M0 360 V300 Q180 232 400 284 T820 262 T1200 282 V360Z" />
        <path d="M90 300 l16 -46 l16 46Z M118 296 l20 -60 l20 60Z M1040 290 l15 -44 l15 44Z M1068 290 l20 -62 l20 62Z M520 292 l13 -38 l13 38Z" />
      </svg>
    </>
  ),
};

export function ThemeScene({ skin, still }) {
  const Drawn = DRAWN[skin] ?? DRAWN.default;
  return (
    <div className="scene" data-scene={skin} aria-hidden="true">
      <div className="scene-stage">
        <Drawn />
        {PARTICLES[skin] && <Particles key={skin} kind={PARTICLES[skin]} still={still} skin={skin} />}
      </div>
    </div>
  );
}
