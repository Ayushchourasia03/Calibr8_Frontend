import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Check, ChevronDown, RefreshCw, Search, Shuffle, X } from 'lucide-react';
import { useCategories, useProblems } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { ErrorState, Skeleton, Verified } from '@/components/ui';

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
      <header className="mb-6">
        <h1 className="m-0 text-[clamp(28px,3vw,36px)] font-semibold tracking-[-0.03em]">Problems</h1>
        <p className="mt-1.5 mb-0 max-w-[640px] text-muted">Every problem is judged on three tiers of tests: brute force, better and optimal.</p>
      </header>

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
        <FilterSelect label="Topic" value={params.get('topic') ?? ''} onChange={(v) => set('topic', v)} options={[['', 'Topic'], ...topics.map((c) => [c.name, c.name])]} />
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
