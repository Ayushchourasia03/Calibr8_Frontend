import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

/* Chart geometry: runtime (y) against input size (x), with the time limit as a ceiling. */
const W = 520;
const H = 270;
const X0 = 44;
const X1 = 500;
const GROUND = 226;
const LIMIT = 58;
const SPAN = GROUND - LIMIT; // runtime height that exactly hits the limit
// Tier test sizes, as fractions of the x axis
const BANDS = [
  { tier: 1, from: 0, to: 0.27, label: 'Tier 1 · small' },
  { tier: 2, from: 0.27, to: 0.62, label: 'Tier 2 · large' },
  { tier: 3, from: 0.62, to: 1, label: 'Tier 3 · huge' },
];
const xAt = (t) => X0 + t * (X1 - X0);

/** Sample a runtime curve until it leaves the chart; returns path + where it crosses the limit. */
function curve(fn) {
  const pts = [];
  let cross = null;
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const h = fn(t);
    const y = GROUND - h;
    if (cross == null && h >= SPAN) cross = { x: xAt(t), y: LIMIT };
    pts.push(`${i ? 'L' : 'M'}${xAt(t).toFixed(1)},${Math.max(y, 14).toFixed(1)}`);
    if (y < 14) break;
  }
  return { d: pts.join(' '), cross };
}

const CURVES = {
  brute: { ...curve((t) => SPAN * (t / 0.27) ** 2), name: 'Brute force', big: 'O(n²)', color: '#f59e0b' },
  better: { ...curve((t) => SPAN * (t / 0.62) ** 1.35), name: 'Better', big: 'O(n log n)', color: '#a78bfa' },
  optimal: { ...curve((t) => SPAN * 0.8 * t), name: 'Optimal', big: 'O(n)', color: '#34d399' },
};

const MODES = {
  ladder: {
    tab: 'Three-tier problem',
    example: 'Longest Calm Window',
    curves: ['brute', 'better', 'optimal'],
    results: [
      { name: 'Brute force', reach: 'Clears Tier 1', pips: 1, state: 'ok' },
      { name: 'Better', reach: 'Clears Tiers 1–2', pips: 2, state: 'ok' },
      { name: 'Optimal', reach: 'Clears every tier', pips: 3, state: 'ok' },
    ],
    note: 'Solved it with brute force first? Come back with a better idea later. Only the difference is added.',
  },
  optimal: {
    tab: 'Optimal-only problem',
    example: 'Reverse a Linked List',
    curves: ['optimal'],
    results: [
      { name: 'Brute force', reach: 'Does not exist here', pips: 0, state: 'none' },
      { name: 'Better', reach: 'Nothing in between', pips: 0, state: 'none' },
      { name: 'Optimal', reach: 'Any correct solution', pips: 3, state: 'ok' },
    ],
    note: 'Some problems have only one sensible approach. There is nothing to climb, so a correct solution earns the full reward straight away.',
  },
};

/** Reward shown as lit segments instead of numbers. */
export function RewardPips({ n, className }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={n ? `${['', 'Base', 'Bigger', 'Full'][n]} reward` : 'No reward tier'}>
      {[1, 2, 3].map((k) => (
        <span key={k} className={cn('h-2 w-5 rounded-[3px] transition-all duration-500', k <= n ? 'bg-accent shadow-[0_0_10px_color-mix(in_srgb,var(--accent-2)_70%,transparent)]' : 'bg-fill-2')} style={{ transitionDelay: `${k * 90}ms` }} />
      ))}
    </span>
  );
}

export function ScoringExplorer() {
  const [mode, setMode] = useState('ladder');
  const m = MODES[mode];
  const single = mode === 'optimal';
  return (
    <div className="relative overflow-hidden rounded-xl border border-line-strong bg-[#0b0b0d] p-5 [--accent:#fafafa] [--accent-2:#a3a3a3] text-white shadow-glow sm:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_40%,transparent),transparent_70%)]" />
      <div className="relative mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Scoring example" className="relative inline-grid grid-cols-2 rounded-pill border border-white/12 bg-white/5 p-1">
          <span aria-hidden="true" className={cn('absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-pill bg-white shadow-btn transition-transform duration-300', single && 'translate-x-full')} />
          {Object.entries(MODES).map(([k, v]) => (
            <button key={k} role="tab" type="button" aria-selected={mode === k} onClick={() => setMode(k)} className={cn('relative z-1 rounded-pill px-3.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors', mode === k ? 'text-black' : 'text-white/60 hover:text-white')}>
              {v.tab}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11.5px] text-white/50">e.g. {m.example}</span>
      </div>

      {/* Runtime chart */}
      <div role="tabpanel" className="relative">
        <div key={`l-${mode}`} className="mb-1 flex flex-wrap gap-2 pl-10">
          {m.curves.map((k, i) => (
            <span key={k} className="se-rise inline-flex items-center gap-1.5 rounded-pill border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-white/85" style={{ animationDelay: `${0.2 + i * 0.3}s` }}>
              <span className="size-2 rounded-full" style={{ background: CURVES[k].color, boxShadow: `0 0 8px ${CURVES[k].color}` }} />
              {CURVES[k].name} · {CURVES[k].big}
            </span>
          ))}
        </div>
        <svg key={mode} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={single ? 'Only the optimal approach exists, and it passes every tier' : 'Brute force times out after Tier 1, the better approach after Tier 2, the optimal approach passes all tiers'}>
          <defs>
            <pattern id="se-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,.045)" /></pattern>
            <linearGradient id="se-limit" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff4d6d" stopOpacity=".22" /><stop offset="1" stopColor="#ff4d6d" stopOpacity="0" /></linearGradient>
          </defs>
          <rect x={X0} y="10" width={X1 - X0} height={GROUND - 10} fill="url(#se-grid)" />
          {/* over the limit */}
          <rect x={X0} y="10" width={X1 - X0} height={LIMIT - 10} fill="url(#se-limit)" />

          {/* tier bands */}
          {(single ? [{ tier: 0, from: 0, to: 1, label: 'Every test, small to huge' }] : BANDS).map((b, i) => (
            <g key={b.label} className="se-band" style={{ animationDelay: `${i * 0.12}s` }}>
              <rect x={xAt(b.from) + 1} y={GROUND + 6} width={xAt(b.to) - xAt(b.from) - 2} height="22" rx="6" fill={['rgba(255,255,255,.07)', 'rgba(245,158,11,.12)', 'rgba(167,139,250,.14)', 'rgba(52,211,153,.14)'][b.tier]} />
              <text x={(xAt(b.from) + xAt(b.to)) / 2} y={GROUND + 21} textAnchor="middle" className="fill-white/75 font-mono text-[10.5px]">{b.label}</text>
              {!single && i > 0 && <line x1={xAt(b.from)} x2={xAt(b.from)} y1="14" y2={GROUND} stroke="rgba(255,255,255,.08)" />}
            </g>
          ))}

          {/* axes + limit */}
          <line x1={X0} x2={X1} y1={GROUND} y2={GROUND} stroke="rgba(255,255,255,.25)" />
          <line x1={X0} x2={X0} y1="10" y2={GROUND} stroke="rgba(255,255,255,.25)" />
          <line x1={X0} x2={X1} y1={LIMIT} y2={LIMIT} stroke="#ff4d6d" strokeDasharray="5 5" strokeWidth="1.5" />
          <text x={X1} y={LIMIT - 7} textAnchor="end" className="fill-[#ff8fa3] font-mono text-[10.5px] font-semibold">TIME LIMIT</text>
          <text x={X0 - 10} y={GROUND / 2 + 20} transform={`rotate(-90 ${X0 - 10} ${GROUND / 2 + 20})`} textAnchor="middle" className="fill-white/45 font-mono text-[10px]">runtime</text>
          <text x={X1} y={GROUND - 8} textAnchor="end" className="fill-white/45 font-mono text-[10px]">input size →</text>

          {/* curves */}
          {m.curves.map((k, i) => {
            const c = CURVES[k];
            return (
              <g key={k}>
                <path d={c.d} fill="none" stroke={c.color} strokeWidth="2.6" strokeLinecap="round" pathLength="1" className="se-draw" style={{ animationDelay: `${0.15 + i * 0.35}s`, filter: `drop-shadow(0 0 6px ${c.color}88)` }} />
                {c.cross && (
                  <g className="se-pop" style={{ animationDelay: `${0.9 + i * 0.35}s` }}>
                    <circle cx={c.cross.x} cy={c.cross.y} r="9" fill="#1a0b12" stroke="#ff4d6d" strokeWidth="1.5" />
                    <path d={`M${c.cross.x - 3.5},${c.cross.y - 3.5} l7,7 m0,-7 l-7,7`} stroke="#ff8fa3" strokeWidth="1.8" strokeLinecap="round" />
                    <text x={c.cross.x + 13} y={c.cross.y + 18} className="fill-[#ff8fa3] font-mono text-[10px]">times out</text>
                  </g>
                )}
              </g>
            );
          })}

        </svg>
      </div>

      {/* Outcome per approach */}
      <ul key={`r-${mode}`} className="relative m-0 mt-2 grid list-none gap-2 p-0 sm:grid-cols-3">
        {m.results.map((r, i) => (
          <li
            key={r.name}
            className={cn('se-rise rounded-lg border px-3.5 py-3', r.state === 'none' ? 'border-dashed border-white/12 bg-transparent text-white/45' : 'border-white/12 bg-white/[.04]')}
            style={{ animationDelay: `${0.2 + i * 0.1}s` }}
          >
            <div className="flex items-center justify-between gap-2">
              <b className="text-[13.5px]">{r.name}</b>
              {r.state === 'none' ? <Minus size={15} aria-hidden="true" /> : r.pips === 3 && <Check size={15} className="text-emerald-300" aria-hidden="true" />}
            </div>
            <span className="mt-0.5 block text-[12px] text-white/60">{r.reach}</span>
            <RewardPips n={r.pips} className="mt-2.5" />
          </li>
        ))}
      </ul>
      <p className="relative mt-4 mb-0 text-[13px] text-white/60">{m.note}</p>
    </div>
  );
}
