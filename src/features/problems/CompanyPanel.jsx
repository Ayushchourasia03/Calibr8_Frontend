import { Link } from 'react-router';
import { ArrowRight, Check } from 'lucide-react';
import { useNextAsked } from '@/api/hooks';
import { Button, Skeleton } from '@/components/ui';
import { CompanyTile } from '@/features/tracks';
import { DIFFS, Ring, problemHref } from './parts';

const QUIET = 'inline-flex h-9 cursor-pointer items-center text-muted no-underline hover:text-fg hover:underline';

/** Solved out of all, in total and per difficulty. */
function Progress({ counts }) {
  if (!counts) return <Skeleton className="h-[92px] rounded-lg" />;
  const sum = (k) => DIFFS.reduce((n, [d]) => n + counts[d][k], 0);
  const [total, solved] = [sum('total'), sum('solved')];
  return (
    <section aria-label="Your progress" className="flex items-center gap-5">
      <div className="relative shrink-0">
        <Ring value={total ? solved / total : 0} size={92} stroke={6} />
        <span className="absolute inset-0 grid place-content-center text-center">
          <b className="font-display text-[20px] leading-none tabular-nums">{solved}</b>
          <span className="mt-0.5 text-[11.5px] text-muted">of {total}</span>
        </span>
      </div>
      <dl className="m-0 grid grow gap-1.5 text-[13px]">
        {DIFFS.map(([k, label]) => (
          <div key={k} className="flex items-baseline justify-between gap-3">
            <dt className="font-medium" style={{ color: `var(--${k})` }}>{label}</dt>
            <dd className="m-0 text-muted tabular-nums"><b className="font-semibold text-fg">{counts[k].solved}</b>/{counts[k].total}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Beside one company's questions: which company, where to start, and how far along. */
export function CompanyPanel({ c, counts, onChange }) {
  const next = useNextAsked(c.slug).data;
  const begun = counts && DIFFS.some(([d]) => counts[d].solved > 0);
  return (
    <div className="grid gap-5 rounded-xl border border-line bg-card p-5 shadow-card card-glass sm:max-lg:grid-cols-2 sm:max-lg:items-center">
      <div className="flex items-center gap-4 lg:flex-col lg:items-start">
        {c.logo && <CompanyTile c={{ slug: c.logo }} size={56} />}
        <div className="min-w-0">
          <h1 className="m-0 text-[24px] leading-tight tracking-[-0.03em]">{c.name}</h1>
          <p className="m-0 mt-1 text-[13.5px] leading-snug text-muted">{c.count == null ? 'Questions reported by candidates' : `${c.count} question${c.count === 1 ? '' : 's'} reported by candidates`}</p>
        </div>
      </div>
      <Progress counts={counts} />
      <div className="grid gap-2 sm:max-lg:col-span-full">
        {next && <Button block to={problemHref(next)}>{begun ? 'Continue' : 'Start practising'} <ArrowRight size={16} aria-hidden="true" /></Button>}
        {next === null && c.count > 0 && <p className="m-0 flex items-center justify-center gap-2 py-2 text-[14px] font-semibold text-success"><Check size={16} aria-hidden="true" />All solved</p>}
        <div className="-mb-2 flex flex-wrap justify-center gap-x-5 text-[13.5px] font-medium">
          {c.track && <Link to={`/tracks?company=${c.track}`} className={QUIET}>Hiring rounds</Link>}
          <button type="button" onClick={onChange} className={QUIET}>Change company</button>
        </div>
      </div>
    </div>
  );
}
