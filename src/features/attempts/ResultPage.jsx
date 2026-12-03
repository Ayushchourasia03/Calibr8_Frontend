import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { AlertTriangle, Check, Coins, Flame, Gem, Share2, X, Zap } from 'lucide-react';
import { useProblem, useReflection, useSubmission } from '@/api/hooks';
import { endpoints } from '@/api/endpoints';
import { creditForImprovement } from '@/lib/scoring';
import { cn } from '@/lib/utils';
import { Accordion, Banner, Button, Card, CardHead, DiffTag, Input, List, PageHeader, PageSkeleton, Ring, Tag, TierLadder, Verified, useToast } from '@/components/ui';

/** One graded multiple-choice question with instant feedback. */
export function GradedQuestion({ name, prompt, options, answer, right, wrong, onAnswer, children }) {
  const [picked, setPicked] = useState(null);
  const correct = picked === answer;
  return (
    <fieldset className="mb-5">
      <legend className="mb-3 font-semibold">{prompt}</legend>
      {children}
      <div className={cn('grid gap-2', options.length <= 4 && 'sm:grid-cols-2')}>
        {options.map((o, i) => {
          const isPicked = picked === i;
          const state = picked == null ? null : i === answer ? 'right' : isPicked ? 'wrong' : null;
          return (
            <label
              key={o}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition has-focus-visible:outline-3 has-focus-visible:outline-accent-2',
                state === 'right' ? 'border-success bg-success-bg' : state === 'wrong' ? 'border-danger bg-danger-bg' : isPicked ? 'border-accent bg-fill-2' : 'border-line-strong bg-card-2 hover:border-accent',
              )}
            >
              <input type="radio" name={name} className="sr-only" checked={isPicked} onChange={() => { setPicked(i); onAnswer?.(i, i === answer); }} />
              <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-fill-2 font-mono text-xs font-bold text-accent-text">{String.fromCharCode(65 + i)}</span>
              {o}
            </label>
          );
        })}
      </div>
      {picked != null && (
        <Banner tone={correct ? 'success' : 'danger'} icon={correct ? Check : X} className="mt-3" role="status">
          <span className="text-[13px]">{correct ? right : wrong}</span>
        </Banner>
      )}
    </fieldset>
  );
}

export function ResultPage() {
  const { problemId } = useParams();
  const { state } = useLocation();
  const p = useProblem(problemId).data;
  const sub = useSubmission(state?.submission?.id ?? 'latest', state?.submission).data;
  const reflection = useReflection();
  const toast = useToast();
  const [idea, setIdea] = useState('');
  if (!p || !sub) return <PageSkeleton />;

  const pending = sub.integrity === 'pending';
  const credited = creditForImprovement(sub.previousBest ?? p.bestScore, sub.points);
  const rungs = [1, 2, 3].map((t) => ({ tier: t, note: sub.tests ? `${sub.tests[t - 1]} tests · ${sub.timings[t - 1]}` : undefined, points: { 1: 7.5, 2: 16, 3: 25 }[t], reached: t <= sub.tier }));

  return (
    <>
      <PageHeader crumbs={[['Problems', '/problems'], [p.title, `/problems/${problemId}`], ['Result']]} title={sub.tier === 3 ? 'Accepted' : `Tier ${sub.tier} reached`} />
      <Card variant="feature" className="mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <Ring value={sub.tier / 3} size={110}>{Math.round((sub.tier / 3) * 100)}%<small className="block text-[10px] font-semibold text-muted">Tier {sub.tier}</small></Ring>
          <div className="min-w-[220px] grow">
            <Tag tone={sub.tier === 3 ? 'ok' : 'warn'}>{sub.tier === 3 ? <><Check size={13} aria-hidden="true" /> Accepted</> : 'Partial'}</Tag>
            <p className="mt-1 mb-0 font-display text-[34px] font-bold tracking-tight">+{sub.points} points</p>
            <p className="m-0 text-muted">{sub.mode === 'strict' ? 'Strict mode' : 'Relaxed mode'}{sub.verified && <> · clean record <Verified /> verified</>}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sub.coins != null && <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Coins size={15} className="text-accent-text" aria-hidden="true" /><b>+{sub.coins}</b></span>}
            {sub.ratingDelta != null && <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Gem size={15} className="text-accent-text" aria-hidden="true" /><b>+{sub.ratingDelta} rating</b></span>}
            <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Flame size={15} className="animate-flame text-[#ff8a3d]" aria-hidden="true" /><b>13</b></span>
          </div>
        </div>
        {pending && <Banner tone="warn" icon={AlertTriangle} className="mt-4">The 1.5× bonus is held until a quick check. This is not an accusation. <Link to={`/solve/${problemId}/strict`}>Take the check</Link></Banner>}
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Tiers" />
            <TierLadder rungs={rungs} />
            <div className="mt-4 rounded-md border border-line bg-code px-4 py-3 font-mono text-[13px] leading-loose text-code-fg">
              problem_score {p.basePoints} × tier_share {({ 1: '0.30', 2: '0.65', 3: '1.00' })[sub.tier]} × {sub.mode === 'strict' ? 'strict 1.5' : 'relaxed 1.0'} − hints 0 <b className="text-accent-text">= {sub.points}</b>
              <br />
              <span className="text-muted">Previous best {sub.previousBest ?? p.bestScore} · credited now: +{credited} (only the difference)</span>
            </div>
          </Card>

          <Card aria-labelledby="rf-t">
            <CardHead title="What was the key idea?" sub="One line. It goes into your notes and your “ideas learned” counter." />
            <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); await reflection.mutateAsync({ attemptId: 'latest', text: idea }); toast('Saved to your notes'); }}>
              <label htmlFor="rf" className="sr-only">Key idea</label>
              <Input id="rf" className="min-w-[240px] flex-1" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="e.g. Two monotonic deques give the window max and min in O(1)" maxLength={200} />
              <Button type="submit" disabled={!idea.trim()} loading={reflection.isPending}>Save</Button>
            </form>
          </Card>

          <Card>
            <CardHead title="Complexity quiz"><Tag tone="accent">+3 bonus points</Tag></CardHead>
            <GradedQuestion name="cq1" prompt="Time complexity of your solution?" options={['O(n²)', 'O(n log n)', 'O(n)', 'O(k · n)']} answer={2}
              right="Right. Each index enters and leaves each deque at most once." wrong="Not quite. Count how many times each index can be pushed and popped."
              onAnswer={(_, ok) => ok && endpoints.complexityQuiz('latest', { time: 'O(n)' })} />
            <GradedQuestion name="cq2" prompt="Extra space?" options={['O(1)', 'O(n)']} answer={1} right="Right. In the worst case a deque holds every index." wrong="The deques can grow with the input." />
          </Card>

          <Card>
            <CardHead title="Solution explanation" sub="From brute force to optimal, with the thought process in between. Locked during strict attempts." />
            {p.explanation.map((e, i) => (
              <Accordion key={e.tier} defaultOpen={i === 0} summary={<><Tag tone={e.tier === 3 ? 'ok' : 'default'}>Tier {e.tier}</Tag> {e.title} · {e.complexity}</>}>{e.text}</Accordion>
            ))}
            <Accordion summary={<><AlertTriangle size={15} aria-hidden="true" /> Common mistakes</>}><ul className="m-0 pl-5">{p.mistakes.map((m) => <li key={m}>{m}</li>)}</ul></Accordion>
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
          <Card>
            <CardHead as="h3" title="Similar problems" />
            <List>
              {[['max-profit-window', 'Max Profit Window', 'Sliding window', 'medium'], ['calm-window-ii', 'Calm Window II', 'Monotonic deque', 'hard'], ['quiet-hours-merge', 'Quiet Hours Merge', 'Arrays', 'medium']].map(([id, t, topic, d]) => (
                <div key={id} className="flex w-full items-center gap-3"><div className="grow"><Link className="font-semibold" to={`/problems/${id}`}>{t}</Link><div className="text-[13px] text-muted">{topic}</div></div><DiffTag difficulty={d} /></div>
              ))}
            </List>
          </Card>
          <Card variant="feature">
            <CardHead as="h3" title="Keep going" sub="Stretch question #1 is unlocked." />
            <Button block to="/problems/calm-window-ii"><Zap size={16} aria-hidden="true" /> Next stretch</Button>
            <Button block variant="ghost" className="mt-2" to="/today">Back to today</Button>
          </Card>
          <Card>
            <CardHead as="h3" title="Share this solve" sub="Verified stats only." />
            <Button block variant="soft" to="/profile#share"><Share2 size={16} aria-hidden="true" /> Create card</Button>
          </Card>
        </aside>
      </div>
    </>
  );
}
