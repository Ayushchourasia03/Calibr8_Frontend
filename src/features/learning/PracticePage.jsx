import { useState } from 'react';
import { Bug, Check, Clock, List as ListIcon, Pencil, Puzzle, Terminal, Video } from 'lucide-react';
import { usePractice } from '@/api/hooks';
import { useCountdown } from '@/hooks';
import { duration } from '@/lib/utils';
import { GradedQuestion } from '@/features/attempts';
import { Banner, Button, Card, CardHead, CodeView, Eyebrow, Input, LabeledProgress, PageHeader, Query, Tabs, Tag } from '@/components/ui';

const TYPE = { mcq: ['Multiple choice', ListIcon], predict: ['Predict the output', Terminal], bug: ['Spot the bug', Bug], blank: ['Fill in the blank', Pencil] };

function Blank({ q, onDone }) {
  const [v, setV] = useState('');
  const [checked, setChecked] = useState(false);
  const ok = v.trim().toLowerCase() === q.answerText;
  return (
    <form onSubmit={(e) => { e.preventDefault(); setChecked(true); onDone(); }}>
      <p className="mb-3 font-semibold">{q.prompt}</p>
      <div className="flex flex-wrap gap-2"><label htmlFor={q.id} className="sr-only">Your answer</label><Input id={q.id} className="w-60" value={v} onChange={(e) => { setV(e.target.value); setChecked(false); }} /><Button type="submit" variant="ghost">Check</Button></div>
      {checked && <Banner tone={ok ? 'success' : 'danger'} className="mt-3">{ok ? q.explain : 'Not quite. Think of the A in ACID.'}</Banner>}
    </form>
  );
}

export function PracticePage() {
  const q = usePractice();
  const left = useCountdown(15 * 60);
  const [tab, setTab] = useState('q1');
  const [answered, setAnswered] = useState(new Set());
  const mark = (id) => setAnswered((s) => new Set(s).add(id));
  return (
    <>
      <PageHeader crumbs={[['Library', '/library'], ['Practice']]} title="Mixed practice" lead="CS fundamentals, aptitude and verbal use four question types. Options are shuffled for each user." actions={<Tag><Clock size={13} aria-hidden="true" /> {duration(left)}</Tag>} />
      <Query q={q}>
        {(set) => (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Tabs
              label="Questions"
              value={tab}
              onChange={setTab}
              tabs={set.map((x, i) => {
                const [label, I] = x.area === 'Quantitative' ? ['Aptitude', Puzzle] : TYPE[x.type];
                return {
                  id: x.id, label, icon: answered.has(x.id) ? Check : I,
                  content: (
                    <Card>
                      <Eyebrow>{x.area} · {i + 1} of {set.length}</Eyebrow>
                      {x.type === 'blank' ? <Blank q={x} onDone={() => mark(x.id)} /> : (
                        <GradedQuestion name={x.id} prompt={x.prompt} options={x.options} answer={x.answer} right={x.explain} wrong="Not this one. Read the question again." onAnswer={() => mark(x.id)}>
                          {x.code && <CodeView code={x.code} className="mb-3" />}
                          {x.seeded && <p className="mb-2 text-xs text-muted">Numbers are generated per user, so yours differ from your friends'.</p>}
                        </GradedQuestion>
                      )}
                    </Card>
                  ),
                };
              })}
            />
            <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
              <Card><CardHead as="h3" title="Session" /><LabeledProgress label="Answered" valueText={`${answered.size} / ${set.length}`} value={answered.size / set.length} /><p className="m-0 text-[13px] text-muted">A failed sample question never lowers your rating.</p></Card>
              <Card><CardHead as="h3" title="Lesson" sub="Short concept lesson for this set." /><Button variant="soft" block to="/videos/access-modifiers"><Video size={15} aria-hidden="true" /> Access modifiers in 4 min</Button></Card>
            </aside>
          </div>
        )}
      </Query>
    </>
  );
}
