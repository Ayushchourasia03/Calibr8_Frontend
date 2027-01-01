import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { ArrowUpDown, ChevronDown, Search, Shuffle, X } from 'lucide-react';
import { useCategories, useProblems } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { useIsGuest } from '@/components/layout/AppShell';
import { useFollowScroll, useMediaQuery } from '@/hooks';
import { signInPath } from '@/lib/auth';
import { DIFFS, DailyCard, ProblemRow, Ring, TableHead, hasAcceptance, problemHref } from './parts';
import { COMPANIES, CompanyTile } from '@/features/tracks';

const STATUS_OPTIONS = [['', 'Any status'], ['todo', 'Not solved'], ['solved', 'Solved']];
const SORT_OPTIONS = [['', 'Default order'], ['acceptance', 'Acceptance'], ['points', 'Points']];

/* ---------------- progress ---------------- */

function ProgressCard({ all }) {
  const guest = useIsGuest();
  const loc = useLocation();
  if (!all.length) return <div className="h-[220px] animate-pulse rounded-xl bg-fill" />;
  const solved = all.filter((p) => p.status === 'solved').length;
  return (
    <section aria-labelledby="pr-t" className="rounded-xl border border-line bg-card p-4 shadow-card glass">
      <div className="flex items-center gap-3">
        <div className="relative">
          <Ring value={solved / all.length} />
          <span className="absolute inset-0 grid place-items-center text-[12px] font-bold tabular-nums">{Math.round((solved / all.length) * 100)}%</span>
        </div>
        <div>
          <h2 id="pr-t" className="m-0 text-[15px]">{guest ? `${all.length} problems` : 'Your progress'}</h2>
          <p className="m-0 text-[12.5px] text-muted tabular-nums">{guest ? 'Free to browse' : `${solved} of ${all.length} solved`}</p>
        </div>
      </div>
      <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 p-0">
        {DIFFS.map(([k, label]) => {
          const total = all.filter((p) => p.difficulty === k).length;
          const done = all.filter((p) => p.difficulty === k && p.status === 'solved').length;
          return (
            <li key={k} className="grid grid-cols-[64px_1fr_56px] items-center gap-2 text-[12.5px]">
              <b style={{ color: `var(--${k})` }}>{label}</b>
              <span className="h-1.5 overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill" style={{ width: `${total ? (done / total) * 100 : 0}%`, background: `var(--${k})` }} /></span>
              <span className="text-right text-muted tabular-nums">{guest ? total : `${done}/${total}`}</span>
            </li>
          );
        })}
      </ul>
      {guest && <Button block size="sm" to={signInPath(loc)} className="mt-4">Sign up to track progress</Button>}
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
  const side = useFollowScroll();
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

  // the whole catalogue is one scrolling list; drop `page` from old bookmarked links
  const query = Object.fromEntries(params);
  delete query.page;
  const q = useProblems(query);
  const allQ = useProblems({});
  const categories = useCategories();
  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const all = useMemo(() => allQ.data?.items ?? [], [allQ.data]);
  const topicCount = useMemo(() => all.reduce((m, p) => m.set(p.topic, (m.get(p.topic) ?? 0) + 1), new Map()), [all]);
  const topics = (categories.data ?? []).filter((c) => c.totalProblems > 0);
  const difficulty = params.get('difficulty') ?? '';
  const hideAcc = !hasAcceptance(all);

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
        <header className="page-head mb-5">
          <h1 className="m-0 text-[clamp(28px,3vw,38px)] tracking-[-0.035em]">Problems</h1>
          <p className="m-0 mt-1 text-[14.5px] text-muted">Three tiers of tests on every problem: brute force, better and optimal. Points count on your first solve.</p>
        </header>

        <DailyCard all={all} className="mb-6 sm:p-6" />

        {topics.length > 0 && (
          <div className="mb-3 flex gap-1.5 overflow-x-auto pr-10 pb-1 [mask-image:linear-gradient(90deg,#000_calc(100%-48px),transparent)] [scrollbar-width:none]" role="group" aria-label="Topic">
            {[['', 'All topics', all.length], ...topics.map((c) => [c.name, c.name, topicCount.get(c.name) ?? c.totalProblems])].map(([v, l, n]) => {
              const on = (params.get('topic') ?? '') === v;
              return (
                <button key={v || 'all'} type="button" aria-pressed={on} onClick={() => set('topic', v)} className={cn('h-8 shrink-0 cursor-pointer rounded-pill border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors', on ? 'border-transparent bg-grad text-on-accent shadow-btn' : 'border-line bg-card text-muted hover:text-fg')}>
                  {l}<span className="ml-1.5 opacity-60 tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-line bg-card shadow-card glass">
          <form role="search" aria-label="Filter problems" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:px-4">
            <label className="relative min-w-[200px] flex-1 sm:max-w-[300px]">
              <span className="sr-only">Search problems</span>
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
              <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search problems" className="h-9 w-full rounded-pill border border-line bg-fill pr-3 pl-10 text-[13.5px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
            </label>
            <div role="group" aria-label="Difficulty" className="flex shrink-0 gap-0.5 rounded-pill border border-line bg-fill p-0.5">
              {[['', 'All'], ...DIFFS].map(([v, l]) => (
                <button key={v || 'all'} type="button" aria-pressed={difficulty === v} onClick={() => set('difficulty', v)} className={cn('h-8 cursor-pointer rounded-pill px-3 text-[13px] font-semibold transition-colors', difficulty === v ? 'bg-card-solid shadow-card' : 'text-muted hover:text-fg')} style={difficulty === v && v ? { color: `var(--${v})` } : undefined}>
                  {l}
                </button>
              ))}
            </div>
            <FilterSelect label="Status" value={params.get('status') ?? ''} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
            <FilterSelect label="Sort" value={params.get('sort') ?? ''} onChange={(v) => set('sort', v)} options={SORT_OPTIONS.filter(([v]) => v !== 'acceptance' || !hideAcc)} icon={ArrowUpDown} />
            <div className="ml-auto flex items-center gap-3">
              {filtered && <button type="button" onClick={clear} className="inline-flex cursor-pointer items-center gap-1 text-[13px] text-muted hover:text-fg"><X size={14} aria-hidden="true" />Clear</button>}
              <button type="button" onClick={random} disabled={!items.length} className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill bg-grad px-4 text-[13px] font-semibold text-on-accent shadow-btn transition hover:opacity-90 disabled:cursor-default disabled:opacity-50">
                <Shuffle size={14} aria-hidden="true" /> Surprise me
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
                {items.map((p, i) => <ProblemRow key={p.id} p={p} i={i} hideAcc={hideAcc} />)}
              </ol>
            )}
          </div>
          {items.length > 0 && (
            <p className="m-0 border-t border-line px-5 py-2.5 text-[12.5px] text-subtle">
              {items.length} problem{items.length === 1 ? '' : 's'}{filtered ? ' · filtered' : ''}.
            </p>
          )}
        </div>
      </div>

      <aside ref={side} className="flex flex-col gap-4 xl:sticky">
        <ProgressCard all={all} />
        <CompanySidebar />
      </aside>
    </div>
  );
}

/* ---------------- side column ---------------- */

const COMPANY_PREVIEW = 8;

/** Every company, biggest recruiters first. Beside the list (wide screens) it scrolls along with the
 *  questions; on smaller screens it sits below them, so it starts short and opens on demand. */
function CompanySidebar() {
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const beside = useMediaQuery('(min-width: 80rem)');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...COMPANIES]
      .filter((c) => !t || c.name.toLowerCase().includes(t))
      .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name));
  }, [q]);
  const visible = all || beside || q.trim() ? list : list.slice(0, COMPANY_PREVIEW);
  return (
    <section aria-labelledby="co-t" className="rounded-xl border border-line bg-card p-4 shadow-card glass">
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
            <Link to={`/tracks?company=${c.slug}`} title={`${c.name}: ${c.roles.length} roles`} className="flex h-full min-h-10 items-center gap-1.5 rounded-md border border-line bg-card-2 px-1.5 py-1 text-fg no-underline transition-colors hover:border-accent">
              <CompanyTile c={c} size={24} wide />
              <span className="line-clamp-2 min-w-0 wrap-anywhere text-[11.5px] leading-[1.15] font-semibold">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="m-0 py-3 text-center text-[13px] text-muted">No company matches “{q}”.</p>}
      {!beside && !q.trim() && list.length > COMPANY_PREVIEW && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 w-full cursor-pointer rounded-md py-1.5 text-[13px] font-semibold text-accent-text hover:bg-fill">
          {all ? 'Show fewer' : `Show all ${list.length} companies`}
        </button>
      )}
    </section>
  );
}
