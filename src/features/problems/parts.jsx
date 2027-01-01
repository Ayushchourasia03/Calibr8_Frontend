import { Link } from 'react-router';
import { ArrowRight, CalendarCheck, Check, ChevronRight, Flame, RefreshCw } from 'lucide-react';
import { useDaily } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { Verified } from '@/components/ui';

/* Pieces shared by the problem list and the single-topic page. */

const STATUS = {
  solved: ['bg-success-bg text-success', Check, 'Solved'],
  tried: ['bg-warn-bg text-warn', RefreshCw, 'Attempted'],
  todo: ['border border-dashed border-line-strong', null, 'Not solved'],
};
export function StatusIcon({ status }) {
  const [cls, I, label] = STATUS[status] ?? STATUS.todo;
  return <span role="img" aria-label={label} title={label} className={`inline-grid size-[22px] shrink-0 place-items-center rounded-full ${cls}`}>{I && <I size={13} aria-hidden="true" />}</span>;
}
export const problemHref = (p) => (p.kind === 'sql' ? `/sql/${p.id}` : `/problems/${p.id}`);

export const DIFFS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export const DIFF_LABEL = Object.fromEntries(DIFFS);
/** Difficulty as a soft pill in its own colour. */
export function DiffPill({ d, className }) {
  return (
    <span className={cn('inline-flex h-6 items-center rounded-pill px-2.5 text-[12px] font-semibold', className)} style={{ color: `var(--${d})`, background: `color-mix(in srgb, var(--${d}) 14%, transparent)` }}>
      {DIFF_LABEL[d] ?? d}
    </span>
  );
}

export function Ring({ value, size = 56 }) {
  const r = (size - 8) / 2;
  const len = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--fill-2)" strokeWidth="6" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap={value > 0 ? 'round' : 'butt'} strokeDasharray={`${value * len} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

/** Column template for the problem table: status, title, topic, acceptance, difficulty, points. */
export const COLS = 'grid-cols-[22px_minmax(0,1fr)_auto] sm:grid-cols-[22px_minmax(0,1fr)_150px_120px_84px_56px]';
/** Same table without the topic column, for pages that are already about one topic. */
export const COLS_NO_TOPIC = 'grid-cols-[22px_minmax(0,1fr)_auto] sm:grid-cols-[22px_minmax(0,1fr)_140px_84px_56px]';
/** Used until at least one problem has submissions, so there is no column of dashes. */
const COLS_NO_ACC = 'grid-cols-[22px_minmax(0,1fr)_auto] sm:grid-cols-[22px_minmax(0,1fr)_150px_84px_56px]';
const COLS_BARE = 'grid-cols-[22px_minmax(0,1fr)_auto] sm:grid-cols-[22px_minmax(0,1fr)_84px_56px]';
const columns = (hideTopic, hideAcc) => (hideAcc ? (hideTopic ? COLS_BARE : COLS_NO_ACC) : hideTopic ? COLS_NO_TOPIC : COLS);
export const hasAcceptance = (rows) => rows.some((p) => p.acceptance != null);

export function ProblemRow({ p, i, hideTopic, hideAcc }) {
  const acc = p.acceptance == null ? null : Math.round(p.acceptance * 100);
  return (
    <li className="[contain-intrinsic-size:auto_50px] [content-visibility:auto]">
      <Link to={problemHref(p)} className={cn('group grid items-center gap-x-4 px-4 py-3 text-fg no-underline transition-colors hover:bg-fill sm:px-5', columns(hideTopic, hideAcc))}>
        <StatusIcon status={p.status} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="shrink-0 text-[13px] text-subtle tabular-nums">{p.number ?? i + 1}.</span>
            <span className="truncate text-[14.5px] font-semibold group-hover:underline">{p.title}</span>
            {p.verified && <Verified />}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-[12px] text-muted sm:hidden">{p.topic}<span aria-hidden="true">·</span><span style={{ color: `var(--${p.difficulty})` }}>{DIFF_LABEL[p.difficulty]}</span></span>
        </span>
        {!hideTopic && <span className="hidden truncate text-[13px] text-muted sm:block">{p.topic}</span>}
        {!hideAcc && (
          <span className="hidden items-center gap-2 sm:flex" title={acc == null ? 'No submissions yet' : `${acc}% of submissions accepted`}>
            <span className="h-1.5 grow overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill bg-fg/50" style={{ width: `${acc ?? 0}%` }} /></span>
            <span className="w-9 text-right text-[12.5px] text-muted tabular-nums">{acc == null ? '—' : `${acc}%`}</span>
          </span>
        )}
        <span className="hidden sm:block"><DiffPill d={p.difficulty} /></span>
        <span className="text-right text-[13px] font-semibold tabular-nums">
          <span className="text-muted">+{p.points}</span>
          <ChevronRight size={15} aria-hidden="true" className="ml-1 hidden align-[-3px] text-subtle sm:inline" />
        </span>
      </Link>
    </li>
  );
}

/** Column labels for the problem table. */
export function TableHead({ hideTopic, hideAcc }) {
  return (
    <div className={cn('hidden items-center gap-x-4 border-b border-line bg-fill px-5 py-2 text-[11px] font-bold tracking-[0.08em] text-subtle uppercase sm:grid', columns(hideTopic, hideAcc))} aria-hidden="true">
      <span /><span>Title</span>{!hideTopic && <span>Topic</span>}{!hideAcc && <span>Acceptance</span>}<span>Difficulty</span><span className="text-right">Points</span>
    </div>
  );
}

/** Today's daily problem: the page's main action, with the week so far. */
export function DailyCard({ all, className }) {
  const { data: d } = useDaily();
  if (!d) return null;
  const row = all.find((p) => p.id === d.problemId);
  return (
    <section aria-labelledby="dq-t" className={cn('relative flex flex-wrap items-center gap-x-8 gap-y-4 overflow-hidden rounded-xl border border-line-strong bg-card p-5 shadow-glow glass', className)}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grad-soft" />
      <div className="relative min-w-[220px] grow">
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold tracking-[0.09em] text-accent-text uppercase"><CalendarCheck size={14} aria-hidden="true" />Today's problem</span>
          {d.streak > 0 && <span className="inline-flex items-center gap-1 text-[12px] font-semibold"><Flame size={13} className="text-[#ff8a3d]" aria-hidden="true" />{d.streak} day{d.streak === 1 ? '' : 's'}</span>}
        </p>
        <h2 id="dq-t" className="mt-2 mb-2 text-[clamp(20px,2.2vw,26px)] leading-tight tracking-[-0.02em]">{d.title}</h2>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <DiffPill d={d.difficulty} />
          <span>{row?.topic ?? d.topic}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">+{row?.points ?? d.points} pts</span>
        </div>
      </div>
      {d.week?.length > 0 && (
        <ol className="relative m-0 flex list-none gap-2 p-0 max-sm:hidden" aria-label="This week">
          {d.week.map((w) => (
            <li key={w.date ?? w.day} className="flex flex-col items-center gap-1 text-[10.5px] text-subtle">
              <span className={cn('grid size-7 place-items-center rounded-full border', w.state === 'done' ? 'border-transparent bg-success text-[var(--on-accent)]' : w.today ? 'border-2 border-accent' : 'border-line-strong')} aria-label={`${w.day}: ${w.state === 'done' ? 'solved' : 'not solved'}`}>
                {w.state === 'done' && <Check size={13} strokeWidth={3} aria-hidden="true" />}
              </span>
              {w.day.slice(0, 2)}
            </li>
          ))}
        </ol>
      )}
      <Link to={`/problems/${d.problemId}`} className="relative flex h-11 items-center justify-center gap-2 rounded-pill bg-grad px-6 text-[14px] font-semibold text-on-accent no-underline shadow-btn transition hover:-translate-y-px max-sm:w-full">
        {d.done ? 'Solved · open again' : 'Solve now'} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}
