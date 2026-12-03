import { TIERS } from '@/config';
import { cn } from '@/lib/utils';

const fills = { accent: 'bg-grad', good: 'bg-good', better: 'bg-better', weak: 'bg-weak', none: 'bg-none' };

/** value 0..1. `mark` draws a threshold line (e.g. 0.7 for track readiness). */
export function ProgressBar({ value, mark, tone = 'accent', size = 'md', label, className }) {
  const h = size === 'sm' ? 'h-[5px]' : size === 'lg' ? 'h-3' : 'h-2';
  return (
    <div
      className={cn('relative overflow-visible rounded-full bg-fill-2', h, className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-label={label}
    >
      <div className={cn('h-full origin-left animate-grow rounded-full', fills[tone] ?? fills.accent)} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
      {mark != null && <span className="absolute -top-[3px] -bottom-[3px] w-0.5 rounded-sm bg-fg/75" style={{ left: `${mark * 100}%` }} title={`Threshold ${Math.round(mark * 100)}%`} />}
    </div>
  );
}

export function LabeledProgress({ label, valueText, ...rest }) {
  return (
    <div className="mb-3">
      <div className="mb-1.5 flex justify-between gap-3 text-[13px] text-muted">
        <span>{label}</span>
        <b className="text-fg">{valueText}</b>
      </div>
      <ProgressBar label={label} {...rest} />
    </div>
  );
}

/** Conic ring, value 0..1 */
export function Ring({ value, size = 88, stroke = 9, children, className }) {
  return (
    <div
      className={cn('grid shrink-0 place-items-center rounded-full font-display text-lg font-bold', className)}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(closest-side, var(--card-solid) calc(100% - ${stroke}px), transparent calc(100% - ${stroke}px + 1px)), conic-gradient(var(--accent) ${value * 100}%, var(--fill-2) 0)`,
      }}
      role="img"
      aria-label={`${Math.round(value * 100)}%`}
    >
      <span className="text-center leading-tight">{children}</span>
    </div>
  );
}

/** Seed → Zenith band with the current tier partly filled. */
export function TierTrack({ current, progress }) {
  const idx = TIERS.findIndex((t) => t.name === current);
  return (
    <div>
      <div className="grid grid-cols-6 gap-1" aria-hidden="true">
        {TIERS.map((t, i) => (
          <span
            key={t.name}
            className={cn('h-2 rounded-full', i < idx ? 'bg-grad' : i > idx && 'bg-fill-2')}
            style={i === idx ? { background: `linear-gradient(90deg, var(--accent) ${progress * 100}%, var(--fill-2) 0)` } : undefined}
          />
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-6 gap-1 text-[11px] text-muted">
        {TIERS.map((t, i) => <span key={t.name} className={cn(i === idx && 'font-bold text-fg')}>{t.name}</span>)}
      </div>
    </div>
  );
}

/** Tier 1/2/3 score ladder (30 / 65 / 100). rungs: [{tier, note, points, reached}] */
export function TierLadder({ rungs }) {
  const share = { 1: 0.3, 2: 0.65, 3: 1 };
  return (
    <div className="grid gap-2.5">
      {rungs.map((r) => (
        <div key={r.tier} className={cn('grid grid-cols-[124px_1fr_56px] items-center gap-3.5 rounded-md border px-3.5 py-3 sm:grid-cols-[132px_1fr_64px]', r.reached ? 'border-success/50 bg-success-bg' : 'border-line bg-card-2 opacity-70')}>
          <span className="text-[13px]"><b>Tier {r.tier}</b>{r.note && <><br /><span className="text-muted">{r.note}</span></>}</span>
          <ProgressBar value={share[r.tier]} label={`Tier ${r.tier}`} />
          <b className="text-right tabular-nums">{r.points}</b>
        </div>
      ))}
    </div>
  );
}
