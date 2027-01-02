import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BookOpen, Code2, Info, Video, X } from 'lucide-react';
import { useAlgorithm, useAlgorithms, useAllProblems } from '@/api/hooks';
import { problemsInTopic } from '@/lib/topics';
import { cn } from '@/lib/utils';
import { problemHref } from '@/features/problems';
import { Reader } from '@/components/layout/Reader';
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
                gone ? 'bg-fill-2 text-muted opacity-25' : hit ? 'bg-success text-on-success' : mid ? 'bg-accent-3 text-white ring-3 ring-accent-3/35' : j === s.lo || j === s.hi ? 'bg-accent text-white' : 'bg-fill-2 text-muted')}>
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

/** Problems from the bank that use this idea, unsolved and easiest first. */
function usePractice(topic) {
  const all = useAllProblems().data?.items;
  const order = { easy: 0, medium: 1, hard: 2 };
  const rows = topic ? problemsInTopic(topic, all) : [];
  return { total: rows.length, list: [...rows].sort((a, b) => (a.status === 'solved') - (b.status === 'solved') || order[a.difficulty] - order[b.difficulty]).slice(0, 5) };
}

function PracticeCard({ practice, topic }) {
  return (
    <Card>
      <CardHead as="h3" title="Practise this" />
      {practice.list.length ? (
        <List>{practice.list.map((p) => <div key={p.id} className="flex w-full items-center gap-3"><Link className="grow font-semibold" to={problemHref(p)}>{p.title}</Link><DiffTag difficulty={p.difficulty} /></div>)}</List>
      ) : <p className="m-0 text-[13px] text-muted">Problems for this are being added.</p>}
      <Button variant="link" className="mt-3" to={`/library/${topic}`}>See the whole topic</Button>
    </Card>
  );
}

/** An algorithm whose lesson is not written yet: say so, and offer what does exist. */
function LessonSoon({ a, practice }) {
  return (
    <div className="grid items-start gap-4 @min-[860px]:grid-cols-[minmax(0,1fr)_300px]">
      <Card>
        <CardHead title="This lesson is being written" />
        <p className="text-muted">It will have a plain explanation, a step-by-step visual, the thought process, trade-offs and common mistakes, like the one for binary search.</p>
        <p className="text-muted">Until then, the problems beside this use the idea, easiest first.</p>
        <div className="mt-4 flex flex-wrap gap-2"><Button to="/algorithms/binary-search"><BookOpen size={16} aria-hidden="true" /> See a finished lesson</Button><Button variant="ghost" to="/algorithms">All algorithms</Button></div>
      </Card>
      <PracticeCard practice={practice} topic={a.topic} />
    </div>
  );
}

export function AlgorithmPage() {
  const { slug } = useParams();
  const q = useAlgorithm(slug);
  const practice = usePractice(q.data?.topic);
  const list = useAlgorithms().data;
  const groups = useMemo(() => Object.entries(list ?? {}).map(([title, items]) => ({
    id: title, title, items: items.map(([s, label, , ready]) => ({ slug: s, to: `/algorithms/${s}`, label, note: ready ? 'Ready' : undefined })),
  })), [list]);
  return (
    <Reader title="Algorithms" groups={groups} current={slug} end={{ to: '/library', label: 'Back to the library' }}>
      <Query q={q}>
        {(a) => (
          <>
            <PageHeader crumbs={[['Library', '/library'], ['Algorithms', '/algorithms'], [a.name]]} title={a.name} lead={a.summary} actions={practice.total > 0 && <Button to={`/library/${a.topic}?view=practice`}><Code2 size={16} aria-hidden="true" /> Practise ({practice.total})</Button>} />
            <div className="mb-6 flex flex-wrap gap-1.5"><Tag tone="accent">{a.category}</Tag><Tag className="font-mono">{a.time} time</Tag>{a.space && <Tag className="font-mono">{a.space} space</Tag>}</div>
            {a.soon ? <LessonSoon a={a} practice={practice} /> : <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-[860px]:grid-cols-[minmax(0,1fr)_300px]">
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
                <PracticeCard practice={practice} topic={a.topic} />
                <Card variant="feature"><CardHead as="h3" title="Concept video" sub="Why halving works, in about 6 minutes." /><Tag><Video size={13} aria-hidden="true" /> Coming soon</Tag></Card>
              </aside>
            </div>}
          </>
        )}
      </Query>
    </Reader>
  );
}
