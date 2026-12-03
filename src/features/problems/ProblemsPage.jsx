import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BookOpen, Check, ChevronLeft, ChevronRight, RefreshCw, Search, Target, Zap } from 'lucide-react';
import { useProblems } from '@/api/hooks';
import { PROBLEMS_PAGE_SIZE } from '@/config';
import { fmt } from '@/lib/utils';
import { Button, Card, DiffTag, ErrorState, Eyebrow, Input, PageHeader, SectionHead, Select, Skeleton, Table, Toggle, Verified } from '@/components/ui';

const STATUS = {
  solved: ['bg-success-bg text-success', Check, 'Solved'],
  tried: ['bg-warn-bg text-warn', RefreshCw, 'Attempted'],
  todo: ['border border-dashed border-line-strong', null, 'Not started'],
};
export function StatusIcon({ status }) {
  const [cls, I, label] = STATUS[status] ?? STATUS.todo;
  return <span role="img" aria-label={label} title={label} className={`inline-grid size-[22px] place-items-center rounded-full ${cls}`}>{I && <I size={13} aria-hidden="true" />}</span>;
}
export const problemHref = (p) => (p.kind === 'sql' ? `/sql/${p.id}` : `/problems/${p.id}`);

export function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const set = (k, v) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v); else n.delete(k);
    if (k !== 'page') n.delete('page');
    setParams(n, { replace: true });
  };
  // debounce the search box into the URL
  useEffect(() => {
    const id = setTimeout(() => { if ((params.get('q') ?? '') !== text) set('q', text); }, 300);
    return () => clearTimeout(id);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const query = Object.fromEntries(params);
  const q = useProblems(query);
  const page = Number(params.get('page') ?? 1);
  const total = q.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PROBLEMS_PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Problems"
        lead="5,000 original questions across coding, SQL and fundamentals. Every one is checked against three reference solutions."
        actions={<><Button variant="ghost" to="/library"><BookOpen size={16} aria-hidden="true" /> By topic</Button><Button to={q.data?.picked?.[0] ? problemHref(q.data.picked[0]) : '/today'}><Zap size={16} aria-hidden="true" /> Pick one for me</Button></>}
      />
      <section aria-labelledby="pk-t" className="mb-6">
        <SectionHead id="pk-t" title="Picked for you"><span>Based on your ratings</span></SectionHead>
        <div className="grid gap-4 md:grid-cols-3">
          {q.data?.picked?.map((p) => (
            <Card key={p.id} pad="sm" to={problemHref(p)}>
              <div className="flex items-center justify-between gap-2"><Eyebrow icon={Target} className="mb-0">{p.why}</Eyebrow><DiffTag difficulty={p.difficulty} /></div>
              <h3 className="mt-2 mb-0 text-[17px]">{p.title}</h3>
              <p className="m-0 text-[13px] text-muted">{p.topic} · about 70% success for you</p>
            </Card>
          )) ?? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)}
        </div>
      </section>

      <form role="search" aria-label="Filter problems" onSubmit={(e) => e.preventDefault()} className="mb-4 flex flex-wrap items-center gap-2.5 rounded-lg border border-line bg-card p-3">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="pq" className="sr-only">Search</label>
          <Input id="pq" icon={Search} type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by title, topic or pattern" />
        </div>
        <label className="sr-only" htmlFor="f-d">Difficulty</label>
        <Select id="f-d" className="w-auto" value={params.get('difficulty') ?? ''} onChange={(e) => set('difficulty', e.target.value)}>
          <option value="">All difficulties</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
        </Select>
        <label className="sr-only" htmlFor="f-s">Status</label>
        <Select id="f-s" className="w-auto" value={params.get('status') ?? ''} onChange={(e) => set('status', e.target.value)}>
          <option value="">Any status</option><option value="solved">Solved</option><option value="tried">Attempted</option><option value="todo">Not started</option>
        </Select>
        <label className="sr-only" htmlFor="f-o">Sort</label>
        <Select id="f-o" className="w-auto" value={params.get('sort') ?? ''} onChange={(e) => set('sort', e.target.value)}>
          <option value="">Sort: Picked for you</option><option value="acceptance">Acceptance</option><option value="points">Points</option>
        </Select>
        <Toggle label="Hide solved" checked={params.get('hideSolved') === 'true'} onChange={(v) => set('hideSolved', v ? 'true' : '')} className="text-[13px]" />
      </form>

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted" aria-live="polite">
        <span>{q.isFetching ? 'Loading…' : total ? `Showing ${(page - 1) * PROBLEMS_PAGE_SIZE + 1}–${Math.min(total, page * PROBLEMS_PAGE_SIZE)} of ${fmt(total)}` : 'No problems match these filters'}</span>
        <span className="flex gap-4 text-xs">{Object.keys(STATUS).map((s) => <span key={s} className="inline-flex items-center gap-1.5"><StatusIcon status={s} />{STATUS[s][2]}</span>)}</span>
      </div>

      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <Table caption={`Problem catalogue, page ${page}`} head={[<span key="s" className="sr-only">Status</span>, 'Title', 'Topic', 'Difficulty', ['Acceptance', 'right'], ['Points', 'right']]}>
          {(q.data?.items ?? []).map((p) => (
            <tr key={p.id}>
              <td className="w-10"><StatusIcon status={p.status} /></td>
              <td><Link className="font-semibold text-fg no-underline hover:text-accent-text hover:underline" to={problemHref(p)}>{p.title}</Link>{p.verified && <> <Verified /></>}</td>
              <td>{p.topic}</td>
              <td><DiffTag difficulty={p.difficulty} /></td>
              <td className="text-right tabular-nums">{Math.round(p.acceptance * 100)}%</td>
              <td className="text-right tabular-nums">{p.points}</td>
            </tr>
          ))}
          {q.isPending && Array.from({ length: 8 }, (_, i) => <tr key={i}><td colSpan={6}><Skeleton className="h-5" /></td></tr>)}
        </Table>
      )}

      <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center gap-1.5">
        <PagerBtn disabled={page <= 1} onClick={() => set('page', String(page - 1))} label="Previous page"><ChevronLeft size={16} aria-hidden="true" /></PagerBtn>
        {[1, 2, 3].filter((n) => n <= pages).map((n) => <PagerBtn key={n} current={n === page} onClick={() => set('page', String(n))}>{n}</PagerBtn>)}
        {pages > 4 && <span className="px-2 text-muted">…</span>}
        {pages > 3 && <PagerBtn current={pages === page} onClick={() => set('page', String(pages))}>{pages}</PagerBtn>}
        <PagerBtn disabled={page >= pages} onClick={() => set('page', String(page + 1))} label="Next page"><ChevronRight size={16} aria-hidden="true" /></PagerBtn>
      </nav>
    </>
  );
}

function PagerBtn({ current, disabled, onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      className={`inline-grid h-[38px] min-w-[38px] cursor-pointer place-items-center rounded-[12px] border px-2.5 text-sm font-semibold disabled:cursor-default disabled:opacity-40 ${current ? 'border-transparent bg-grad text-white' : 'border-line hover:border-accent'}`}
    >
      {children}
    </button>
  );
}
