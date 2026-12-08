import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Bookmark, BookOpen, Check, Flag, Lightbulb, Lock, Maximize, RefreshCw, Shield, Video } from 'lucide-react';
import { useMe, useOpenAttempt, useProblem, useReport } from '@/api/hooks';
import { LEVEL_LABEL } from '@/config';
import { signInPath } from '@/lib/auth';
import { USE_MOCKS } from '@/api/client';
import { hintCost } from '@/lib/scoring';
import { Banner, Button, Card, CardHead, Field, List, Modal, OptionCard, PageHeader, PickDot, Query, Tag, TextArea, TierLadder, useToast } from '@/components/ui';
import { Statement } from './Statement';
import { AskedAt } from './AskedAt';
import { useSignInGate } from '@/hooks';

const reportSchema = z.object({ reason: z.enum(['unclear', 'wrong-test', 'time-limit', 'other']), details: z.string().trim().min(10, 'Tell us a little more (10+ characters)').max(1000) });

export function ReportDialog({ problemId, onClose }) {
  const report = useReport();
  const toast = useToast();
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ resolver: zodResolver(reportSchema), defaultValues: { reason: 'unclear', details: '' } });
  const submit = handleSubmit(async (v) => {
    await report.mutateAsync({ problemId, ...v });
    toast('Thanks. Your report was sent.');
    onClose();
  });
  const reason = watch('reason');
  return (
    <Modal open onClose={onClose} title="Report a problem" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={report.isPending}>Send report</Button></>}>
      <p className="text-muted">Reports from users with a good record carry more weight. Fixed tests create a new version, so earlier scores are never changed unfairly.</p>
      <form onSubmit={submit}>
        <fieldset className="my-4 grid gap-2">
          <legend className="mb-2 text-[13px] font-semibold">What is wrong?</legend>
          {[['unclear', 'The statement is unclear'], ['wrong-test', 'A test case looks wrong'], ['time-limit', 'Time limits feel unfair for my language'], ['other', 'Something else']].map(([v, l]) => (
            <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 ${reason === v ? 'border-accent bg-fill-2' : 'border-line-strong bg-card-2'}`}>
              <input type="radio" value={v} className="size-4 accent-accent" {...register('reason')} /> {l}
            </label>
          ))}
        </fieldset>
        <Field label="Details" error={errors.details?.message}>{(a) => <TextArea {...a} placeholder="What did you expect, and what happened?" {...register('details')} />}</Field>
      </form>
    </Modal>
  );
}

export function ProblemPage() {
  const { problemId } = useParams();
  const q = useProblem(problemId);
  const open = useOpenAttempt();
  const navigate = useNavigate();
  const [mode, setMode] = useState('relaxed');
  const [reporting, setReporting] = useState(false);
  const gate = useSignInGate();
  const { data: me } = useMe();
  const loc = useLocation();

  const start = async () => {
    // Guests can open the relaxed editor and look around; Run and Submit ask them to sign in.
    if (!me && mode === 'relaxed') return navigate(`/solve/${problemId}`);
    // The mode is locked server-side the moment the attempt opens.
    const attempt = await open.mutateAsync({ problemId, mode });
    navigate(mode === 'strict' ? `/solve/${problemId}/strict` : `/solve/${problemId}`, { state: { attemptId: attempt.id } });
  };

  return (
    <Query q={q}>
      {(p) => (
        <>
          <PageHeader
            crumbs={[['Problems', '/problems'], [p.topic.name, `/library/${p.topic.slug}`], [p.title]]}
            eyebrow={p.number ? `Problem ${p.number}` : undefined}
            title={p.title}
            actions={USE_MOCKS ? <><Button variant="ghost" onClick={gate(() => setReporting(true))}><Flag size={16} aria-hidden="true" /> Report</Button><Button variant="ghost" onClick={gate(() => {})}><Bookmark size={16} aria-hidden="true" /> Save</Button></> : <Button to={`/solve/${problemId}`} variant="ghost">Open editor</Button>}
          />
          <div className="mb-6 flex flex-wrap gap-1.5">
            <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag><Tag tone="accent">{p.topic.name}</Tag>
            {p.concept && <Tag>Concept {p.concept.position} of {p.concept.of}: {p.concept.name}</Tag>}<Tag>{p.basePoints} points</Tag>
            {p.acceptance != null && <Tag>{Math.round(p.acceptance * 100)}% acceptance</Tag>}{p.solvedCount != null && <Tag>Solved by {p.solvedCount}</Tag>}
            {p.timeLimit && <Tag>{p.timeLimit / 1000}s · {p.memoryLimit} MB</Tag>}{p.version && <Tag>v{p.version}</Tag>}
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex flex-col gap-4">
              <Card><Statement blocks={p.statement} /><AskedAt key={problemId} problemId={problemId} className="mt-5 border-t border-line pt-4" /></Card>
              <Card aria-labelledby="mode-t">
                <h2 id="mode-t" className="text-xl">Choose your mode</h2>
                <fieldset className="mt-3 grid gap-4 md:grid-cols-2">
                  <legend className="sr-only">Mode</legend>
                  <OptionCard name="mode" value="relaxed" checked={mode === 'relaxed'} onChange={setMode}>
                    <span className="flex items-center justify-between"><Tag tone="accent"><Lightbulb size={13} aria-hidden="true" /> Relaxed · 1.0×</Tag><PickDot on={mode === 'relaxed'} /></span>
                    <h3 className="mt-1 text-[17px]">Learn</h3>
                    <span className="text-[13px] text-muted">Hints (from −{hintCost(p.basePoints, 1)} pts), dry run, notes and the first failing case. Paste allowed.</span>
                  </OptionCard>
                  <OptionCard name="mode" value="strict" checked={mode === 'strict'} onChange={setMode}>
                    <span className="flex items-center justify-between"><Tag tone="strict"><Shield size={13} aria-hidden="true" /> Strict · 1.5×</Tag><PickDot on={mode === 'strict'} /></span>
                    <h3 className="mt-1 text-[17px]">Prove it</h3>
                    <span className="text-[13px] text-muted">Fullscreen, no hints, no dry run, no outside paste. Only verdict and tier shown. Clean solves are verified.</span>
                  </OptionCard>
                </fieldset>
                <Banner icon={Lock} className="mt-3"><span className="text-[13px]">The mode locks when the question opens, so nobody can pick strict only for questions they already know.</span></Banner>
                {open.isError && <Banner tone="danger" className="mt-3">{open.error.message}</Banner>}
                <div className="mt-6 flex justify-end">
                  <Button size="lg" variant={mode === 'strict' ? 'danger' : 'primary'} loading={open.isPending} onClick={mode === 'strict' ? gate(start) : start}>
                    {mode === 'strict' ? <><Maximize size={18} aria-hidden="true" /> Open in strict</> : <>Open in relaxed <ArrowRight size={18} aria-hidden="true" /></>}
                  </Button>
                </div>
              </Card>
            </div>
            <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
              <Card>
                <CardHead as="h3" title="How this is judged" />
                <TierLadder rungs={[1, 2, 3].map((t) => ({ tier: t, note: ['Brute force', 'Better', 'Optimal'][t - 1], points: t === 3 ? p.basePoints : '', reached: true }))} />
                <p className="mt-3 mb-0 text-[13px] text-muted">Your code runs on three tiers of tests, each bigger than the last. Clearing all three earns {p.basePoints} points and raises your rating, on your first solve of this problem.</p>
              </Card>
              <Card>
                <CardHead as="h3" title="Your attempts" />
                {p.attempts.length ? (
                  <List>
                    {p.attempts.slice(0, 6).map((a) => (
                      <div key={a.id} className="flex w-full items-center gap-3">
                        <span className={`grid size-[22px] place-items-center rounded-full ${a.tier === 3 ? 'bg-success-bg text-success' : 'bg-warn-bg text-warn'}`}>{a.tier === 3 ? <Check size={13} aria-hidden="true" /> : <RefreshCw size={12} aria-hidden="true" />}</span>
                        <div className="grow"><b>Tier {a.tier} · {a.verdict}</b><div className="text-[13px] text-muted">{a.mode === 'strict' ? 'Strict' : 'Relaxed'} · {a.language} · {a.at ? new Date(a.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : a.when}</div></div>
                        <span className="tabular-nums">{a.points ? `+${a.points}` : ''}</span>
                      </div>
                    ))}
                  </List>
                ) : me ? <p className="m-0 text-[13px] text-muted">No attempts yet.</p> : (
                  <p className="m-0 text-[13px] text-muted"><Link to={signInPath(loc)}>Sign in</Link> to solve this and keep track of your attempts.</p>
                )}
              </Card>
              <Card>
                <CardHead as="h3" title="Before you start" />
                <Button variant="link" to={`/library/${p.topic.slug}`}><BookOpen size={15} aria-hidden="true" /> More {p.topic.name} problems</Button>
                {p.videoTopic && <><br /><Button variant="link" to={`/videos/${p.videoTopic}`} className="mt-2"><Video size={15} aria-hidden="true" /> Concept video</Button></>}
              </Card>
            </aside>
          </div>
          {reporting && <ReportDialog problemId={problemId} onClose={() => setReporting(false)} />}
        </>
      )}
    </Query>
  );
}
