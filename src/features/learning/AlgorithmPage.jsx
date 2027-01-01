import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Code2, Info, Play, X } from 'lucide-react';
import { useAlgorithm, useAlgorithms } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { Accordion, Banner, Button, Card, CardHead, DiffTag, List, PageHeader, Query, RichText, Table, Tag } from '@/components/ui';

function Walkthrough({ walk }) {
  const [i, setI] = useState(0);
  const s = walk.steps[i];
  return (
    <>
      <div className="flex h-40 items-end gap-2 py-2.5" role="img" aria-label={`Array ${walk.values.join(', ')}; step ${i + 1}: ${s.text}`}>
        {walk.values.map((v, j) => {
          const gone = j < s.lo || j > s.hi;
          const mid = j === s.mid;
          const hit = mid && v === walk.target;
          return (
            <div key={j} style={{ height: 30 + v * 2.6 }}
              className={cn('grid flex-1 items-end justify-items-center rounded-t-[8px] rounded-b-[4px] pb-1.5 font-mono text-xs font-bold transition-all duration-300',
                gone ? 'bg-fill-2 text-muted opacity-25' : hit ? 'bg-success text-[#04140c]' : mid ? 'bg-accent-3 text-white ring-3 ring-accent-3/35' : j === s.lo || j === s.hi ? 'bg-accent text-white' : 'bg-fill-2 text-muted')}>
              {v}
            </div>
          );
        })}
      </div>
      <Banner icon={Info} className="mt-2">{s.text}</Banner>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</Button>
        <Button size="sm" disabled={i === walk.steps.length - 1} onClick={() => setI(i + 1)}>Next step</Button>
        <span className="self-center text-[13px] text-muted">Step {i + 1} of {walk.steps.length}</span>
      </div>
    </>
  );
}

/** Only one lesson is written so far. Other entries show their own name and complexity, not that lesson. */
function LessonPending({ slug }) {
  const index = useAlgorithms().data ?? {};
  const found = Object.entries(index).flatMap(([category, items]) => items.map((x) => [category, ...x])).find(([, s]) => s === slug);
  const [category, , name, time] = found ?? [];
  const title = name ?? 'Algorithm not found';
  return (
    <>
      <PageHeader crumbs={[['Library', '/library'], ['Algorithms', '/algorithms'], [title]]} title={title} lead={found ? 'The visual lesson for this one is on its way.' : 'Check the full list for the one you need.'} />
      {found && <div className="mb-6 flex flex-wrap gap-1.5"><Tag tone="accent">{category}</Tag><Tag className="font-mono">{time} time</Tag></div>}
      <div className="flex flex-wrap gap-2">
        {found && <Button to="/problems"><Code2 size={16} aria-hidden="true" /> Browse problems</Button>}
        <Button variant="ghost" to="/algorithms">All algorithms</Button>
      </div>
    </>
  );
}

export function AlgorithmPage() {
  const { slug } = useParams();
  const q = useAlgorithm(slug);
  if (q.data && q.data.slug !== slug) return <LessonPending slug={slug} />;
  return (
    <Query q={q}>
      {(a) => (
        <>
          <PageHeader crumbs={[['Library', '/library'], ['Algorithms', '/algorithms'], [a.name]]} title={a.name} lead={a.summary} actions={<Button to="/problems"><Code2 size={16} aria-hidden="true" /> Practise ({a.practice.length})</Button>} />
          <div className="mb-6 flex flex-wrap gap-1.5"><Tag tone="accent">{a.category}</Tag><Tag className="font-mono">{a.time} time</Tag><Tag className="font-mono">{a.space} space</Tag></div>
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex flex-col gap-4">
              <Card><CardHead title="Plain explanation" /><p className="m-0 text-muted">{a.explanation}</p></Card>
              <Card><CardHead title="Visual walk-through"><span className="text-[13px] text-muted">Find {a.walk.target}</span></CardHead><Walkthrough walk={a.walk} /></Card>
              <Card><CardHead title="Thought process" />{a.thinking.map((t, i) => <Accordion key={t.title} defaultOpen={i === 0} summary={t.title}>{t.text}</Accordion>)}</Card>
              <Card>
                <CardHead title="Complexity and trade-offs" />
                <Table compact head={['Approach', 'Time', 'Space', 'Use when']}>
                  {a.tradeoffs.map(([n, t, s, u]) => <tr key={n}><td>{n}</td><td className="font-mono">{t}</td><td className="font-mono">{s}</td><td>{u}</td></tr>)}
                </Table>
              </Card>
              <Card>
                <CardHead title="Common mistakes" />
                <ul className="m-0 space-y-2.5 p-0">{a.mistakes.map((m) => <li key={m} className="flex gap-2.5"><X size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" /><span><RichText text={m} /></span></li>)}</ul>
              </Card>
            </div>
            <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
              <Card>
                <CardHead as="h3" title="Linked practice" />
                <List>{a.practice.map(([id, n, d]) => <div key={id} className="flex w-full items-center gap-3"><Link className="grow font-semibold" to={`/problems/${id}`}>{n}</Link><DiffTag difficulty={d} /></div>)}</List>
              </Card>
              <Card variant="feature"><CardHead as="h3" title="Concept video" sub="Why halving works, in 6 minutes." /><Button variant="soft" block to="/videos/binary-search"><Play size={15} aria-hidden="true" /> Watch</Button></Card>
            </aside>
          </div>
        </>
      )}
    </Query>
  );
}
