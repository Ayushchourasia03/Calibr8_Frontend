import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, CalendarCheck, Check, ChevronDown, RefreshCw, Search, Shuffle, X } from 'lucide-react';
import { useCategories, useDaily, useProblems } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { ErrorState, Skeleton, Verified } from '@/components/ui';
import { COMPANIES, CompanyTile } from '@/features/tracks';

const STATUS = {
  solved: ['bg-success-bg text-success', Check, 'Solved'],
  tried: ['bg-warn-bg text-warn', RefreshCw, 'Attempted'],
  todo: ['border border-dashed border-line-strong', null, 'Not solved'],
};
export function StatusIcon({ status }) {
  const [cls, I, label] = STATUS[status] ?? STATUS.todo;
  return <span role="img" aria-label={label} title={label} className={`inline-grid size-[22px] place-items-center rounded-full ${cls}`}>{I && <I size={13} aria-hidden="true" />}</span>;
}
export const problemHref = (p) => (p.kind === 'sql' ? `/sql/${p.id}` : `/problems/${p.id}`);

const DIFF = {
  easy: ['Easy', 'text-success'],
  medium: ['Medium', 'text-warn'],
  hard: ['Hard', 'text-danger'],
};
const DIFF_OPTIONS = [['', 'Difficulty'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
const STATUS_OPTIONS = [['', 'Status'], ['solved', 'Solved'], ['todo', 'Not solved']];
const SORT_OPTIONS = [['', 'Default order'], ['acceptance', 'Acceptance'], ['points', 'Points']];

/** Rows are rendered in batches as you scroll, so a long catalogue stays fast without pages. */
const BATCH = 60;

export function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [text, setText] = useState(params.get('q') ?? '');
  const set = (k, v) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v); else n.delete(k);
    setParams(n, { replace: true });
  };
  // debounce the search box into the URL
  useEffect(() => {
    const id = setTimeout(() => { if ((params.get('q') ?? '') !== text) set('q', text); }, 300);
    return () => clearTimeout(id);
  });

  const query = Object.fromEntries(params);
  const q = useProblems(query);
  const categories = useCategories();
  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const topics = (categories.data ?? []).filter((c) => c.totalProblems > 0);
  const solved = items.filter((p) => p.status === 'solved').length;

  const [shown, setShown] = useState(BATCH);
  useEffect(() => setShown(BATCH), [params]);
  const sentinel = useRef(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + BATCH), { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [items.length, shown]);

  const random = () => {
    const pool = items.filter((p) => p.status !== 'solved');
    const from = pool.length ? pool : items;
    if (from.length) navigate(problemHref(from[Math.floor(Math.random() * from.length)]));
  };

  const active = [
    ['difficulty', DIFF_OPTIONS.find(([v]) => v === params.get('difficulty'))?.[1]],
    ['status', STATUS_OPTIONS.find(([v]) => v === params.get('status'))?.[1]],
    ['topic', params.get('topic')],
    ['sort', params.get('sort') && `Sort: ${SORT_OPTIONS.find(([v]) => v === params.get('sort'))?.[1]}`],
  ].filter(([k, label]) => params.get(k) && label);

  return (
    <>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
      <header className="mb-5">
        <h1 className="m-0 text-[clamp(28px,3vw,36px)] font-semibold tracking-[-0.03em]">Problems</h1>
        <p className="mt-1.5 mb-0 max-w-[640px] text-muted">Every problem is judged on three tiers of tests: brute force, better and optimal.</p>
      </header>
      {topics.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Topic">
          {[['', 'All topics'], ...topics.map((c) => [c.name, c.name])].map(([v, l]) => {
            const on = (params.get('topic') ?? '') === v;
            return (
              <button key={v || 'all'} type="button" aria-pressed={on} onClick={() => set('topic', v)} className={cn('h-8 cursor-pointer rounded-pill px-3.5 text-[13px] font-medium transition-colors', on ? 'bg-grad text-white shadow-btn' : 'bg-fill text-muted hover:text-fg')}>{l}</button>
            );
          })}
        </div>
      )}
      <form role="search" aria-label="Filter problems" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1 sm:max-w-[320px]">
          <span className="sr-only">Search problems</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search questions"
            className="h-9 w-full rounded-md border border-transparent bg-fill pr-3 pl-9 text-sm text-fg placeholder:text-subtle focus:border-line-strong focus:outline-none"
          />
        </label>
        <FilterSelect label="Difficulty" value={params.get('difficulty') ?? ''} onChange={(v) => set('difficulty', v)} options={DIFF_OPTIONS} />
        <FilterSelect label="Status" value={params.get('status') ?? ''} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
        <FilterSelect label="Sort" value={params.get('sort') ?? ''} onChange={(v) => set('sort', v)} options={SORT_OPTIONS} placeholder="Sort" />
        <div className="ml-auto flex items-center gap-3">
          {items.length > 0 && <span className="text-[13px] text-muted tabular-nums max-sm:hidden"><b className="font-semibold text-fg">{solved}</b>/{items.length} solved</span>}
          <button
            type="button"
            onClick={random}
            disabled={!items.length}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-accent px-3.5 text-sm font-semibold text-on-accent transition hover:opacity-90 disabled:cursor-default disabled:opacity-50"
          >
            <Shuffle size={15} aria-hidden="true" /> Surprise me
          </button>
        </div>
      </form>

      {active.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {active.map(([k, label]) => (
            <button key={k} type="button" onClick={() => set(k, '')} className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-card px-2.5 py-1 text-[12.5px] text-fg hover:border-line-strong">
              {label} <X size={13} aria-hidden="true" className="text-subtle" /><span className="sr-only">remove filter</span>
            </button>
          ))}
          <button type="button" onClick={() => { setText(''); setParams({}, { replace: true }); }} className="cursor-pointer text-[12.5px] text-muted hover:text-fg">Clear all</button>
        </div>
      )}

      <div className="mt-4" aria-live="polite" aria-busy={q.isFetching}>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={q.refetch} />
        ) : q.isPending ? (
          <div className="space-y-1.5">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-11 rounded-md" />)}</div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line-strong px-6 py-14 text-center">
            <p className="m-0 font-semibold">No questions match these filters.</p>
            <button type="button" onClick={() => { setText(''); setParams({}, { replace: true }); }} className="mt-2 cursor-pointer text-sm text-accent-text">Clear filters</button>
          </div>
        ) : (
          <ol className="m-0 list-none p-0" aria-label="Problems">
            {items.slice(0, shown).map((p, i) => {
              const [dl, dc] = DIFF[p.difficulty] ?? [p.difficulty, 'text-muted'];
              return (
                <li key={p.id}>
                  <Link
                    to={problemHref(p)}
                    className={cn(
                      'grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 py-2.5 text-fg no-underline transition-colors hover:bg-fill-2 sm:grid-cols-[28px_minmax(0,1fr)_160px_72px_64px]',
                      i % 2 === 0 && 'bg-fill',
                    )}
                  >
                    <StatusIcon status={p.status} />
                    <span className="truncate text-[14.5px]">
                      <span className="text-muted tabular-nums">{p.number ?? i + 1}. </span>
                      <span className="font-medium">{p.title}</span>
                      {p.verified && <> <Verified /></>}
                    </span>
                    <span className="truncate text-[13px] text-muted max-sm:hidden">{p.topic}</span>
                    <span className="text-right text-[13px] text-muted tabular-nums max-sm:hidden">{p.acceptance == null ? '—' : `${Math.round(p.acceptance * 100)}%`}</span>
                    <span className={cn('text-right text-[13px] font-medium', dc)}>{dl}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        {shown < items.length && <div ref={sentinel} className="h-10" aria-hidden="true" />}
      </div>
      </div>
      <div className="flex flex-col gap-4">
        <DailyCard />
        <ProgressCard />
        <CompanySidebar />
      </div>
      </div>
    </>
  );
}

/** Compact dropdown that reads like a filter pill; native select underneath for keyboard and screen readers. */
function FilterSelect({ label, value, onChange, options, placeholder }) {
  const current = options.find(([v]) => v === value);
  const shownLabel = value ? current?.[1] : (placeholder ?? options[0][1]);
  return (
    <label className={cn('relative inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm transition-colors', value ? 'bg-fill-2 text-fg' : 'bg-fill text-muted hover:text-fg')}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="max-w-[160px] truncate">{shownLabel}</span>
      <ChevronDown size={15} aria-hidden="true" />
      <select value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map(([v, l]) => <option key={v || 'all'} value={v}>{v || placeholder ? l : `Any ${label.toLowerCase()}`}</option>)}
      </select>
    </label>
  );
}

/** Today's daily problem, at the top of the side column. */
function DailyCard() {
  const { data: d } = useDaily();
  if (!d) return null;
  return (
    <section aria-labelledby="dq-t" className="rounded-lg border border-line bg-card p-4 shadow-card glass">
      <p className="m-0 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.09em] text-accent-text uppercase"><CalendarCheck size={14} aria-hidden="true" />Today's problem</p>
      <h2 id="dq-t" className="mt-2 mb-3 text-[17px]">{d.title}</h2>
      <Link to={`/problems/${d.problemId}`} className="inline-flex h-9 items-center gap-1.5 rounded-pill bg-grad px-4 text-[13px] font-semibold text-white no-underline shadow-btn">
        {d.done ? 'Solved · open again' : 'Solve now'} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

/** Solved count per difficulty, over the whole catalogue. */
function ProgressCard() {
  const all = useProblems({}).data?.items ?? [];
  if (!all.length) return null;
  const solved = all.filter((p) => p.status === 'solved').length;
  return (
    <section aria-labelledby="pg-t" className="rounded-lg border border-line bg-card p-4 shadow-card glass">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="pg-t" className="m-0 text-[16px]">Your progress</h2>
        <span className="text-[13px] text-muted tabular-nums"><b className="text-[17px] text-fg">{solved}</b>/{all.length}</span>
      </div>
      <div className="grid gap-2.5">
        {Object.entries(DIFF).map(([k, [label, tone]]) => {
          const total = all.filter((p) => p.difficulty === k).length;
          const done = all.filter((p) => p.difficulty === k && p.status === 'solved').length;
          return (
            <div key={k}>
              <div className="mb-1 flex justify-between text-[12.5px]"><span className={cn('font-semibold', tone)}>{label}</span><span className="text-muted tabular-nums">{done}/{total}</span></div>
              <div className="h-1.5 overflow-hidden rounded-pill bg-fill-2"><div className="h-full rounded-pill bg-current" style={{ width: `${total ? (done / total) * 100 : 0}%`, color: `var(--${k})` }} /></div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const COMPANY_PREVIEW = 10;

/** Companies beside the list: no inner scrolling; the top ten show, the rest open on demand. */
function CompanySidebar() {
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...COMPANIES]
      .filter((c) => !t || c.name.toLowerCase().includes(t))
      .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name));
  }, [q]);
  const visible = all || q.trim() ? list : list.slice(0, COMPANY_PREVIEW);
  return (
    <section aria-labelledby="co-t" className="rounded-lg border border-line bg-card p-4 shadow-card glass">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="co-t" className="m-0 text-[16px]">Prepare by company</h2>
        <Link to="/tracks" className="text-[12.5px] font-semibold no-underline">See all</Link>
      </div>
      <label className="relative mb-3 block">
        <span className="sr-only">Search companies</span>
        <Search size={14} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for a company…" className="h-9 w-full rounded-md border border-line bg-fill pr-3 pl-8 text-[13px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
      </label>
      <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {visible.map((c) => (
          <li key={c.slug}>
            <Link to={`/tracks?company=${c.slug}`} title={`${c.name}: ${c.roles.length} roles`} className="flex items-center gap-2 rounded-md border border-line bg-card-2 px-2 py-1.5 text-fg no-underline transition-colors hover:border-accent">
              <CompanyTile c={c} size={26} />
              <span className="truncate text-[12.5px] font-semibold">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="m-0 py-3 text-center text-[13px] text-muted">No company matches “{q}”.</p>}
      {!q.trim() && list.length > COMPANY_PREVIEW && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 w-full cursor-pointer rounded-md py-1.5 text-[13px] font-semibold text-accent-text hover:bg-fill">
          {all ? 'Show fewer' : `Show all ${list.length} companies`}
        </button>
      )}
    </section>
  );
}
