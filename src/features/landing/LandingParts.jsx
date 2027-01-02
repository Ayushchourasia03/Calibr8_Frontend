import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Check, X } from 'lucide-react';
import { TIERS } from '@/config';
import { rankFor } from '@/lib/scoring';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Scroll reveal                                                       */
/* ------------------------------------------------------------------ */

/** True once the element has scrolled into view (never goes back to false). */
export function useInViewOnce(ref, rootMargin = '0px 0px -8% 0px') {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return shown;
}

/** Fades/rises its children in the first time they scroll into view. `delay` staggers siblings (ms). */
export function Reveal({ as: As = 'div', delay = 0, className, style, children, ...rest }) {
  const ref = useRef(null);
  const shown = useInViewOnce(ref);
  return (
    <As ref={ref} className={cn('reveal', shown && 'is-in', className)} style={{ ...style, '--d': `${delay}ms` }} {...rest}>
      {children}
    </As>
  );
}

/** Thin gradient bar at the very top showing how far down the page you are. */
export function ScrollProgress() {
  const ref = useRef(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left scale-x-0 bg-grad" />;
}

/* ------------------------------------------------------------------ */
/* Marquee: what goes wrong elsewhere, and what Calibr8 does instead   */
/* ------------------------------------------------------------------ */

const PAINS = [
  ['I have solved 400 problems and still cannot tell if I am getting better.', 'Your level is measured per topic, and your tier shows exactly where you stand.'],
  ['Any brute force passes, so I never learn the optimal approach.', 'Tiered tests reward the better idea, so there is always a reason to go one step further.'],
  ['Leaderboards are full of copy-pasted solutions.', 'Strict mode blocks outside paste and verifies clean solves. Money never buys rank.'],
  ['Coding on one site, SQL on another, aptitude on a third.', 'Coding, SQL, aptitude, CS fundamentals and verbal, all in one place.'],
  ['Editorials show the answer but skip how to think of it.', 'Concept videos teach the thought process, so unseen problems feel familiar.'],
  ['Streak pressure burns me out after two weeks.', 'One question a day is enough, and streak freezes cover the busy days.'],
  ['Random problems are either far too easy or far too hard.', 'Each daily question is picked for about a 70% chance of success, at your level.'],
  ['I never know what to practise next.', 'Calibr8 picks the next concept for you and opens harder ones as you grow.'],
];

/** Full-width strip of problem → solution cards that scrolls right to left on its own. */
export function PainMarquee() {
  const card = ([pain, fix], k, hidden) => (
    <li key={k} aria-hidden={hidden || undefined} className="w-[340px] shrink-0 overflow-hidden rounded-lg border border-line-strong bg-card shadow-card glass max-sm:w-[280px]">
      <div className="border-b border-line bg-danger-bg/70 px-5 py-4">
        <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] text-danger uppercase"><X size={13} aria-hidden="true" />Elsewhere</span>
        <p className="m-0 text-[15px] leading-snug">{pain}</p>
      </div>
      <div className="relative px-5 py-4">
        <span aria-hidden="true" className="absolute -top-3 left-5 grid size-6 place-items-center rounded-full bg-grad text-on-accent shadow-btn"><ArrowDown size={13} strokeWidth={2.5} /></span>
        <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] text-success uppercase"><Check size={13} aria-hidden="true" />On Calibr8</span>
        <p className="m-0 text-[14px] leading-relaxed text-muted">{fix}</p>
      </div>
    </li>
  );
  return (
    <div className="marquee relative w-full overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
      <ul className="marquee__track m-0 flex w-max list-none gap-5 p-0">
        {PAINS.map((x, k) => card(x, k, false))}
        {PAINS.map((x, k) => card(x, `d${k}`, true))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rank climb: a rating line that climbs through the seven tiers       */
/* ------------------------------------------------------------------ */

const R_MIN = 760;
const R_MAX = 2040;
const W = 960;
const H = 300;
const PAD_L = 92;
const PAD_R = 28;
const PAD_T = 20;
const PAD_B = 34;
const xOf = (i, n) => PAD_L + (i / (n - 1)) * (W - PAD_L - PAD_R);
const yOf = (r) => PAD_T + (1 - (r - R_MIN) / (R_MAX - R_MIN)) * (H - PAD_T - PAD_B);

// A believable climb: steady progress with small dips, ending in Zenith. Deterministic (no Math.random).
const CLIMB = (() => {
  const n = 64;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const trend = 820 + 1150 * (1 - Math.pow(1 - t, 1.6));
    const wobble = Math.sin(i * 1.7) * 26 + Math.sin(i * 0.53) * 34 * (1 - t * 0.5);
    pts.push(Math.round(trend + wobble));
  }
  pts[n - 1] = 1962;
  return pts;
})();
const LINE = CLIMB.map((r, i) => `${i ? 'L' : 'M'}${xOf(i, CLIMB.length).toFixed(1)},${yOf(r).toFixed(1)}`).join(' ');
const AREA = `${LINE} L${xOf(CLIMB.length - 1, CLIMB.length)},${H - PAD_B} L${PAD_L},${H - PAD_B} Z`;
// First point at which the climb enters each tier, for the "tier up" markers.
const CROSSINGS = TIERS.slice(1).map((t) => {
  const i = CLIMB.findIndex((r) => r >= t.min);
  return { name: t.name, i, x: xOf(i, CLIMB.length), y: yOf(CLIMB[i]) };
});

function useCountUp(target, run, ms = 2600) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setV(target);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}

export function RankClimb() {
  const ref = useRef(null);
  const on = useInViewOnce(ref, '0px 0px -15% 0px');
  const rating = useCountUp(CLIMB[CLIMB.length - 1], on);
  const end = { x: xOf(CLIMB.length - 1, CLIMB.length), y: yOf(CLIMB[CLIMB.length - 1]) };
  return (
    <div ref={ref} className={cn('rank-climb relative mx-auto mt-10 w-full max-w-[980px] overflow-hidden rounded-t-lg border border-b-0 border-line-strong bg-[#050914]/80 text-left', on && 'is-on')}>
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 font-mono text-[11.5px] text-white/60">
        <span className="inline-flex items-center gap-2"><span className="size-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />live · rating.trace</span>
        <span className="flex gap-4">
          <span>rating <b className="text-white tabular-nums">{rating.toLocaleString('en-IN')}</b></span>
          <span className="max-sm:hidden">tier <b className="text-amber-300">{rankFor(on ? rating : CLIMB[0]).name}</b></span>
          <span className="max-sm:hidden">Δ120d <b className="text-emerald-300">+{Math.max(0, rating - CLIMB[0]).toLocaleString('en-IN')}</b></span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="A rating line climbing from Seed to Zenith over 120 days">
        <defs>
          <linearGradient id="rc-line" x1="0" x2="1">
            <stop offset="0" stopColor="#7c8aa5" />
            <stop offset=".35" stopColor="#3b82f6" />
            <stop offset=".7" stopColor="#a855f7" />
            <stop offset="1" stopColor="#fbbf24" />
          </linearGradient>
          <linearGradient id="rc-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#6366f1" stopOpacity=".35" />
            <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
          <pattern id="rc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,.05)" />
          </pattern>
          <filter id="rc-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <rect x={PAD_L} y={PAD_T} width={W - PAD_L - PAD_R} height={H - PAD_T - PAD_B} fill="url(#rc-grid)" />

        {/* tier bands */}
        {TIERS.map((t, k) => {
          const lo = Math.max(R_MIN, t.min === -Infinity ? R_MIN : t.min);
          const hi = TIERS[k + 1]?.min ?? R_MAX;
          return (
            <g key={t.name}>
              <line x1={PAD_L} x2={W - PAD_R} y1={yOf(lo)} y2={yOf(lo)} stroke="rgba(255,255,255,.12)" strokeDasharray="3 5" />
              <text x={PAD_L - 14} y={(yOf(lo) + yOf(hi)) / 2 + 4} textAnchor="end" className="fill-white/70 font-mono text-[11px]">{t.name}</text>
              <rect x={PAD_L - 9} y={(yOf(lo) + yOf(hi)) / 2 - 3} width="6" height="6" transform={`rotate(45 ${PAD_L - 6} ${(yOf(lo) + yOf(hi)) / 2})`} className={`tier-gem-${t.name.toLowerCase()}`} fill={['#a3b1c6', '#4ade80', '#7cc0ff', '#fbbf24', '#ec4899', '#5eead4', '#fde68a'][k]} />
            </g>
          );
        })}

        {/* x axis */}
        {[0, 30, 60, 90, 120].map((d) => {
          const x = PAD_L + (d / 120) * (W - PAD_L - PAD_R);
          return <text key={d} x={x} y={H - 12} textAnchor="middle" className="fill-white/40 font-mono text-[10.5px]">day {d}</text>;
        })}

        <path d={AREA} fill="url(#rc-area)" className="rc-area" />
        <path d={LINE} fill="none" stroke="url(#rc-line)" strokeWidth="2.5" strokeLinejoin="round" filter="url(#rc-glow)" pathLength="1" className="rc-line" />

        {CROSSINGS.map((c, k) => (
          <g key={c.name} className="rc-mark" style={{ animationDelay: `${0.4 + (c.i / CLIMB.length) * 2.4}s` }}>
            <circle cx={c.x} cy={c.y} r="4" fill="#0b1020" stroke="#fff" strokeWidth="1.5" />
            <text x={c.x} y={c.y - 12} textAnchor="middle" className="fill-white font-mono text-[10px] font-semibold">▲ {c.name}</text>
            {k === CROSSINGS.length - 1 && <circle cx={c.x} cy={c.y} r="10" fill="none" stroke="#fbbf24" className="rc-ping" />}
          </g>
        ))}
        <g className="rc-head">
          <circle cx={end.x} cy={end.y} r="14" fill="#fbbf24" opacity=".18" className="rc-ping" />
          <circle cx={end.x} cy={end.y} r="5.5" fill="#fde68a" filter="url(#rc-glow)" />
        </g>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rank stairs: Beginner, then seven ranks rising like steps           */
/* ------------------------------------------------------------------ */

/** Landing-page ranks. Typical times assume steady daily practice. */
export const RANKS = [
  { name: 'Seed', time: '~2 weeks', can: 'Loops and arrays stop being scary.' },
  { name: 'Sprout', time: '~1 month', can: 'A hash map is your first instinct.' },
  { name: 'Spark', time: '~3 months', can: 'You spot two pointers before brute force.' },
  { name: 'Flame', time: '~6 months', can: 'Trees and graphs feel routine.' },
  { name: 'Nova', time: '~9 months', can: 'DP states come to you, in strict mode.' },
  { name: 'Pulsar', time: '~1 year', can: 'Interview-ready on any topic, any day.' },
  { name: 'Zenith', time: '1–2 years', can: 'Optimal, verified, consistent. The few.' },
];

function Gem({ name, className }) {
  return <span aria-hidden="true" className={cn(`tier-gem-${name.toLowerCase()} block rotate-45 rounded-[9px] bg-[image:var(--tier-c)] shadow-[0_6px_18px_-4px_rgba(0,0,0,.45)]`, className)} />;
}

export function RankStairs() {
  const ref = useRef(null);
  const on = useInViewOnce(ref, '0px 0px -12% 0px');
  return (
    <div ref={ref} className={cn('rank-stairs mt-14', on && 'is-on')}>
      <ol className="m-0 grid list-none items-end gap-2.5 p-0 lg:grid-cols-[0.8fr_repeat(7,1fr)]" aria-label="Ranks from Beginner to Zenith">
        <li className="rs-step flex flex-col items-center justify-end text-center max-lg:flex-row max-lg:justify-start max-lg:gap-4 max-lg:text-left" style={{ '--i': 0 }}>
          <span className="mb-3 grid size-11 place-items-center rounded-full border border-dashed border-line-strong text-[11px] font-bold text-muted max-lg:mb-0">you</span>
          <span>
            <b className="block text-[15px]">Beginner</b>
            <span className="block text-[12.5px] text-muted">Day 1 · unranked while we learn your level</span>
          </span>
        </li>
        {RANKS.map((r, i) => {
          const top = i === RANKS.length - 1;
          return (
            <li key={r.name} className="rs-step group flex flex-col justify-end" style={{ '--i': i + 1 }}>
              <div className="mb-3 flex flex-col items-center text-center max-lg:hidden">
                <Gem name={r.name} className={cn('mb-3 transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[60deg]', top ? 'size-9' : 'size-7')} />
                <b className={cn('text-[15px]', top && 'text-grad-flow text-[17px]')}>{r.name}</b>
                <span className="text-[12.5px] text-muted">{r.time}</span>
              </div>
              <div
                className={cn(
                  'rs-bar relative flex flex-col justify-end overflow-hidden rounded-t-[14px] border border-b-0 border-line-strong bg-topbar p-3.5 glass max-lg:rounded-lg max-lg:border-b',
                  top && 'border-accent/60 shadow-glow',
                )}
                style={{ '--h': `${96 + i * 34}px` }}
              >
                <span aria-hidden="true" className={`tier-gem-${r.name.toLowerCase()} absolute inset-x-0 top-0 h-1 bg-[image:var(--tier-c)]`} />
                <span aria-hidden="true" className={`tier-gem-${r.name.toLowerCase()} absolute inset-0 bg-[image:var(--tier-c)] opacity-20 [mask-image:linear-gradient(#000,transparent_85%)]`} />
                <div className="flex items-center gap-3 lg:hidden">
                  <Gem name={r.name} className="size-6 shrink-0" />
                  <b className="text-[15px]">{r.name}</b>
                  <span className="ml-auto text-[12.5px] text-muted">{r.time}</span>
                </div>
                <p className="m-0 mt-1 text-[13px] leading-snug text-muted max-lg:mt-2">{r.can}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-center text-[13.5px] text-muted">Each rank has three steps, from Seed 1 to Zenith 3. Rank comes only from solving. Coins, themes and money never move it.</p>
    </div>
  );
}
