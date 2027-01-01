import { Fragment } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Bug, History, NotebookPen, Bookmark, Pencil, RefreshCw, Target } from 'lucide-react';
import { useRevision, useTopics } from '@/api/hooks';
import { Button, Card, CardHead, LabeledProgress, List, PageHeader, Query, Stat, Table, Tabs, Tag } from '@/components/ui';
import { HEALTH_LABEL } from '@/config';

export function RevisePage() {
  const q = useRevision();
  const topics = useTopics();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'queue';
  return (
    <>
      <PageHeader
        crumbs={[['Today', '/today'], ['Revise']]}
        title="Revise"
        lead="Problems you failed or solved below Tier 3 come back after about 3, 7 and 21 days. Revision is optional and never forced into your daily question."
        actions={<Button to="/problems/bracket-relay"><RefreshCw size={16} aria-hidden="true" /> Start revision</Button>}
      />
      <Query q={q}>
        {(r) => {
          const totalFails = r.failures.reduce((s, f) => s + f.count, 0);
          return (
            <>
              <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card pad="sm"><Stat label="Due today" value={r.queue.filter((x) => x.due === 'today').length} /></Card>
                <Card pad="sm"><Stat label="This week" value={r.queue.length} /></Card>
                <Card pad="sm"><Stat label="Notes" value={r.notes.length} /></Card>
                <Card pad="sm"><Stat label="Mistakes logged" value={totalFails} /></Card>
              </div>
              <Tabs
                label="Revision sections"
                value={tab}
                onChange={(t) => setParams({ tab: t }, { replace: true })}
                tabs={[
                  {
                    id: 'queue', label: 'Queue', icon: History, content: (
                      <Table head={['Problem', 'Topic', 'Last result', 'Due', 'Interval', ['', 'right']]} caption="Revision queue" className="table-stack">
                        {r.queue.map((x) => (
                          <tr key={x.problemId}>
                            <td><Link className="font-semibold text-fg no-underline hover:underline" to={`/problems/${x.problemId}`}>{x.title}</Link></td>
                            <td>{x.topic}</td><td>{x.last}</td>
                            <td><Tag tone={x.due === 'today' ? 'warn' : 'default'}>{x.due === 'today' ? 'Due today' : x.due}</Tag></td>
                            <td className="text-muted max-sm:hidden">{x.interval} days</td>
                            <td className="text-right"><Button size="sm" variant="soft" to={`/problems/${x.problemId}`}>Revise</Button></td>
                          </tr>
                        ))}
                      </Table>
                    ),
                  },
                  {
                    id: 'mistakes', label: 'Mistake journal', icon: Bug, content: (
                      <Card>
                        <p className="text-[13px] text-muted">Built automatically from failed submissions. Each entry feeds the revision queue.</p>
                        <List>
                          {r.mistakes.map((m) => (<Fragment key={m.text}>
                            <span className="grid size-[42px] place-items-center rounded-[13px] bg-fill-2 text-accent-text"><Bug size={16} aria-hidden="true" /></span>
                            <div className="min-w-0 grow"><b>{m.text}</b><div className="text-[13px] text-muted">{m.problem} · <span className="text-danger">{m.kind}</span> · {m.when}</div></div>
                          </Fragment>))}
                        </List>
                      </Card>
                    ),
                  },
                  {
                    id: 'notes', label: 'Notes and revisit list', icon: NotebookPen, content: (
                      <div className="grid gap-4 md:grid-cols-3">
                        {r.notes.map((n) => (
                          <Card key={n.problemId} pad="sm">
                            <div className="flex items-center justify-between gap-2"><b>{n.title}</b><Tag>{n.topic}</Tag></div>
                            <p className="mt-2 mb-0 text-[13px] text-muted">{n.text}</p>
                            <div className="mt-3 flex gap-4">
                              <Link to={`/solve/${n.problemId}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold no-underline"><Pencil size={14} aria-hidden="true" /> Edit</Link>
                              <Link to={`/problems/${n.problemId}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold no-underline"><Bookmark size={14} aria-hidden="true" /> Revisit</Link>
                            </div>
                          </Card>
                        ))}
                      </div>
                    ),
                  },
                  {
                    id: 'weak', label: 'Weakness dashboard', icon: Target, content: (
                      <div className="grid gap-4 lg:grid-cols-2">
                        <Card>
                          <CardHead as="h3" title="Topic health" />
                          {topics.data?.slice(0, 9).map((t) => (
                            <LabeledProgress key={t.slug} label={t.name} valueText={`${HEALTH_LABEL[t.health]} · ${t.rating}`} value={Math.max(0.04, (t.rating - 700) / 1000)} tone={t.health} />
                          ))}
                        </Card>
                        <div className="flex flex-col gap-4">
                          <Card>
                            <CardHead as="h3" title="Most common failure type" />
                            {r.failures.map((f) => <LabeledProgress key={f.kind} label={f.kind} valueText={f.count} value={f.count / totalFails} tone="weak" />)}
                          </Card>
                          <Card variant="feature">
                            <CardHead as="h3" title="What to do next" />
                            <ol className="m-0 space-y-1 pl-5 text-[14px]">
                              <li>Watch <Link to="/videos/monotonic-deque">Monotonic deque</Link> (7 min).</li>
                              <li>Revise <b>Twin Ledger Sum</b>: think “one pass with a map”.</li>
                              <li>Take the Recursion sample set to calibrate it.</li>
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
