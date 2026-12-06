import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';

/**
 * Calibr8 brand intro — "Traverse → Calibrate → Lock → Fly-through"
 *
 * Storyboard (all times in ms, driven by the single timeline `T` below):
 *   0.12s  TRAVERSE   A binary tree builds itself level-by-level (BFS order), each node
 *                     popping with a ripple while its edge draws in. → "DSA".
 *   0.98s  CALIBRATE  Edges dissolve; the 7 nodes fly onto a 270° gauge and become its
 *                     stops. The dial track and tick marks draw around them.
 *   1.56s  SWEEP      The needle swings in from zero, lighting each stop it passes
 *                     (blue → violet), overshoots and settles at the 5th stop.
 *   2.42s  LOCK       Hub pulses, a shockwave ring fires, the mark lifts.
 *   2.56s  WORDMARK   "Calibrate" rises letter-by-letter, then "ate" collapses and an ∞
 *                     rotates upright into a gradient "8" → "Calibr8". Tagline tracks in.
 *   4.48s  REVEAL     The camera flies through the hub while an iris opens from the hub
 *                     outward, revealing the already-rendered landing page beneath.
 *   5.30s  DONE       The overlay is removed in the same frame the iris finishes
 *                     (animationend + flushSync — no timer gap).
 *
 * Production details:
 *   - Zero dependencies beyond React; all styles are injected and namespaced `c8-`.
 *   - prefers-reduced-motion: never shown. Optional `oncePerSession`.
 *   - Skippable: "Skip intro" button, any key, or tap/click anywhere.
 *   - Landing page can sync its own entrance with `useIntroPhase()`
 *     ('intro' | 'revealing' | 'done') or the window events below.
 *   - Iris uses a registered CSS custom property; browsers without
 *     CSS.registerProperty fall back to a fade with identical timing.
 */

/* ─────────────────────────────── Brand ─────────────────────────────── */
const BRAND_A = '#2F7BFF';
const BRAND_B = '#B16BFF';
const lerpBrand = (t) => `rgb(${Math.round(47 + 130 * t)},${Math.round(123 - 16 * t)},255)`;

/* ───────────────────── Timeline (ms) — single source of truth ───────────────────── */
const T = {
  node: [120, 250, 290, 400, 440, 480, 520], // tree nodes, BFS order
  fly: 980,
  flyDur: 560,
  flyStagger: 24,
  track: 1120,
  trackDur: 640,
  ticks: 1200,
  tickStep: 16,
  hub: 1500,
  needle: 1560,
  needleDur: 980,
  lock: 2420,
  lift: 2440,
  liftDur: 760,
  letters: 2560,
  letterStep: 42,
  letterDur: 620,
  morph: 3420,
  morphDur: 520,
  eight: 3500,
  eightDur: 640,
  tag: 3680,
  tagDur: 700,
  exit: 4480,
  exitDur: 820,
};
// When the needle passes each lit stop (135°, 180°, 225°, 270°, 315°), relative to T.needle.
const LIT_OFFSETS = [10, 55, 120, 205, 345];
const SKIP_MS = 340;

export const INTRO_DURATION_MS = T.exit + T.exitDur;
export const INTRO_REVEAL_EVENT = 'calibr8:intro-reveal';
export const INTRO_DONE_EVENT = 'calibr8:intro-done';
const SEEN_KEY = 'calibr8:intro-seen';

/* ─────────────────────────────── Geometry ─────────────────────────────── */
const C = 100;
const R = 72;
const NEEDLE_DEG = 315;
const polar = (deg, r = R) => {
  const rad = (deg * Math.PI) / 180;
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
};
const pt = (deg, r) => polar(deg, r).map((n) => +n.toFixed(2)).join(' ');
const TRACK_D = `M${pt(135)}A${R} ${R} 0 1 1 ${pt(45)}`;
const PROGRESS_D = `M${pt(135)}A${R} ${R} 0 0 1 ${pt(NEEDLE_DEG)}`;
const TICKS = Array.from({ length: 28 }, (_, i) => 135 + (i * 270) / 27);
const tickD = (a) => `M${pt(a, 57)}L${pt(a, 62)}`;

// Tree layout (BFS order) and the gauge angle each node flies to.
const TREE = [
  { x: 100, y: 50, dial: 270 },
  { x: 60, y: 95, dial: 225 },
  { x: 140, y: 95, dial: 315 },
  { x: 40, y: 140, dial: 180 },
  { x: 80, y: 140, dial: 135 },
  { x: 120, y: 140, dial: 45 },
  { x: 160, y: 140, dial: 0 },
];
const EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
const gaugeRank = (dial) => ((dial - 135 + 360) % 360) / 45; // 135°→0 … 45°→6
const litIndex = (dial) => (dial >= 135 && dial <= NEEDLE_DEG ? (dial - 135) / 45 : -1);

/* ─────────────────────── Phase store (for the landing page) ─────────────────────── */
let phase = 'intro';
const listeners = new Set();
function setPhase(next) {
  if (phase === next) return;
  phase = next;
  listeners.forEach((fn) => fn(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(next === 'done' ? INTRO_DONE_EVENT : INTRO_REVEAL_EVENT));
  }
}

/** 'intro' while the splash covers the page, 'revealing' during the iris, 'done' after. */
export function useIntroPhase() {
  const [value, setValue] = useState(phase);
  useEffect(() => {
    setValue(phase);
    listeners.add(setValue);
    return () => listeners.delete(setValue);
  }, []);
  return value;
}

/* ─────────────────────────────── Capability checks ─────────────────────────────── */
function shouldShow(oncePerSession) {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (oncePerSession) {
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return false;
    } catch {
      /* storage blocked — just show it */
    }
  }
  return true;
}

let irisSupport;
function supportsIris() {
  if (irisSupport !== undefined) return irisSupport;
  const css = typeof window !== 'undefined' ? window.CSS : undefined;
  const maskOk =
    !!css?.supports &&
    (css.supports('mask-image', 'radial-gradient(#000, #000)') ||
      css.supports('-webkit-mask-image', 'radial-gradient(#000, #000)'));
  if (!maskOk || typeof css.registerProperty !== 'function') return (irisSupport = false);
  try {
    css.registerProperty({ name: '--c8-hole', syntax: '<length>', inherits: false, initialValue: '0px' });
  } catch {
    /* already registered (HMR / second mount) — still usable */
  }
  return (irisSupport = true);
}

/* ─────────────────────────────── Static logo ─────────────────────────────── */
/**
 * The settled final frame of the intro, for the header / favicon / app icon.
 * Strokes are optically thickened so it holds up at 20–40px. Inherits `color`.
 */
export function CalibrateMark({ size = 32, className, title = 'Calibr8' }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id={`${uid}g`} gradientUnits="userSpaceOnUse" x1="49" y1="151" x2="151" y2="49">
          <stop offset="0" stopColor={BRAND_A} />
          <stop offset="1" stopColor={BRAND_B} />
        </linearGradient>
      </defs>
      <path d={TRACK_D} fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="7" strokeLinecap="round" />
      {size >= 56 &&
        TICKS.map((a) => (
          <path key={a} d={tickD(a)} stroke="currentColor" strokeOpacity=".24" strokeWidth="2" strokeLinecap="round" />
        ))}
      <path d={PROGRESS_D} fill="none" stroke={`url(#${uid}g)`} strokeWidth="8" strokeLinecap="round" />
      {TREE.map(({ dial }) => {
        const [x, y] = polar(dial);
        const li = litIndex(dial);
        return li < 0 ? (
          <circle key={dial} cx={x} cy={y} r="7" fill="currentColor" fillOpacity=".3" />
        ) : (
          <circle key={dial} cx={x} cy={y} r="9.5" fill={lerpBrand(li / 4)} />
        );
      })}
      <path d="M100 114V40" transform={`rotate(${NEEDLE_DEG - 270} 100 100)`} stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
      <circle cx="100" cy="100" r="13" fill="currentColor" />
    </svg>
  );
}

/* ─────────────────────────────── Intro ─────────────────────────────── */
const ms = (n) => `${Math.round(n)}ms`;
const ROOT_VARS = Object.fromEntries(
  Object.entries(T)
    .filter(([, v]) => typeof v === 'number')
    .map(([k, v]) => [`--t-${k}`, ms(v)]),
);
const WORD = 'Calibrate';

export function IntroSplash({ onDone, oncePerSession = false }) {
  const [visible, setVisible] = useState(() => shouldShow(oncePerSession));
  const [iris] = useState(() => (visible ? supportsIris() : false));
  const [skipping, setSkipping] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const uid = useId().replace(/:/g, '');

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    // Commit the unmount synchronously, in the same frame the exit animation ended.
    flushSync(() => setVisible(false));
    setPhase('done');
    onDoneRef.current?.();
  }, []);

  const skip = useCallback(() => {
    if (!doneRef.current) setSkipping(true);
  }, []);

  // Not shown at all (reduced motion / already seen) → announce immediately.
  useEffect(() => {
    if (!visible && !doneRef.current) {
      doneRef.current = true;
      setPhase('done');
      onDoneRef.current?.();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    if (oncePerSession) {
      try {
        window.sessionStorage.setItem(SEEN_KEY, '1');
      } catch {
        /* ignore */
      }
    }
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    // Safety net only (e.g. background tab where animation events are throttled).
    const safety = setTimeout(finish, INTRO_DURATION_MS + 600);
    const onKey = (e) => {
      if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;
      skip();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(safety);
      window.removeEventListener('keydown', onKey);
      root.style.overflow = prevOverflow;
    };
  }, [visible, oncePerSession, finish, skip]);

  useEffect(() => {
    if (!skipping) return undefined;
    setPhase('revealing');
    const t = setTimeout(finish, SKIP_MS + 200);
    return () => clearTimeout(t);
  }, [skipping, finish]);

  const isExit = (e) => e.target === e.currentTarget && e.animationName.startsWith('c8-exit');

  if (!visible || typeof document === 'undefined') return null;

  const gradId = `${uid}arc`;
  const glowId = `${uid}glow`;

  return createPortal(
    <div
      className={`c8-root ${iris ? 'c8-iris' : 'c8-fade'}${skipping ? ' c8-skip' : ''}`}
      style={ROOT_VARS}
      role="status"
      aria-live="polite"
      onPointerDown={skip}
      onAnimationStart={(e) => isExit(e) && setPhase('revealing')}
      onAnimationEnd={(e) => isExit(e) && finish()}
    >
      <style>{CSS}</style>
      <span className="c8-sr">Loading Calibr8</span>
      <div className="c8-bg" aria-hidden="true" />
      <div className="c8-grid" aria-hidden="true" />

      <div className="c8-through">
        <div className="c8-lockup">
          <svg className="c8-svg" viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="49" y1="151" x2="151" y2="49">
                <stop offset="0" stopColor={BRAND_A} />
                <stop offset="1" stopColor={BRAND_B} />
              </linearGradient>
              <filter id={glowId} filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240">
                <feGaussianBlur stdDeviation="3.2" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g className="c8-zoom">
              <g className="c8-bump">
                {/* Gauge */}
                <path className="c8-track" d={TRACK_D} pathLength="1" />
                {TICKS.map((a, i) => (
                  <path key={a} className="c8-tick" d={tickD(a)} style={{ '--d': ms(T.ticks + i * T.tickStep) }} />
                ))}
                <path
                  className="c8-progress"
                  d={PROGRESS_D}
                  pathLength="1"
                  stroke={`url(#${gradId})`}
                  filter={`url(#${glowId})`}
                />

                {/* Tree edges */}
                {EDGES.map(([p, c]) => (
                  <path
                    key={`${p}-${c}`}
                    className="c8-edge"
                    d={`M${TREE[p].x} ${TREE[p].y}L${TREE[c].x} ${TREE[c].y}`}
                    pathLength="1"
                    style={{ '--d': ms(T.node[c] - 60) }}
                  />
                ))}

                {/* Nodes: tree → gauge stops */}
                {TREE.map(({ x, y, dial }, i) => {
                  const [x1, y1] = polar(dial);
                  const li = litIndex(dial);
                  const color = li >= 0 ? lerpBrand(li / 4) : undefined;
                  return (
                    <g
                      key={dial}
                      className="c8-n-fly"
                      style={{
                        '--x0': `${x}px`,
                        '--y0': `${y}px`,
                        '--x1': `${x1.toFixed(2)}px`,
                        '--y1': `${y1.toFixed(2)}px`,
                        '--fd': ms(T.fly + gaugeRank(dial) * T.flyStagger),
                      }}
                    >
                      {li >= 0 && (
                        <circle
                          className="c8-n-halo"
                          r="13"
                          fill={color}
                          style={{ '--ld': ms(T.needle + LIT_OFFSETS[li]) }}
                        />
                      )}
                      <g className="c8-n-pop" style={{ '--d': ms(T.node[i]) }}>
                        <circle className="c8-n-ripple" r="6" />
                        <circle className="c8-n-base" r="6" />
                        <circle className="c8-n-bright" r="6" />
                        {li >= 0 && (
                          <circle
                            className="c8-n-lit"
                            r="6.6"
                            fill={color}
                            style={{ '--ld': ms(T.needle + LIT_OFFSETS[li]) }}
                          />
                        )}
                      </g>
                    </g>
                  );
                })}

                {/* Needle + hub */}
                <g className="c8-needle">
                  <path d="M100 108V40" className="c8-needle-line" />
                </g>
                <g className="c8-hub">
                  <circle cx="100" cy="100" r="11" className="c8-hub-ring" />
                  <circle cx="100" cy="100" r="6" className="c8-hub-dot" />
                </g>
                <circle className="c8-burst" cx="100" cy="100" r={R} stroke={`url(#${gradId})`} />
              </g>
            </g>
          </svg>

          <div className="c8-below" aria-hidden="true">
            <div className="c8-word">
              {WORD.slice(0, 6)
                .split('')
                .map((ch, i) => (
                  <Letter key={i} ch={ch} i={i} />
                ))}
              <span className="c8-ate">
                {WORD.slice(6)
                  .split('')
                  .map((ch, i) => (
                    <Letter key={i} ch={ch} i={i + 6} />
                  ))}
              </span>
              <span className="c8-eight">8</span>
            </div>
            <div className="c8-tag">DSA · Interviews · Placements</div>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="c8-skipbtn"
        onClick={skip}
        onPointerDown={(e) => e.stopPropagation()}
      >
        Skip intro
      </button>
    </div>,
    document.body,
  );
}

function Letter({ ch, i }) {
  return (
    <span className="c8-cw">
      <span className="c8-ch" style={{ '--d': ms(T.letters + i * T.letterStep) }}>
        {ch}
      </span>
    </span>
  );
}

/* ─────────────────────────────── Styles ─────────────────────────────── */
const CSS = `
.c8-root{position:fixed;inset:0;z-index:100;display:grid;place-items:center;overflow:hidden;
  background:var(--bg,#07080C);color:var(--fg,#EEF1FF);-webkit-user-select:none;user-select:none;cursor:default;
  -webkit-tap-highlight-color:transparent;
  --lift:clamp(32px,7vmin,60px);--mark:clamp(140px,30vmin,230px);
  --e-out:cubic-bezier(.2,.8,.2,1);--e-io:cubic-bezier(.65,0,.35,1);--e-in:cubic-bezier(.7,0,.84,0);
  --e-pop:cubic-bezier(.34,1.56,.64,1)}
.c8-root *{box-sizing:border-box}

/* Exit: iris opens from the hub (or fades where @property is unavailable) */
.c8-iris{-webkit-mask-image:radial-gradient(circle at 50% calc(50% - var(--lift)),transparent calc(var(--c8-hole) - 2px),#000 var(--c8-hole));
  mask-image:radial-gradient(circle at 50% calc(50% - var(--lift)),transparent calc(var(--c8-hole) - 2px),#000 var(--c8-hole));
  animation:c8-exit-iris var(--t-exitDur) var(--e-io) var(--t-exit) forwards}
.c8-fade{animation:c8-exit-fade var(--t-exitDur) var(--e-io) var(--t-exit) forwards}
.c8-root.c8-skip{animation:c8-exit-skip ${SKIP_MS}ms var(--e-out) forwards}
@keyframes c8-exit-iris{from{--c8-hole:0px}to{--c8-hole:150vmax}}
@keyframes c8-exit-fade{0%,35%{opacity:1}100%{opacity:0}}
@keyframes c8-exit-skip{to{opacity:0;transform:scale(1.03)}}

/* Atmosphere */
.c8-bg{position:absolute;inset:-15%;pointer-events:none;
  background:radial-gradient(38vmax 28vmax at 32% 38%,rgba(47,123,255,.20),transparent 70%),
             radial-gradient(38vmax 28vmax at 68% 62%,rgba(177,107,255,.17),transparent 70%);
  animation:c8-bg 5.4s var(--e-out) both}
@keyframes c8-bg{0%{opacity:0;transform:scale(1.15) rotate(-6deg)}30%{opacity:1}100%{opacity:1;transform:scale(1) rotate(4deg)}}
.c8-grid{position:absolute;inset:0;pointer-events:none;
  background-image:radial-gradient(circle,rgba(150,165,255,.16) 1px,transparent 1.6px);background-size:26px 26px;
  -webkit-mask-image:radial-gradient(circle at 50% 45%,#000,transparent 62%);mask-image:radial-gradient(circle at 50% 45%,#000,transparent 62%);
  opacity:0;animation:c8-in 1.4s ease .1s forwards}

/* Lockup */
.c8-through{position:relative;transform-origin:50% calc(50% - var(--lift));
  animation:c8-through var(--t-exitDur) var(--e-in) var(--t-exit) forwards}
@keyframes c8-through{0%{transform:scale(1);opacity:1;filter:blur(0)}60%{opacity:0}100%{transform:scale(2.8);opacity:0;filter:blur(6px)}}
.c8-lockup{position:relative;width:var(--mark);height:var(--mark);animation:c8-lift var(--t-liftDur) var(--e-out) var(--t-lift) both}
@keyframes c8-lift{to{transform:translateY(calc(-1 * var(--lift)))}}

/* Mark */
.c8-svg{display:block;width:100%;height:100%;overflow:visible}
.c8-svg *{transform-box:view-box}
.c8-zoom{transform-origin:100px 100px;animation:c8-zoom var(--t-flyDur) var(--e-io) var(--t-fly) both}
@keyframes c8-zoom{from{transform:scale(1.28)}to{transform:scale(1)}}
.c8-bump{transform-origin:100px 100px;animation:c8-bump 520ms var(--e-out) var(--t-lock) both}
@keyframes c8-bump{0%{transform:scale(1)}30%{transform:scale(1.07)}100%{transform:scale(1)}}

.c8-track{fill:none;stroke:currentColor;stroke-opacity:.14;stroke-width:3;stroke-linecap:round;
  stroke-dasharray:1;stroke-dashoffset:1;animation:c8-draw var(--t-trackDur) var(--e-io) var(--t-track) forwards}
.c8-tick{stroke:currentColor;stroke-opacity:.28;stroke-width:1.4;stroke-linecap:round;opacity:0;animation:c8-in 240ms ease var(--d) forwards}
.c8-progress{fill:none;stroke-width:3.6;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;
  animation:c8-progress var(--t-needleDur) linear var(--t-needle) forwards}
@keyframes c8-progress{0%{stroke-dashoffset:1;animation-timing-function:cubic-bezier(.22,.9,.25,1)}60%,100%{stroke-dashoffset:0}}
.c8-edge{fill:none;stroke:currentColor;stroke-opacity:.38;stroke-width:1.6;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;
  animation:c8-draw 340ms var(--e-out) var(--d) forwards,c8-out 280ms ease var(--t-fly) forwards}
@keyframes c8-draw{to{stroke-dashoffset:0}}
@keyframes c8-in{to{opacity:1}}
@keyframes c8-out{to{opacity:0}}

.c8-n-fly,.c8-n-pop,.c8-n-pop *,.c8-n-halo{transform-origin:0 0}
.c8-n-fly{animation:c8-fly var(--t-flyDur) var(--e-io) var(--fd) both}
@keyframes c8-fly{from{transform:translate(var(--x0),var(--y0)) scale(1)}to{transform:translate(var(--x1),var(--y1)) scale(.75)}}
.c8-n-pop{animation:c8-pop 460ms var(--e-pop) var(--d) both}
@keyframes c8-pop{from{transform:scale(0)}to{transform:scale(1)}}
.c8-n-base{fill:currentColor;fill-opacity:.22}
.c8-n-bright{fill:currentColor;animation:c8-out 520ms ease calc(var(--t-fly) + 200ms) forwards}
.c8-n-ripple{fill:none;stroke:currentColor;stroke-width:1.2;opacity:0;animation:c8-ripple 700ms var(--e-out) var(--d) forwards}
@keyframes c8-ripple{from{opacity:.6;transform:scale(1)}to{opacity:0;transform:scale(3)}}
.c8-n-lit{opacity:0;animation:c8-in 220ms ease var(--ld) forwards}
.c8-n-halo{opacity:0;animation:c8-halo 700ms var(--e-out) var(--ld) forwards}
@keyframes c8-halo{0%{opacity:0;transform:scale(.4)}40%{opacity:.55}100%{opacity:.22;transform:scale(1)}}

.c8-needle{transform-origin:100px 100px;opacity:0;
  animation:c8-needle var(--t-needleDur) linear var(--t-needle) both,c8-in 120ms ease var(--t-needle) forwards}
@keyframes c8-needle{
  0%{transform:rotate(-135deg);animation-timing-function:cubic-bezier(.22,.9,.25,1)}
  60%{transform:rotate(62deg);animation-timing-function:cubic-bezier(.45,0,.55,1)}
  80%{transform:rotate(41deg);animation-timing-function:cubic-bezier(.45,0,.55,1)}
  100%{transform:rotate(45deg)}}
.c8-needle-line{fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round}
.c8-hub{transform-origin:100px 100px;animation:c8-pop 520ms var(--e-pop) var(--t-hub) both}
.c8-hub-ring{fill:var(--bg,#07080C);stroke:currentColor;stroke-opacity:.35;stroke-width:1.5}
.c8-hub-dot{fill:currentColor}
.c8-burst{fill:none;stroke-width:2;transform-origin:100px 100px;opacity:0;animation:c8-burst 900ms var(--e-out) var(--t-lock) forwards}
@keyframes c8-burst{from{opacity:.75;transform:scale(1)}to{opacity:0;transform:scale(1.75)}}

/* Wordmark */
.c8-below{position:absolute;left:50%;top:calc(100% + clamp(16px,3.2vmin,26px));transform:translateX(-50%);
  display:flex;flex-direction:column;align-items:center;gap:clamp(10px,1.8vmin,14px);white-space:nowrap;pointer-events:none}
.c8-word{display:flex;align-items:baseline;font-family:'Space Grotesk','Segoe UI',system-ui,sans-serif;font-weight:700;
  font-size:clamp(36px,8vmin,68px);line-height:1;letter-spacing:-.035em}
.c8-cw{display:inline-block;overflow:hidden;padding:.08em .015em .16em;margin:-.08em -.015em -.16em}
.c8-ch{display:inline-block;animation:c8-rise var(--t-letterDur) var(--e-out) var(--d) both}
@keyframes c8-rise{from{transform:translateY(110%) rotate(6deg);opacity:0;filter:blur(8px)}to{transform:none;opacity:1;filter:blur(0)}}
.c8-ate{display:inline-flex;overflow:hidden;max-width:1.6em;animation:c8-collapse var(--t-morphDur) var(--e-io) var(--t-morph) forwards}
@keyframes c8-collapse{to{max-width:0;opacity:0;filter:blur(6px)}}
.c8-eight{display:inline-block;max-width:0;opacity:0;padding-right:.04em;transform-origin:.3em 55%;
  background:linear-gradient(135deg,${BRAND_A},${BRAND_B});-webkit-background-clip:text;background-clip:text;
  color:transparent;-webkit-text-fill-color:transparent;
  animation:c8-eight var(--t-eightDur) var(--e-out) var(--t-eight) forwards,c8-glint 900ms ease-out calc(var(--t-eight) + 260ms) both}
@keyframes c8-eight{0%{max-width:0;opacity:0;transform:rotate(-90deg) scale(.55)}35%{opacity:1}100%{max-width:.9em;opacity:1;transform:none}}
@keyframes c8-glint{0%,100%{filter:brightness(1) drop-shadow(0 0 0 rgba(120,110,255,0))}35%{filter:brightness(1.5) drop-shadow(0 0 14px rgba(120,110,255,.7))}}
.c8-tag{font:600 clamp(10px,1.5vmin,12px)/1 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;text-transform:uppercase;
  letter-spacing:.3em;padding-left:.3em;color:var(--mu,#8A90A6);opacity:0;animation:c8-tag var(--t-tagDur) var(--e-out) var(--t-tag) forwards}
@keyframes c8-tag{from{opacity:0;letter-spacing:.7em;padding-left:.7em}to{opacity:1;letter-spacing:.3em;padding-left:.3em}}

/* Chrome */
.c8-skipbtn{position:absolute;right:clamp(16px,3vw,28px);bottom:clamp(16px,3vh,26px);
  font:500 12px/1 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;letter-spacing:.04em;color:var(--mu,#8A90A6);
  background:transparent;border:1px solid var(--ln,rgba(255,255,255,.14));border-radius:999px;padding:8px 14px;cursor:pointer;
  opacity:0;animation:c8-in 400ms ease 900ms forwards;transition:color .2s,border-color .2s}
.c8-skipbtn:hover,.c8-skipbtn:focus-visible{color:var(--fg,#EEF1FF);border-color:currentColor;outline:none}
.c8-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;

export default IntroSplash;