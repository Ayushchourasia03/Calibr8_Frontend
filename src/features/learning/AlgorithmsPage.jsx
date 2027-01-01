import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { useAlgorithms } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { Card, EmptyState, Input, PageHeader, Query, SectionHead, Tag } from '@/components/ui';

export function AlgorithmsPage() {
  const q = useAlgorithms();
  const [text, setText] = useState('');
  const [cat, setCat] = useState('All');
  return (
    <>
      <PageHeader crumbs={[['Library', '/library'], ['Algorithms']]} title="Algorithms" lead="Each entry: a plain explanation, a visual walk-through, the thought process, complexity and trade-offs, common mistakes and linked practice. Lessons marked Ready are written; the others already link to problems." />
      <Query q={q}>
        {(data) => <AlgoList data={data} text={text} setText={setText} cat={cat} setCat={setCat} />}
      </Query>
    </>
  );
}

function AlgoList({ data, text, setText, cat, setCat }) {
  const filtered = useMemo(() => {
    const t = text.trim().toLowerCase();
    return Object.entries(data)
      .filter(([c]) => cat === 'All' || c === cat)
      .map(([c, items]) => [c, items.filter(([, name]) => !t || name.toLowerCase().includes(t))])
      .filter(([, items]) => items.length);
  }, [data, text, cat]);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-lg border border-line bg-card p-3">
        <div className="min-w-[240px] flex-1"><label htmlFor="aq" className="sr-only">Search algorithms</label><Input id="aq" icon={Search} type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search algorithms and patterns" /></div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
          {['All', ...Object.keys(data)].map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn('h-9 cursor-pointer rounded-pill border px-3.5 text-[13.5px] font-medium', cat === c ? 'border-transparent bg-grad text-on-accent shadow-btn' : 'border-line bg-card-2 hover:border-accent')}>{c}</button>
          ))}
        </div>
      </div>
      {!filtered.length && <EmptyState icon={Search} title="No algorithms match">Try a shorter search.</EmptyState>}
      {filtered.map(([c, items]) => (
        <section key={c} className="mt-6" aria-label={c}>
          <SectionHead title={c} />
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(190px,1fr))]">
            {items.map(([slug, name, cx, ready]) => (
              <Card key={slug} pad="sm" to={`/algorithms/${slug}`}>
                <b>{name}</b>
                <div className="mt-2 flex items-center justify-between"><Tag className="font-mono">{cx}</Tag>{ready && <Tag tone="ok"><Check size={12} aria-hidden="true" /> Ready · start here</Tag>}</div>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
