import { Link, useSearchParams } from 'react-router';
import { Bug, History, NotebookPen, Bookmark, Pencil, RefreshCw, Target } from 'lucide-react';
import { useRevision, useTopics } from '@/api/hooks';
import { Button, Card, CardHead, EmptyState, LabeledProgress, List, PageHeader, Query, Stat, Table, Tabs, Tag } from '@/components/ui';
import { HEALTH_LABEL } from '@/config';
import { USE_MOCKS } from '@/api/client';
import { VoiceNotesByProblem } from '@/features/attempts';

const Jump = ({ tab, children }) => <Link to={`?tab=${tab}`} replace className="block text-inherit no-underline">{children}</Link>;

export function RevisePage() {
  const q = useRevision();
  const topics = useTopics();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'queue';
  const first = q.data?.queue[0];
  const due = q.data?.queue.filter((x) => x.due === 'today').length ?? 0;
  // topics you have worked on, weakest first
  const weakest = (topics.data ?? []).filter((t) => t.solved > 0 || t.health === 'weak').sort((a, b) => a.rating - b.rating);
  return (
    <>
      <PageHeader
        crumbs={[['Today', '/today'], ['Revise']]}
        title="Revise"
        lead="Problems you failed or solved below Tier 3 come back after about 3, 7 and 21 days. Revision is optional and never forced into your daily question."
        actions={first && <Button to={`/solve/${first.problemId}`}><RefreshCw size={16} aria-hidden="true" /> {due ? `Revise ${due} due now` : 'Revise the next one early'}</Button>}
      />
      <Query q={q}>
        {(r) => {
          const totalFails = r.failures.reduce((s, f) => s + f.count, 0);
          return (
            <>
              <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card pad="sm"><Jump tab="queue"><Stat label="Due today" value={r.queue.filter((x) => x.due === 'today').length} /></Jump></Card>
                <Card pad="sm"><Jump tab="queue"><Stat label="In the queue" value={r.queue.length} /></Jump></Card>
                <Card pad="sm"><Jump tab="notes"><Stat label="Notes" value={r.notes.length} /></Jump></Card>
                <Card pad="sm"><Jump tab="mistakes"><Stat label="Mistakes logged" value={totalFails} /></Jump></Card>
              </div>
              {!USE_MOCKS && <p className="mb-4 text-[13px] text-muted">Built from your submissions and notes. A problem comes back after 3, 7 and then 21 days until you clear all three tiers.</p>}
              <Tabs
                label="Revision sections"
                value={tab}
                onChange={(t) => setParams({ tab: t }, { replace: true })}
                tabs={[
                  {
                    id: 'queue', label: 'Queue', icon: History, content: r.queue.length === 0 ? (
                      <EmptyState icon={History} title="Nothing to revise" action={<Button size="sm" to="/problems">Solve a problem</Button>}><p className="m-0 mt-1 text-[13px]">A problem lands here when you submit it without clearing all three tiers.</p></EmptyState>
                    ) : (
                      <Table head={['Problem', 'Topic', 'Last result', 'Due', 'Interval', ['', 'right']]} caption="Revision queue" className="table-stack">
                        {r.queue.map((x) => (
                          <tr key={x.problemId}>
                            <td><Link className="font-semibold text-fg no-underline hover:underline" to={`/problems/${x.problemId}`}>{x.title}</Link></td>
                            <td>{x.topic || '—'}</td><td>{x.last}</td>
                            <td><Tag tone={x.due === 'today' ? 'warn' : 'default'}>{x.due === 'today' ? 'Due today' : x.due}</Tag></td>
                            <td className="text-muted max-sm:hidden">{x.interval} days</td>
                            <td className="text-right"><Button size="sm" variant="soft" to={`/problems/${x.problemId}`}>Revise</Button></td>
                          </tr>
                        ))}
                      </Table>
                    ),
                  },
                  {
                    id: 'mistakes', label: 'Mistake journal', icon: Bug, content: r.mistakes.length === 0 ? (
                      <EmptyState icon={Bug} title="No mistakes logged yet"><p className="m-0 mt-1 text-[13px]">Every submission that misses a tier is kept here with the reason.</p></EmptyState>
                    ) : (
                      <Card>
                        <p className="text-[13px] text-muted">Built automatically from failed submissions. Each entry feeds the revision queue.</p>
                        <List>
                          {r.mistakes.map((m, i) => (
                            <Link key={m.at ?? i} to={`/solve/${m.problemId}`} className="group flex w-full items-center gap-3 text-fg no-underline">
                              <span className="grid size-[42px] shrink-0 place-items-center rounded-[13px] bg-fill-2 text-accent-text"><Bug size={16} aria-hidden="true" /></span>
                              <span className="min-w-0 grow"><b className="group-hover:underline">{m.text}</b><span className="block text-[13px] text-muted">{m.problem} · <span className="text-danger">{m.kind}</span> · {m.when}</span></span>
                            </Link>
                          ))}
                        </List>
                      </Card>
                    ),
                  },
                  {
                    id: 'notes', label: 'Notes and revisit list', icon: NotebookPen, content: <>{r.notes.length === 0 ? (
                      <EmptyState icon={NotebookPen} title="No notes yet"><p className="m-0 mt-1 text-[13px]">Notes you write beside a problem show up here.</p></EmptyState>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-3">
                        {r.notes.map((n) => (
                          <Card key={n.problemId} pad="sm">
                            <div className="flex items-center justify-between gap-2"><b>{n.title}</b>{n.topic && <Tag>{n.topic}</Tag>}</div>
                            <p className="mt-2 mb-0 line-clamp-4 text-[13px] whitespace-pre-line text-muted">{n.text}</p>
                            <div className="mt-3 flex gap-4">
                              <Link to={`/solve/${n.problemId}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold no-underline"><Pencil size={14} aria-hidden="true" /> Edit</Link>
                              <Link to={`/problems/${n.problemId}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold no-underline"><Bookmark size={14} aria-hidden="true" /> Revisit</Link>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}<VoiceNotesByProblem /></>,
                  },
                  {
                    id: 'weak', label: 'Weakness dashboard', icon: Target, content: (
                      <div className="grid gap-4 lg:grid-cols-2">
                        <Card>
                          <CardHead as="h3" title="Topic health" />
                          {weakest.length === 0 && <p className="m-0 text-[13px] text-muted">Solve a few problems and your weakest topics show up here.</p>}
                          {weakest.slice(0, 9).map((t) => (
                            <LabeledProgress key={t.slug} label={t.name} valueText={`${HEALTH_LABEL[t.health]} · ${t.rating}`} value={Math.max(0.04, (t.rating - 700) / 1000)} tone={t.health} />
                          ))}
                        </Card>
                        <div className="flex flex-col gap-4">
                          <Card>
                            <CardHead as="h3" title="Most common failure type" />
                            {r.failures.length === 0 && <p className="m-0 text-[13px] text-muted">No failed submissions logged.</p>}
                            {r.failures.map((f, i) => <LabeledProgress key={f.kind} label={f.kind} valueText={f.count} value={f.count / totalFails} tone={i === 0 ? 'weak' : 'none'} />)}
                          </Card>
                          <Card variant="feature">
                            <CardHead as="h3" title="What to do next" />
                            <ol className="m-0 space-y-1 pl-5 text-[14px]">
                              {first && <li>Revise <Link to={`/solve/${first.problemId}`}>{first.title}</Link>, the first in your queue.</li>}
                              {weakest[0] && <li>Practise <Link to={`/problems?q=${encodeURIComponent(weakest[0].name)}`}>{weakest[0].name}</Link>, your lowest rated topic.</li>}
                              <li>Take <Link to="/today">today’s question</Link> to keep the streak.</li>
                            </ol>
                          </Card>
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            </>
          );
        }}
      </Query>
    </>
  );
}
