import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Search, Shuffle, X } from 'lucide-react';
import { useCategories, useProblemCounts, useProblems, useUpNext } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { ErrorState, Skeleton } from '@/components/ui';
import { DIFFS, DailyCard, ProblemRow, Ring, StatusIcon, TableHead, hasAcceptance, problemHref } from './parts';
import { useFollowScroll } from '@/hooks';
import { COMPANIES, CompanyTile } from '@/features/tracks';

const STATUS_OPTIONS = [['', 'Any status'], ['todo', 'Not solved'], ['solved', 'Solved']];
const SORT_OPTIONS = [['', 'Default order'], ['acceptance', 'Acceptance'], ['points', 'Points']];

/** Rows are rendered in batches as you scroll, so a long catalogue stays fast without pages. */
const PAGE_SIZE = 30;

/* ---------------- header progress ---------------- */

function ProgressStrip({ counts }) {
  if (!counts) return <div className="h-[84px] w-full max-w-[520px] animate-pulse rounded-lg bg-fill" />;
  const sum = (k) => DIFFS.reduce((n, [d]) => n + counts[d][k], 0);
  const [total, solved] = [sum('total'), sum('solved')];
  const share = total ? solved / total : 0;
  return (
    <section aria-label="Your progress" className="flex w-full max-w-[560px] items-stretch overflow-hidden rounded-lg border border-line bg-card shadow-card card-glass">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="relative">
          <Ring value={share} />
          <span className="absolute inset-0 grid place-items-center text-[12px] font-bold tabular-nums">{Math.round(share * 100)}%</span>
        </div>
        <div>
          <b className="block font-display text-[20px] leading-none tabular-nums">{solved}<span className="text-[14px] font-semibold text-subtle">/{total}</span></b>
          <span className="text-[12px] text-muted">solved</span>
        </div>
      </div>
      <div className="grid min-w-0 grow grid-cols-3 border-l border-line">
        {DIFFS.map(([k, label]) => {
          const { total: size, solved: done } = counts[k];
          return (
            <div key={k} className="flex min-w-0 flex-col justify-center gap-1.5 border-l border-line px-3.5 first:border-l-0 max-sm:px-2.5">
              <span className="flex items-baseline justify-between gap-2 text-[12px] max-sm:flex-col max-sm:gap-0"><b style={{ color: `var(--${k})` }}>{label}</b><span className="text-muted tabular-nums">{done}/{size}</span></span>
              <span className="h-1.5 overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill" style={{ width: `${size ? (done / size) * 100 : 0}%`, background: `var(--${k})` }} /></span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- toolbar ---------------- */

/** Compact dropdown that reads like a pill; native select underneath for keyboard and screen readers. */
function FilterSelect({ label, value, onChange, options, icon: I }) {
  const current = options.find(([v]) => v === value) ?? options[0];
  return (
    <label className={cn('relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill border px-3.5 text-[13px] transition-colors', value ? 'border-line-strong bg-fill-2 font-semibold text-fg' : 'border-line bg-card text-muted hover:text-fg')}>
      <span className="sr-only">{label}</span>
      {I && <I size={14} aria-hidden="true" />}
      <span aria-hidden="true">{current[1]}</span>
      <ChevronDown size={14} aria-hidden="true" />
      <select value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map(([v, l]) => <option key={v || 'any'} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

/* ---------------- list ---------------- */

/* ---------------- page ---------------- */

export function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [text, setText] = useState(params.get('q') ?? '');
  const set = (k, v) => {
    const n = new URLSearchParams(params);
    if (k !== 'page') n.delete('page');
    if (v) n.set(k, v); else n.delete(k);
    setParams(n, { replace: true });
  };
  // debounce the search box into the URL
  useEffect(() => {
    const id = setTimeout(() => { if ((params.get('q') ?? '') !== text) set('q', text); }, 300);
    return () => clearTimeout(id);
  });

  const query = Object.fromEntries(params);
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const q = useProblems({ ...query, page, limit: PAGE_SIZE });
  const counts = useProblemCounts().data;
  const categories = useCategories();
  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const hideAcc = items.length > 0 && !hasAcceptance(items); // no column of dashes
  const side = useFollowScroll();
  const topics = (categories.data ?? []).filter((c) => c.totalProblems > 0);
  const difficulty = params.get('difficulty') ?? '';

  const total = q.data?.total ?? items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const goPage = (next) => {
    const n = new URLSearchParams(params);
    if (next <= 1) n.delete('page'); else n.set('page', String(next));
    setParams(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const random = () => {
    const pool = items.filter((p) => p.status !== 'solved');
    const from = pool.length ? pool : items;
    if (from.length) navigate(problemHref(from[Math.floor(Math.random() * from.length)]));
  };
  const clear = () => { setText(''); setParams({}, { replace: true }); };
  const filtered = ['q', 'difficulty', 'status', 'topic', 'sort'].some((k) => params.get(k));

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <header className="page-head mb-5 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <h1 className="m-0 text-[clamp(28px,3vw,38px)] tracking-[-0.035em]">Problems</h1>
            <p className="m-0 mt-1 max-w-[520px] text-[14.5px] text-muted">Every problem is judged on three tiers of tests: brute force, better and optimal. Points count on your first solve.</p>
          </div>
          <ProgressStrip counts={counts} />
        </header>

        {categories.isPending && <div className="mb-3 h-9 animate-pulse rounded-pill bg-fill" />}
        {topics.length > 0 && (
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Topic">
            {[['', 'All topics', counts && DIFFS.reduce((n, [d]) => n + counts[d].total, 0)], ...topics.map((c) => [c.name, c.name, c.totalProblems])].map(([v, l, n]) => {
              const on = (params.get('topic') ?? '') === v;
              return (
                <button key={v || 'all'} type="button" aria-pressed={on} onClick={() => set('topic', v)} className={cn('h-8 shrink-0 cursor-pointer rounded-pill border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors', on ? 'border-transparent bg-grad text-on-accent shadow-btn' : 'border-line bg-card text-muted hover:text-fg')}>
                  {l}<span className="ml-1.5 opacity-60 tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-line bg-card shadow-card card-glass">
          <form role="search" aria-label="Filter problems" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:px-4">
            <label className="relative min-w-[130px] flex-1 sm:max-w-[300px]">
              <span className="sr-only">Search problems</span>
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
              <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search" className="h-9 w-full rounded-pill border border-line bg-fill pr-3 pl-10 text-[13.5px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
            </label>
            <div role="group" aria-label="Difficulty" className="flex shrink-0 gap-0.5 rounded-pill border border-line bg-fill p-0.5">
              {[['', 'All'], ...DIFFS].map(([v, l]) => (
                <button key={v || 'all'} type="button" aria-pressed={difficulty === v} onClick={() => set('difficulty', v)} className={cn('h-8 cursor-pointer rounded-pill px-3 text-[13px] font-semibold transition-colors', difficulty === v ? 'bg-card-solid shadow-card' : 'text-muted hover:text-fg')} style={difficulty === v && v ? { color: `var(--${v})` } : undefined}>
                  {l}
                </button>
              ))}
            </div>
            <FilterSelect label="Status" value={params.get('status') ?? ''} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
            <FilterSelect label="Sort" value={params.get('sort') ?? ''} onChange={(v) => set('sort', v)} options={SORT_OPTIONS} icon={ArrowUpDown} />
            <div className="ml-auto flex items-center gap-3">
              {filtered && <button type="button" onClick={clear} className="inline-flex cursor-pointer items-center gap-1 text-[13px] text-muted hover:text-fg"><X size={14} aria-hidden="true" />Clear</button>}
              <button type="button" onClick={random} disabled={!items.length} title="Open a random problem" className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill bg-grad px-4 text-[13px] font-semibold text-on-accent shadow-btn transition hover:opacity-90 disabled:cursor-default disabled:opacity-50">
                <Shuffle size={14} aria-hidden="true" /> <span className="xl:max-[1400px]:sr-only">Surprise me</span>
              </button>
            </div>
          </form>

          <TableHead hideAcc={hideAcc} />

          <div aria-live="polite" aria-busy={q.isFetching}>
            {q.isError ? (
              <div className="p-4"><ErrorState error={q.error} onRetry={q.refetch} /></div>
            ) : q.isPending ? (
              <div className="space-y-px">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[52px] rounded-none" />)}</div>
            ) : items.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="m-0 font-semibold">No problems match these filters.</p>
                <button type="button" onClick={clear} className="mt-2 cursor-pointer text-sm font-semibold text-accent-text">Clear filters</button>
              </div>
            ) : (
              <ol className="m-0 list-none divide-y divide-line p-0" aria-label="Problems">
                {items.map((p, i) => <ProblemRow key={p.id} p={p} i={(page - 1) * PAGE_SIZE + i} hideAcc={hideAcc} />)}
              </ol>
            )}
          </div>
          {items.length > 0 && (
            <p className="m-0 border-t border-line px-5 py-2.5 text-[12.5px] text-subtle">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} problems{filtered ? ' · filtered' : ''}.
              <span className="ml-3 inline-flex items-center gap-3 max-sm:hidden" aria-hidden="true">
                {[['solved', 'Solved'], ...(items.some((p) => p.status === 'tried') ? [['tried', 'Attempted']] : []), ['todo', 'Not solved']].map(([s, l]) => <span key={s} className="inline-flex items-center gap-1.5"><StatusIcon status={s} />{l}</span>)}
              </span>
            </p>
          )}
          {totalPages > 1 && <nav aria-label="Problem pages" className="flex items-center justify-between border-t border-line px-4 py-3">
            <button type="button" onClick={() => goPage(page - 1)} disabled={page <= 1} className="inline-flex h-9 items-center gap-1 rounded-pill border border-line px-3 text-sm disabled:opacity-40"><ChevronLeft size={15} />Previous</button>
            <span className="text-sm text-muted">Page {page} of {totalPages}</span>
            <button type="button" onClick={() => goPage(page + 1)} disabled={page >= totalPages} className="inline-flex h-9 items-center gap-1 rounded-pill border border-line px-3 text-sm disabled:opacity-40">Next<ChevronRight size={15} /></button>
          </nav>}
        </div>
      </div>

      <aside ref={side} className="flex flex-col gap-4 xl:sticky">
        <DailyCard />
        <UpNext />
        <CompanySidebar />
      </aside>
    </div>
  );
}

/* ---------------- side column ---------------- */

/** The next few unsolved problems, easiest first. */
function UpNext() {
  const list = useUpNext().data;
  if (!list?.length) return null;
  return (
    <section aria-labelledby="un-t" className="rounded-xl border border-line bg-card p-4 shadow-card card-glass">
      <h2 id="un-t" className="m-0 mb-2 text-[15px]">Up next</h2>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {list.map((p) => (
          <li key={p.id}>
            <Link to={problemHref(p)} className="group -mx-2 flex items-center gap-2.5 rounded-md px-2 py-2 text-fg no-underline hover:bg-fill">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: `var(--${p.difficulty})` }} />
              <span className="min-w-0 grow truncate text-[13.5px] font-medium">{p.title}</span>
              <span className="shrink-0 text-[12px] text-subtle tabular-nums">+{p.points}</span>
              <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-subtle group-hover:text-accent-text" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const COMPANY_PREVIEW = 8;

/** Companies beside the list: the biggest recruiters show, the rest open on demand. */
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
    <section aria-labelledby="co-t" className="rounded-xl border border-line bg-card p-4 shadow-card card-glass">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="co-t" className="m-0 text-[15px]">Prepare by company</h2>
        <Link to="/tracks" className="text-[12.5px] font-semibold no-underline">All tracks</Link>
      </div>
      <label className="relative mb-3 block">
        <span className="sr-only">Search companies</span>
        <Search size={14} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a company" className="h-9 w-full rounded-pill border border-line bg-fill pr-3 pl-8 text-[13px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
      </label>
      <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {visible.map((c) => (
          <li key={c.slug}>
            <Link to={`/tracks?company=${c.slug}`} title={`${c.name}: ${c.roles.length} roles`} className="flex items-center gap-2 rounded-md border border-line bg-card-2 px-2 py-1.5 text-fg no-underline transition-colors hover:border-accent">
              <CompanyTile c={c} size={24} wide />
              <span className="truncate text-[12.5px] font-semibold">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="m-0 py-3 text-center text-[13px] text-muted">No company matches “{q}”.</p>}
      {!q.trim() && list.length > COMPANY_PREVIEW && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 w-full cursor-pointer rounded-md py-1.5 text-[13px] font-semibold text-accent-text hover:bg-fill">
          {all ? 'Show fewer' : `Show all ${list.length} companies`}
        </button>
      )}
    </section>
  );
}
