import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, Building2, Shuffle } from 'lucide-react';
import { PROBLEMS_PER_PAGE, randomProblem, useAskedCompanies, useCategories, useProblemCounts, useProblemPage } from '@/api/hooks';
import { pageFrom } from '@/lib/pages';
import { cn } from '@/lib/utils';
import { ErrorState, Pager, Skeleton, SlideRow } from '@/components/ui';
import { DIFFS, DailyCard, ProblemRow, Ring, hasAcceptance, problemHref } from './parts';
import { usePageTitle, useFollowScroll } from '@/hooks';
import { askedCompany } from '@/features/tracks';
import { CompanyPanel } from './CompanyPanel';
import { CompanyDialog, CompanySidebar } from './CompanyPicker';
import { FilterChip, FilterMenu, SearchField, SortMenu } from './Toolbar';

const STATUSES = [['todo', 'Not solved'], ['solved', 'Solved']];
const SORTS = [['acceptance', 'Acceptance'], ['points', 'Hardest first']];

/** What the page knows about the chosen company, even before its questions have arrived. */
function useCompany(slug, answer) {
  const all = useAskedCompanies().data;
  if (!slug) return null;
  const known = answer?.slug === slug ? answer : all?.find((c) => c.slug === slug);
  const name = known?.name ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  return { ...askedCompany({ slug, name }), count: known ? known.problemCount ?? known.count : undefined, topics: known?.topics };
}

/** "45/401 solved", with the split by difficulty on hover. */
function SolvedCount({ counts }) {
  if (!counts) return null;
  const sum = (k) => DIFFS.reduce((n, [d]) => n + counts[d][k], 0);
  const [total, solved] = [sum('total'), sum('solved')];
  return (
    <span title={DIFFS.map(([d, l]) => `${l} ${counts[d].solved}/${counts[d].total}`).join(', ')} className="ml-auto inline-flex items-center gap-2 pr-1 text-[13.5px] whitespace-nowrap text-muted tabular-nums max-sm:order-2">
      <Ring value={total ? solved / total : 0} size={20} stroke={3} />
      <span><b className="font-semibold text-fg">{solved}</b>/{total} solved</span>
    </span>
  );
}

/** Topics as one quiet, slidable line. */
function Topics({ topics, all, value, onPick }) {
  return (
    <SlideRow label="Topic" active={value} className="mb-4">
      {[['', 'All topics', all], ...topics.map((c) => [c.name, c.name, c.n])].map(([v, l, n]) => (
        <button key={v || 'all'} type="button" aria-pressed={value === v} onClick={() => onPick(v)} className={cn('h-8 shrink-0 cursor-pointer rounded-pill px-3 text-[13.5px] whitespace-nowrap transition-colors', value === v ? 'bg-grad font-semibold text-on-accent' : 'text-muted hover:bg-fill hover:text-fg')}>
          {l}<span className="ml-1.5 text-[12px] opacity-60 tabular-nums">{n}</span>
        </button>
      ))}
    </SlideRow>
  );
}

/** The problem list. With ?company=<slug> it is that company's questions, the ones it asks most first. */
export function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [text, setText] = useState(params.get('q') ?? '');
  const get = (k) => params.get(k) ?? '';
  const set = (k, v) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v); else n.delete(k);
    n.delete('page'); // another list starts at its first page
    setParams(n, { replace: true, preventScrollReset: true });
  };
  // debounce the search box into the URL
  useEffect(() => {
    const id = setTimeout(() => { if (get('q') !== text) set('q', text); }, 300);
    return () => clearTimeout(id);
  });

  const { page: pageText, ...filters } = Object.fromEntries(params);
  const page = pageFrom(pageText);
  const q = useProblemPage(filters, page);
  const categories = useCategories();
  const items = q.data?.items ?? [];
  const slug = get('company');
  const company = useCompany(slug, q.data?.company);
  const counts = useProblemCounts(slug || undefined).data;
  const [browsing, setBrowsing] = useState(false);
  usePageTitle(company ? `${company.name} questions` : 'Problems');
  const total = q.data?.total ?? 0;
  const side = useFollowScroll();
  const topics = (categories.data ?? [])
    .map((c) => ({ name: c.name, n: !company ? c.totalProblems : company.topics ? company.topics[c.name] ?? 0 : undefined }))
    .filter((c) => c.n !== 0 || c.name === get('topic'));
  const allTopics = company ? company.count : counts && DIFFS.reduce((n, [d]) => n + counts[d].total, 0);

  const pageLink = (n) => {
    const next = new URLSearchParams(params);
    if (n > 1) next.set('page', n); else next.delete('page');
    return { search: next.toString() };
  };
  const top = useRef(null);
  const list = useRef(null);
  const toTop = () => {
    if (top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    list.current.focus({ preventScroll: true });
  };
  // A link to a page that no longer exists opens the last one
  const past = !q.isPlaceholderData && total > 0 && page > q.pages;
  useEffect(() => {
    if (past) setParams((p) => { const n = new URLSearchParams(p); n.set('page', q.pages); return n; }, { replace: true, preventScrollReset: true });
  }, [past, q.pages, setParams]);
  const first = (page - 1) * PROBLEMS_PER_PAGE;

  const [picking, setPicking] = useState(false);
  const random = async () => {
    setPicking(true);
    const p = await randomProblem(filters).catch(() => items[Math.floor(Math.random() * items.length)]);
    setPicking(false);
    if (p) navigate(problemHref(p));
  };
  const clear = () => { setText(''); setParams(slug ? { company: slug } : {}, { replace: true }); };
  const filtered = ['q', 'difficulty', 'status', 'topic', 'sort'].some(get);
  const groups = [
    { key: 'difficulty', label: 'Difficulty', value: get('difficulty'), options: [['', 'Any'], ...DIFFS] },
    { key: 'status', label: 'Status', value: get('status'), options: [['', 'Any'], ...STATUSES] },
  ];

  const main = (
    <div className="min-w-0">
      {!company && <h1 className="m-0 mb-4 text-[clamp(26px,2.6vw,34px)] leading-tight tracking-[-0.035em]">Problems</h1>}
      {categories.isPending && <Skeleton className="mb-4 h-8 rounded-pill" />}
      {topics.length > 0 && <Topics topics={topics} all={allTopics} value={get('topic')} onPick={(v) => set('topic', v)} />}

      <form ref={top} role="search" aria-label="Filter problems" onSubmit={(e) => e.preventDefault()} className="mb-3 flex scroll-mt-24 flex-wrap items-center gap-2">
        <SearchField value={text} onChange={setText} />
        <SortMenu value={get('sort')} onChange={(v) => set('sort', v)} idle={company ? 'Most asked' : 'Sort'} options={[['', company ? 'Most asked' : 'Default order'], ...SORTS]} />
        <FilterMenu groups={groups} onPick={set} />
        {!company && <button type="button" onClick={() => setBrowsing(true)} className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-pill bg-fill px-3 text-[13.5px] text-muted hover:bg-fill-2 hover:text-fg max-sm:order-1 xl:hidden"><Building2 size={15} aria-hidden="true" />Companies</button>}
        {groups.map((g) => g.value && <FilterChip key={g.key} label={g.options.find(([v]) => v === g.value)?.[1] ?? g.value} onRemove={() => set(g.key, '')} />)}
        {filtered && <button type="button" onClick={clear} className="h-9 cursor-pointer px-1.5 text-[13px] text-muted hover:text-fg hover:underline max-sm:order-1">Clear</button>}
        {!company && <SolvedCount counts={counts} />}
        <button type="button" onClick={random} disabled={!items.length || picking} aria-label="Open a random problem" title="Open a random problem" className={cn('grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-fill text-muted transition-colors hover:bg-fill-2 hover:text-fg disabled:cursor-default disabled:opacity-50', company && 'sm:ml-auto')}><Shuffle size={16} aria-hidden="true" /></button>
      </form>

      <p role="status" className="sr-only">{q.isPending || q.isPlaceholderData ? 'Loading problems' : `${total} problem${total === 1 ? '' : 's'}, page ${page} of ${Math.max(1, q.pages)}`}</p>
      <div ref={list} tabIndex={-1} aria-busy={q.isPlaceholderData} className={cn('@container rounded-xl border border-line bg-card p-1.5 shadow-card transition-opacity duration-150 card-glass focus:outline-none', q.isPlaceholderData && 'opacity-55')}>
        {q.isError && !items.length ? (
          <div className="p-3"><ErrorState error={q.error} onRetry={q.refetch} /></div>
        ) : q.isPending || past ? (
          <div>{Array.from({ length: 12 }, (_, i) => <div key={i} className="flex h-12 items-center rounded-lg px-4 even:bg-fill"><Skeleton className="h-3.5 w-2/5 rounded-pill" /></div>)}</div>
        ) : items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="m-0 font-semibold">{company && !filtered ? `Nobody has reported a question from ${company.name} yet.` : 'No problems match these filters.'}</p>
            {company && !filtered
              ? <button type="button" onClick={() => setBrowsing(true)} className="mt-2 cursor-pointer text-sm font-semibold text-accent-text">Pick another company</button>
              : <button type="button" onClick={clear} className="mt-2 cursor-pointer text-sm font-semibold text-accent-text">Clear filters</button>}
          </div>
        ) : (
          <ol className="m-0 list-none p-0" aria-label="Problems">
            {items.map((p, i) => <ProblemRow key={p.id} p={p} i={first + i} acceptance={hasAcceptance(items)} company={slug} />)}
          </ol>
        )}
      </div>
      {items.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-1 text-[13px] text-muted">
          <p className="m-0 tabular-nums max-sm:w-full max-sm:text-center">{q.pages > 1 && `${first + 1}–${Math.min(first + PROBLEMS_PER_PAGE, total)} of `}{total} problem{total === 1 ? '' : 's'}</p>
          <Pager page={page} pages={q.pages} to={pageLink} onGo={toTop} onAim={q.warm} label="Pages of problems" className="max-sm:mx-auto" />
        </div>
      )}
    </div>
  );

  return (
    <>
      {company ? (
        <>
          <Link to="/problems" className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-muted no-underline hover:text-fg"><ArrowLeft size={15} aria-hidden="true" />All problems</Link>
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <aside aria-label={company.name} className="lg:sticky lg:top-[94px]"><CompanyPanel c={company} counts={counts} onChange={() => setBrowsing(true)} /></aside>
            {main}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          {main}
          <aside ref={side} className="flex flex-col gap-4 xl:sticky">
            <DailyCard />
            <CompanySidebar onBrowse={() => setBrowsing(true)} className="max-xl:hidden" />
          </aside>
        </div>
      )}
      <CompanyDialog open={browsing} onClose={() => setBrowsing(false)} current={slug} />
    </>
  );
}
