import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { Check, Clock, Coins, Flame, Gem, Share2, ShieldCheck, X, Zap } from 'lucide-react';
import { useProblem, useProblems, useReflection, useReview, useSubmission } from '@/api/hooks';
import { attemptLog } from '@/lib/localData';
import { ApproachPanel } from './Approach';
import { useApproachDraft } from './useApproachDraft';
import { QuickCheck } from './QuickCheck';
import { useNextProblem } from './useNextProblem';
import { cn } from '@/lib/utils';
import { Accordion, Banner, Button, Card, CardHead, DiffTag, ErrorState, Input, List, PageHeader, PageSkeleton, Ring, Tag, TierLadder, useToast } from '@/components/ui';

/** The explanation and the AI review of this submission. */
function ApproachCard({ problemId, sub, review, draftId }) {
  const strict = sub.mode === 'strict';
  const [text, setText] = useApproachDraft(draftId);
  return (
    <Card id="approach">
      <CardHead title={strict ? 'Your approach and the AI code check' : 'Explain your approach'} sub={strict ? 'How well you explained your solution, and how likely the code is to be written by an AI.' : 'Companies now ask for this during the test. Write it in your own words and the AI scores it.'} />
      <ApproachPanel key={problemId} submissionId={sub.id} review={review} text={text} onText={setText} strict={strict} note="An AI service reads your code, this text and the question. Your name and email are not sent." />
    </Card>
  );
}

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
  // the submission id is in the address, so a result can be reloaded, bookmarked or opened from history
  const [params] = useSearchParams();
  const latestId = params.get('s') || state?.submission?.id || attemptLog.list(problemId)[0]?.id;
  const subQ = useSubmission(latestId, state?.submission?.id === latestId ? state?.submission : undefined);
  const sub = subQ.data;
  const draftId = sub?.mode === 'strict' ? `strict.${problemId}` : problemId;
  const review = useReview(sub?.id, draftId);
  const similar = useProblems({ topic: p?.topic.name, page: 1, limit: 4 }, { enabled: !!p }).data?.items?.filter((x) => x.id !== problemId).slice(0, 3) ?? [];
  const reflection = useReflection();
  const toast = useToast();
  const [idea, setIdea] = useState('');
  const next = useNextProblem(p, sub?.verdict === 'accepted');
  const [checking, setChecking] = useState(false);
  const [released, setReleased] = useState(false);
  if (!latestId) {
    return (
      <>
        <PageHeader crumbs={[['Problems', '/problems'], ['Result']]} title="No result yet" />
        <Card><p className="m-0 text-muted">Submit a solution first. Your verdict appears here.</p><Button className="mt-4" to={`/solve/${problemId}`}>Open the editor</Button></Card>
      </>
    );
  }
  if (subQ.isError) return <ErrorState error={subQ.error} onRetry={subQ.refetch} />;
  if (!p || !sub) return <PageSkeleton />;

  const accepted = sub.verdict === 'accepted';
  const stats = sub.stats;
  const pending = sub.integrity === 'pending' && !released;
  const rungs = [1, 2, 3].map((t) => ({ tier: t, note: ['Brute force', 'Better', 'Optimal'][t - 1], points: t <= sub.tier ? '✓' : '—', reached: t <= sub.tier }));

  return (
    <>
      <PageHeader crumbs={[['Problems', '/problems'], [p.title, `/problems/${problemId}`], ['Result']]} title={accepted ? 'Accepted' : sub.verdictLabel} />
      <Card variant="feature" className="mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <Ring value={sub.tier / 3} size={110}>{Math.round((sub.tier / 3) * 100)}%<small className="block text-[10px] font-semibold text-muted">Tier {sub.tier}</small></Ring>
          <div className="min-w-[220px] grow">
            <span className="flex flex-wrap gap-1.5"><Tag tone={accepted ? 'ok' : 'warn'}>{accepted ? <><Check size={13} aria-hidden="true" /> Accepted</> : sub.verdictLabel}</Tag>{review.data?.verified && <Tag tone="ok"><ShieldCheck size={13} aria-hidden="true" /> Verified strict solve</Tag>}</span>
            <p className="mt-1 mb-0 font-display text-[34px] font-bold tracking-tight">
              {sub.points ? `+${sub.points} points` : accepted && sub.alreadySolved ? 'Solved again' : '+0 points'}
            </p>
            <p className="m-0 text-muted">
              {sub.mode === 'strict' ? 'Strict mode' : 'Relaxed mode'}{sub.totalCount ? ` · ${sub.passedCount ?? 0} of ${sub.totalCount} tests passed` : ''}
              {accepted && sub.alreadySolved && ' · points are only given for the first solve'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sub.coins > 0 && <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Coins size={15} className="text-accent-text" aria-hidden="true" /><b>+{sub.coins} coins</b></span>}
            {stats && <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Gem size={15} className="text-accent-text" aria-hidden="true" /><b>Rating {stats.rating}</b></span>}
            {stats && <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Flame size={15} className="animate-flame text-streak" aria-hidden="true" /><b>{stats.streak}</b></span>}
          </div>
        </div>
        {pending && (
          <Banner tone="warn" icon={Clock} className="mt-4">
            <span className="flex flex-wrap items-center gap-3"><span className="grow">Your strict bonus is waiting for a one-minute quick check.</span><Button size="sm" onClick={() => setChecking(true)}>Take the quick check</Button></span>
          </Banner>
        )}
        {released && <Banner tone="success" className="mt-4">Quick check passed. Your strict bonus is released.</Banner>}
        {checking && <QuickCheck attemptId={state?.attemptId ?? `strict:${problemId}`} code={attemptLog.list(problemId).find((a) => a.id === sub.id)?.code ?? ''} onSkip={() => setChecking(false)} onPassed={() => { setChecking(false); setReleased(true); }} />}
        {sub.dailyReward?.granted && <Banner tone="success" className="mt-4">This was today's daily problem: +{sub.dailyReward.coins} coins and your streak moved up.</Banner>}
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHead title="Tiers" sub="Each tier uses bigger tests. A tier counts only when every test in it passes." />
            <TierLadder rungs={rungs} />
            <div className="mt-4 rounded-md border border-line bg-code px-4 py-3 font-mono text-[13px] leading-loose text-code-fg">
              {sub.totalCount ? `tests ${sub.passedCount ?? 0}/${sub.totalCount} · ` : ''}slowest {sub.time ?? '—'} · memory {sub.memoryKb ? `${Math.round(sub.memoryKb / 1024)} MB` : '—'}
              {sub.failure?.message && <><br /><span className="text-muted">{sub.failure.message}</span></>}
            </div>
          </Card>

          {sub.complexity && (
            <Card>
              <CardHead title="Complexity" sub="Estimated by the judge from your code." />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-line bg-card-2 p-4"><span className="text-[13px] text-muted">Time</span><b className="block font-mono text-2xl">{sub.complexity.time?.bestEstimate ?? '—'}</b><span className="text-xs text-subtle">{sub.complexity.time?.confidence} confidence</span></div>
                <div className="rounded-md border border-line bg-card-2 p-4"><span className="text-[13px] text-muted">Space</span><b className="block font-mono text-2xl">{sub.complexity.space?.bestEstimate ?? '—'}</b><span className="text-xs text-subtle">{sub.complexity.space?.confidence} confidence</span></div>
              </div>
            </Card>
          )}

          <ApproachCard key={`${sub.id}.${draftId}`} problemId={problemId} sub={sub} review={review} draftId={draftId} />

          <Card aria-labelledby="rf-t">
            <CardHead title="What was the key idea?" sub="One line. It is saved with your notes for this problem." />
            <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); await reflection.mutateAsync({ attemptId: `relaxed:${problemId}`, text: idea }); toast('Saved on this device'); }}>
              <label htmlFor="rf" className="sr-only">Key idea</label>
              <Input id="rf" className="min-w-[240px] flex-1" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="e.g. Sort first, then move two pointers inwards" maxLength={200} />
              <Button type="submit" disabled={!idea.trim()} loading={reflection.isPending}>Save</Button>
            </form>
          </Card>

          {p.explanation.length > 0 && (
            <Card>
              <CardHead title="Solution explanation" sub="From brute force to optimal, with the thought process in between." />
              {p.explanation.map((e, i) => (
                <Accordion key={e.tier} defaultOpen={i === 0} summary={<><Tag tone={e.tier === 3 ? 'ok' : 'default'}>Tier {e.tier}</Tag> {e.title} · {e.complexity}</>}>{e.text}</Accordion>
              ))}
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
          {similar.length > 0 && (
            <Card>
              <CardHead as="h3" title={`More ${p.topic.name}`} />
              <List>
                {similar.map((x) => (
                  <div key={x.id} className="flex w-full items-center gap-3"><div className="grow"><Link className="font-semibold" to={`/problems/${x.id}`}>{x.title}</Link><div className="text-[13px] text-muted">{x.topic}</div></div><DiffTag difficulty={x.difficulty} /></div>
                ))}
              </List>
            </Card>
          )}
          <Card variant="feature">
            <CardHead as="h3" title="Keep going" sub={accepted ? 'Pick the next problem while you are warm.' : 'Fix it and submit again. Only your best result counts.'} />
            {accepted ? <Button block to={next ? `/solve/${next.id}` : '/problems'}><Zap size={16} aria-hidden="true" /> <span className="truncate">{next ? `Next: ${next.title}` : 'Pick another problem'}</span></Button> : <Button block to={`/solve/${problemId}`}>Back to the editor</Button>}
            <Button block variant="ghost" className="mt-2" to="/today">Back to today</Button>
          </Card>
          <Card>
            <CardHead as="h3" title="Share this solve" sub="Your card shows your score, rating and solved count." />
            <Button block variant="soft" to="/profile#share"><Share2 size={16} aria-hidden="true" /> Create card</Button>
          </Card>
        </aside>
      </div>
    </>
  );
}
