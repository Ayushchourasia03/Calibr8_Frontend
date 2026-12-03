import { Link, useParams } from 'react-router';
import { ArrowRight, CalendarCheck } from 'lucide-react';
import { useCategories, useDaily, useProblems } from '@/api/hooks';
import { CODING_TOPICS } from '@/config';
import { StatusIcon } from '@/features/problems';
import { Button, Card, CardHead, DiffTag, EmptyState, PageHeader, PageSkeleton, ProgressBar, Table, Tag } from '@/components/ui';

/** One DSA topic (backend category) and its problems. */
export function TopicPage() {
  const { topic: slug } = useParams();
  const categories = useCategories();
  const known = CODING_TOPICS.find((t) => t.slug === slug);
  const cat = categories.data?.find((c) => c.slug === slug);
  const name = known?.name ?? cat?.name ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  const apiTopic = known ? known.api : cat?.name;
  const problems = useProblems({ topic: apiTopic ?? `__none__${slug}` });
  const daily = useDaily().data;
  if (categories.isPending || problems.isPending) return <PageSkeleton />;
  const list = problems.data?.items ?? [];
  const solved = list.filter((p) => p.status === 'solved').length;
  const next = list.find((p) => p.status !== 'solved');
  return (
    <>
      <PageHeader
        crumbs={[['Library', '/library'], [name]]}
        title={name}
        lead={known?.blurb ? `${known.blurb}. Every problem is judged on three tiers of tests, from brute force to optimal.` : 'Every problem is judged on three tiers of tests, from brute force to optimal.'}
        actions={next && <Button to={`/problems/${next.id}`}>Next unsolved <ArrowRight size={16} aria-hidden="true" /></Button>}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card pad="none">
          {list.length ? (
            <Table head={[<span key="s" className="sr-only">Status</span>, 'Title', 'Difficulty', ['Points', 'right']]} caption={`${name} problems`}>
              {list.map((p) => (
                <tr key={p.id}><td className="w-10"><StatusIcon status={p.status} /></td><td><Link className="font-semibold text-fg no-underline hover:underline" to={`/problems/${p.id}`}>{p.title}</Link></td><td><DiffTag difficulty={p.difficulty} /></td><td className="text-right">{p.points}</td></tr>
              ))}
            </Table>
          ) : (
            <EmptyState title="Problems for this topic are being written" action={<Button to="/problems">Browse all problems</Button>}>The {name.toLowerCase()} set is in review. Meanwhile, the full problem list has plenty to solve.</EmptyState>
          )}
        </Card>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
          <Card>
            <CardHead as="h3" title="Your progress"><Tag tone={solved === list.length && list.length ? 'ok' : 'default'}>{solved} / {list.length}</Tag></CardHead>
            <ProgressBar value={list.length ? solved / list.length : 0} label={`${name} progress`} />
            <p className="mt-3 mb-0 text-[13px] text-muted">Solved problems count only after every tier passes.</p>
          </Card>
          {daily && (
            <Card variant="feature">
              <div className="flex items-center gap-2 text-xs font-bold tracking-[0.09em] text-accent-text uppercase"><CalendarCheck size={14} aria-hidden="true" />Today's daily problem</div>
              <b className="mt-1 block">{daily.title}</b>
              <Button size="sm" className="mt-3" to={`/problems/${daily.problemId}`}>{daily.done ? 'Solved · open again' : 'Open it'}</Button>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
