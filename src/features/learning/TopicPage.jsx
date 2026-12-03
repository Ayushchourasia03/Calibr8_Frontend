import { Link, useParams } from 'react-router';
import { ArrowRight, Award, Check, ChevronRight, Video } from 'lucide-react';
import { useProblems, useTopics } from '@/api/hooks';
import { LEVEL_LABEL } from '@/config';
import { cn } from '@/lib/utils';
import { StatusIcon } from '@/features/problems';
import { Button, Card, CardHead, DiffTag, List, PageHeader, PageSkeleton, SectionHead, Status, Table, Tag } from '@/components/ui';

const CHAIN = [
  ['Fixed-size window', 'done', 'Max sum of k readings'],
  ['Variable-size window', 'done', 'Shortest stretch above a target'],
  ['Window with a hash map', 'done', 'Longest stretch with at most two kinds'],
  ['Window with a monotonic deque', 'current', 'Longest Calm Window'],
  ['Window on strings', 'next', 'Smallest window containing all letters'],
];
const DAY = 12;

export function TopicPage() {
  const { topic: slug } = useParams();
  const topics = useTopics();
  const t = topics.data?.find((x) => x.slug === slug) ?? topics.data?.[3];
  const problems = useProblems({ topic: t?.name });
  if (!t) return <PageSkeleton />;
  const list = problems.data?.items ?? [];
  return (
    <>
      <PageHeader
        crumbs={[['Library', '/library'], ['Coding', '/library'], [t.name]]}
        title={t.name}
        lead="Ranges that move across an array or string. Each problem adds one new idea to the last."
        actions={<><Button variant="ghost" to="/videos/monotonic-deque"><Video size={16} aria-hidden="true" /> Concept video</Button><Button to="/problems/longest-calm-window">Continue day {DAY} <ArrowRight size={16} aria-hidden="true" /></Button></>}
      />
      <div className="mb-6 flex flex-wrap items-center gap-2"><Status health={t.health} /><Tag tone={t.level}>Your level: {LEVEL_LABEL[t.level]}</Tag><Tag>Rating {t.rating}</Tag><Tag>{t.solved} solved</Tag></div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="30-day challenge" sub={`Walk the whole concept chain. Finish for the ${t.name} badge.`}><Tag tone="accent">Day {DAY} of 30</Tag></CardHead>
            <ol className="m-0 grid list-none grid-cols-10 gap-2 p-0 max-md:grid-cols-6">
              {Array.from({ length: 30 }, (_, i) => {
                const d = i + 1;
                const state = d < DAY ? 'done' : d === DAY ? 'current' : 'locked';
                const cls = cn(
                  'grid aspect-square place-items-center rounded-[12px] border font-mono text-[13px] font-bold no-underline',
                  state === 'done' && 'border-0 bg-grad text-white shadow-btn',
                  state === 'current' && 'border-2 border-accent text-fg',
                  state === 'locked' && 'border-line bg-card-2 text-muted opacity-50',
                  d === 30 && 'border-0 bg-[conic-gradient(#f59e0b,#fb7185,#8b5cf6,#f59e0b)] text-white opacity-100',
                );
                return (
                  <li key={d}>
                    {state === 'locked' ? (
                      <span className={cls} aria-label={`Day ${d}${d === 30 ? ', finishing badge' : ', locked'}`}>{d === 30 ? <Award size={15} aria-hidden="true" /> : d}</span>
                    ) : (
                      <Link to="/problems/longest-calm-window" className={cls} aria-label={`Day ${d}, ${state === 'done' ? 'done' : 'today'}`}>{d}</Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>
          <section aria-labelledby="pl-t">
            <SectionHead id="pl-t" title="Problems in this topic"><Link to={`/problems?topic=${encodeURIComponent(t.name)}`} className="inline-flex items-center gap-1">All <ChevronRight size={14} aria-hidden="true" /></Link></SectionHead>
            <Table head={[<span key="s" className="sr-only">Status</span>, 'Title', 'Difficulty', ['Points', 'right']]}>
              {list.map((p) => (
                <tr key={p.id}><td className="w-10"><StatusIcon status={p.status} /></td><td><Link className="font-semibold text-fg no-underline hover:underline" to={`/problems/${p.id}`}>{p.title}</Link></td><td><DiffTag difficulty={p.difficulty} /></td><td className="text-right">{p.points}</td></tr>
              ))}
            </Table>
          </section>
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
          <Card>
            <CardHead as="h3" title="Concept chain" />
            <ol className="m-0 list-none p-0">
              {CHAIN.map(([name, state, eg], i) => (
                <li key={name} className="relative m-0 flex gap-3.5 pb-4.5 before:absolute before:top-8 before:bottom-0 before:left-[15px] before:w-0.5 before:bg-line-strong last:before:hidden" aria-current={state === 'current' ? 'step' : undefined}>
                  <span className={cn('z-1 grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold', state === 'done' && 'bg-success text-[#04140c]', state === 'current' && 'bg-grad text-white shadow-btn', state === 'next' && 'border border-line-strong bg-card-2 text-muted')}>
                    {state === 'done' ? <Check size={14} aria-hidden="true" /> : i + 1}
                  </span>
                  <div><b>{name}</b><div className="text-[13px] text-muted">{eg}</div>{state === 'current' && <Button size="sm" className="mt-2" to="/problems/longest-calm-window">Continue</Button>}</div>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardHead as="h3" title="Sample set"><Tag tone="ok">Unlocked</Tag></CardHead>
            <List>
              {[['easy', 'Max Sum Readings', 1], ['easy', 'Window Average', 1], ['medium', 'Two Kinds Basket', 1], ['medium', 'Longest Calm Window', 1], ['hard', 'Calm Window II', 0], ['hard', 'All Letters Window', 0]].map(([l, n, d]) => (
                <div key={n} className="flex w-full items-center gap-3"><DiffTag difficulty={l} /><span className="grow">{n}</span>{d ? <Tag tone="ok"><Check size={12} aria-hidden="true" /> Done</Tag> : <Button size="sm" variant="soft" to="/problems/calm-window-ii">Try</Button>}</div>
              ))}
            </List>
            <p className="mt-2 mb-0 text-xs text-muted">An attempt counts only after real time and a real submission. A failed sample never lowers your rating.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
