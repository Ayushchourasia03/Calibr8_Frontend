import { Link } from 'react-router';
import { Check, Flame, RefreshCw } from 'lucide-react';
import { useDaily } from '@/api/hooks';
import { preloadEditor } from '@/lib/preloadEditor';
import { cn } from '@/lib/utils';
import { Button, Verified } from '@/components/ui';
import { CompanyMarks, HowOften } from './CompanyMarks';

/* Pieces shared by the problem list and the single-topic page. */

const STATUS = {
  solved: ['text-success', Check, 'Solved'],
  tried: ['text-warn', RefreshCw, 'Attempted'],
};
/** A tick for a solved problem, an arrow for one in progress, and an empty place for the rest. */
function StatusMark({ status }) {
  const [cls, I, label] = STATUS[status] ?? [];
  return <span className={cn('grid w-4 shrink-0 place-items-center', cls)} title={label}>{I ? <I size={16} strokeWidth={2.6} role="img" aria-label={label} /> : <span className="sr-only">Not solved</span>}</span>;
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

export function Ring({ value, size = 56, stroke = 6 }) {
  const r = (size - stroke - 2) / 2;
  const len = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--fill-2)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap={value > 0 ? 'round' : 'butt'} strokeDasharray={`${value * len} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

/** Worth a column only once most of these problems have been tried; until then it would be a column of dashes. */
export const hasAcceptance = (rows) => rows.filter((p) => p.acceptance != null).length * 2 >= Math.max(1, rows.length);

/**
 * One line of a problem list: done or not, title, who asks it (or how often `company` does), acceptance, difficulty.
 * It follows the width of the list itself, which has to sit in an @container.
 */
export function ProblemRow({ p, i, acceptance, company }) {
  return (
    <li onPointerEnter={preloadEditor} onFocus={preloadEditor} className="group relative flex min-h-12 items-center gap-3 rounded-lg px-3 py-1.5 text-fg transition-colors even:bg-fill hover:bg-fill-2 @min-[640px]:gap-4 @min-[640px]:px-4">
      <StatusMark status={p.status} />
      <span className="flex min-w-0 grow items-baseline gap-1.5 text-[14.5px]">
        <span className="shrink-0 text-muted tabular-nums">{p.number ?? i + 1}.</span>
        {/* this link covers the whole row */}
        <Link to={problemHref(p)} className="line-clamp-2 font-medium text-fg no-underline after:absolute after:inset-0 @min-[640px]:line-clamp-1">{p.title}</Link>
        {p.verified && <Verified />}
        {company && p.companyMatch === 'variant' && <span className="shrink-0 text-[12.5px] text-subtle @max-[639px]:hidden">Similar question</span>}
      </span>
      {!company && <CompanyMarks p={p} size={22} className="@min-[640px]:w-[78px]" />}
      {acceptance && <span className="w-12 shrink-0 text-right text-[13.5px] text-muted tabular-nums @max-[639px]:hidden" title="Accepted submissions">{p.acceptance == null ? '' : `${Math.round(p.acceptance * 100)}%`}</span>}
      <span className="w-[54px] shrink-0 text-[13.5px] font-medium" style={{ color: `var(--${p.difficulty})` }}>{DIFF_LABEL[p.difficulty] ?? p.difficulty}</span>
      {company && <HowOften value={p.askedOften} />}
    </li>
  );
}

/** Today's daily problem, with the week so far. */
export function DailyCard() {
  const { data: d } = useDaily();
  if (!d) return null;
  return (
    <section aria-labelledby="dq-t" className="rounded-xl border border-line bg-card p-4 shadow-card card-glass">
      <div className="flex items-center justify-between gap-2 text-[13px] text-muted">
        <span>Today's problem</span>
        {d.streak > 0 && <span className="inline-flex items-center gap-1 font-semibold text-fg"><Flame size={14} className="text-streak" aria-hidden="true" />{d.streak} day{d.streak === 1 ? '' : 's'}</span>}
      </div>
      <h2 id="dq-t" className="mt-1.5 mb-0.5 text-[17px] leading-snug">{d.title}</h2>
      <p className="m-0 mb-3.5 text-[13px] text-muted"><span className="font-medium" style={{ color: `var(--${d.difficulty})` }}>{DIFF_LABEL[d.difficulty] ?? d.difficulty}</span><span className="mx-1.5" aria-hidden="true">·</span>{d.topic}</p>
      {d.week?.length > 0 && (
        <ol className="m-0 mb-3.5 grid list-none grid-cols-7 gap-1 p-0" aria-label="This week">
          {d.week.map((w, i) => (
            <li key={w.date ?? i} className="flex flex-col items-center gap-1 text-[10.5px] text-subtle">
              <span className={cn('grid size-6 place-items-center rounded-full border', w.state === 'done' ? 'border-transparent bg-success text-on-success' : w.today ? 'border-accent' : 'border-line')} aria-label={`${w.day}: ${w.state === 'done' ? 'solved' : 'not solved'}`}>
                {w.state === 'done' && <Check size={12} strokeWidth={3} aria-hidden="true" />}
              </span>
              {w.day.slice(0, 2)}
            </li>
          ))}
        </ol>
      )}
      <Button block size="sm" variant={d.done ? 'soft' : undefined} to={`/problems/${d.problemId}`}>{d.done ? 'Solved. Open it again' : 'Solve now'}</Button>
    </section>
  );
}
