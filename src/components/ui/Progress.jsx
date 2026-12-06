import { TIER_STEPS, TIERS } from '@/config';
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

/**
 * Seed → Zenith in the landing page's visual language: the seven tier gems on one rail
 * (passed ones lit, the current one ringed), then the current tier's three steps up close.
 * `current` is a rank ("Spark 2"); `progress` is 0..1 through the current tier.
 */
export function TierTrack({ current, progress }) {
  const [name, stepText] = String(current).split(' ');
  const idx = Math.max(0, TIERS.findIndex((t) => t.name === name));
  const step = Number(stepText) || 1;
  const tier = TIERS[idx];
  const gem = `tier-gem-${tier.name.toLowerCase()}`;
  const stepFill = (k) => (k < step - 1 ? 1 : k > step - 1 ? 0 : Math.min(1, Math.max(0.04, progress * TIER_STEPS - (step - 1))));
  const railFill = (idx + progress) / (TIERS.length - 1);
  return (
    <div>
      <ol className="relative m-0 flex list-none items-center justify-between p-0 px-1" aria-label={`Tier ${idx + 1} of ${TIERS.length}`}>
        <span aria-hidden="true" className="absolute inset-x-2 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-fill-2" />
        <span aria-hidden="true" className={cn('absolute left-2 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[image:var(--tier-c)] transition-[width] duration-700', gem)} style={{ width: `calc((100% - 16px) * ${Math.min(1, railFill)})` }} />
        {TIERS.map((t, i) => {
          const on = i === idx;
          return (
            <li key={t.name} className="relative grid size-5 place-items-center" title={`${t.name} · ${t.label}`}>
              <span
                className={cn(
                  `tier-gem-${t.name.toLowerCase()} block rotate-45 rounded-[3px] bg-[image:var(--tier-c)] transition-transform duration-300`,
                  on ? 'size-3.5 ring-2 ring-[var(--card-solid)] ring-offset-0 shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_35%,transparent),0_4px_12px_-2px_rgba(0,0,0,.5)]' : 'size-2.5',
                  i > idx && 'opacity-30 grayscale',
                )}
              />
              <span className="sr-only">{t.name}{on ? ', current' : i < idx ? ', reached' : ''}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-1.5 flex justify-between text-[10.5px] font-medium text-subtle" aria-hidden="true">
        <span>Seed</span>
        <span>Zenith</span>
      </div>

      <div className="mt-4 rounded-[12px] border border-line bg-fill p-3">
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: TIER_STEPS }, (_, k) => {
            const f = stepFill(k);
            const here = k === step - 1;
            return (
              <div key={k} className="min-w-0">
                <span className="block h-1.5 overflow-hidden rounded-full bg-fill-2">
                  <span className={cn('block h-full rounded-full bg-[image:var(--tier-c)] transition-[width] duration-700', gem)} style={{ width: `${f * 100}%` }} />
                </span>
                <span className={cn('mt-1.5 block truncate text-[11.5px]', here ? 'font-bold text-fg' : f === 1 ? 'text-muted' : 'text-subtle')}>
                  {tier.name} {k + 1}
                </span>
              </div>
            );
          })}
        </div>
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
