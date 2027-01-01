import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { useAssessment, useSubmitAssessment } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { useInterval } from '@/hooks';
import { assessments } from '@/lib/localData';
import { cn, duration } from '@/lib/utils';
import { Banner, Button, Card, CardHead, ErrorState, Eyebrow, LeaveGuard, List, Modal, PageSkeleton, PreviewNote, Ring, Table, Tag } from '@/components/ui';
import { FocusLayout } from '@/components/layout/SiteLayout';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

const secondsLeft = (endsAt) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

/** The clock runs on real time, so a reload or a sleeping laptop never pauses it. */
function Clock({ endsAt, stopped, onEnd }) {
  const [left, setLeft] = useState(() => secondsLeft(endsAt));
  useInterval(() => setLeft(secondsLeft(endsAt)), stopped ? null : 1000);
  useEffect(() => {
    if (left === 0 && !stopped) onEnd();
  }, [left, stopped, onEnd]);
  return <span className={cn('font-mono text-lg font-bold tabular-nums', left < 300 && 'text-danger')} aria-label="Time left" role="timer">{duration(left)}</span>;
}

/** [{ name, from, to }] for the questions in this paper; to is exclusive. */
function sectionRanges(a) {
  let from = 0;
  return a.sections.map(([name, count]) => {
    const r = { name, count, from: Math.min(from, a.questions.length), to: Math.min(from + count, a.questions.length) };
    from += count;
    return r;
  });
}

const share = (score) => {
  const m = /(\d+)\s*\/\s*(\d+)/.exec(score);
  return m ? Number(m[1]) / Number(m[2]) : 1;
};

export function AssessmentPage() {
  const { trackId } = useParams();
  const q = useAssessment(trackId);
  if (q.isError) return <div className="mx-auto max-w-[640px] p-8"><ErrorState error={q.error} onRetry={q.refetch} /></div>;
  if (!q.data) return <PageSkeleton />;
  return <Paper key={trackId} trackId={trackId} a={q.data} />;
}

function Paper({ trackId, a }) {
  const submit = useSubmitAssessment();
  const [saved] = useState(() => assessments.get(trackId));
  const [startedAt] = useState(() => saved?.startedAt ?? Date.now());
  const [i, setI] = useState(Math.min(saved?.i ?? 0, a.questions.length - 1));
  const [answers, setAnswers] = useState(saved?.answers ?? {});
  const [flags, setFlags] = useState(() => new Set(saved?.flags));
  const [confirm, setConfirm] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const endsAt = startedAt + a.minutes * 60_000;
  const res = submit.data;

  useEffect(() => {
    if (!res) assessments.set(trackId, { startedAt, i, answers, flags: [...flags] });
  }, [trackId, startedAt, i, answers, flags, res]);

  const sending = useRef(false);
  const { mutateAsync } = submit;
  const finish = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      await mutateAsync({ trackId, answers });
      assessments.clear(trackId);
      setConfirm(false);
    } catch {
      /* the banner below shows why; the answers stay saved */
    } finally {
      sending.current = false;
    }
  }, [mutateAsync, trackId, answers]);
  const end = useCallback(() => {
    setTimeUp(true);
    setConfirm(false);
    void finish();
  }, [finish]);

  const cur = a.questions[i];
  const sections = sectionRanges(a);
  const at = Math.max(0, sections.findIndex((s) => i >= s.from && i < s.to));
  const open = (s) => a.questions.slice(s.from, s.to).filter((x) => answers[x.id] == null).length;
  const answered = a.questions.filter((x) => answers[x.id] != null).length;
  const weakest = res && [...res.sections].sort((x, y) => share(x[1]) - share(y[1]))[0][0];
  const locked = timeUp || !!res;

  return (
    <FocusLayout bar={<><Logo compact /><Tag tone="accent">Simulated assessment</Tag><span className="text-[13px] text-muted max-md:hidden">Service-company style</span><span className="grow" /><span className="text-[13px] text-muted max-md:hidden">Section {at + 1} of {sections.length} · {sections[at].name}</span><Clock endsAt={endsAt} stopped={locked} onEnd={end} /><ThemeToggle /><Button size="sm" disabled={locked} onClick={() => setConfirm(true)}>Finish</Button></>}>
      <div className="mx-auto max-w-[1240px]">
        {!USE_MOCKS && <PreviewNote title="Practice run with sample questions">The timer and the format are real. Original questions and marking for each section are being written.</PreviewNote>}
        {submit.isError && (
          <Banner tone="danger" className="mb-4">
            Your answers are saved here, but we could not submit them: {submit.error.message} <button type="button" className="cursor-pointer font-semibold underline" onClick={finish}>Try again</button>
          </Banner>
        )}
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card>
            <div className="mb-3 flex items-center justify-between"><Eyebrow className="mb-0">Question {i + 1} of {a.questions.length}</Eyebrow>
              <Button size="sm" variant="link" aria-pressed={flags.has(i)} onClick={() => setFlags((s) => { const n = new Set(s); if (!n.delete(i)) n.add(i); return n; })}><Flag size={14} aria-hidden="true" /> {flags.has(i) ? 'Unflag' : 'Flag for review'}</Button></div>
            <fieldset disabled={locked}>
              <legend className="mb-4 text-[17px] font-semibold">{cur.prompt}</legend>
              <div className="grid gap-2">
                {cur.options.map((o, k) => (
                  <label key={o} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-accent-2', answers[cur.id] === k ? 'border-accent bg-fill-2' : 'border-line-strong bg-card-2 hover:border-accent')}>
                    <input type="radio" name={cur.id} className="sr-only" checked={answers[cur.id] === k} onChange={() => setAnswers((x) => ({ ...x, [cur.id]: k }))} />
                    <span className="grid size-7 place-items-center rounded-[8px] bg-fill-2 font-mono text-xs font-bold text-accent-text">{String.fromCharCode(65 + k)}</span>{o}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
              <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={16} aria-hidden="true" /> Previous</Button>
              <span className="text-[13px] text-muted">Saved on this device as you go</span>
              <Button disabled={i === a.questions.length - 1} onClick={() => setI(i + 1)}>Next <ChevronRight size={16} aria-hidden="true" /></Button>
            </div>
          </Card>
          <aside className="flex flex-col gap-4">
            <Card>
              <CardHead as="h3" title="Questions" />
              <div className="grid grid-cols-5 gap-1.5">
                {a.questions.map((qq, k) => (
                  <button key={qq.id} type="button" onClick={() => setI(k)} aria-current={k === i ? 'true' : undefined} aria-label={`Question ${k + 1}${answers[qq.id] != null ? ', answered' : ''}${flags.has(k) ? ', flagged' : ''}`}
                    className={cn('grid aspect-square cursor-pointer place-items-center rounded-[10px] border font-mono text-[13px] font-bold', k === i ? 'border-0 bg-grad text-on-accent' : flags.has(k) ? 'border-warn text-warn' : answers[qq.id] != null ? 'border-transparent bg-fill-2 text-accent-text' : 'border-line bg-card-2 text-muted')}>
                    {k + 1}
                  </button>
                ))}
              </div>
              <p className="mt-3 mb-0 text-xs text-muted">{answered} answered · {flags.size} flagged</p>
            </Card>
            <Card><CardHead as="h3" title="Sections" /><List>{sections.map((s, k) => <div key={s.name} className="flex w-full"><span className="grow">{s.name}</span>{k === at ? <Tag tone="accent">Now</Tag> : <span className="text-[13px] text-muted">{s.to > s.from ? `${s.count} items` : 'Coming soon'}</span>}</div>)}</List></Card>
          </aside>
        </div>
      </div>

      <LeaveGuard when={!locked && answered > 0} title="Leave the assessment?" stay="Keep going" leave="Leave">
        <p className="m-0">Your answers stay on this device, but the clock keeps running.</p>
      </LeaveGuard>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Finish the assessment?" size="sm"
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Keep going</Button><Button loading={submit.isPending} onClick={finish}>Finish now</Button></>}>
        {answered === a.questions.length ? <p className="text-muted">Every question is answered. You cannot change answers after finishing.</p> : (
          <>
            <p className="mb-2 text-muted">You have <b className="text-fg">{Math.ceil(secondsLeft(endsAt) / 60)} minutes left</b> and {a.questions.length - answered} unanswered:</p>
            <ul className="m-0 mb-2 pl-5 text-[14px]">{sections.filter((s) => open(s) > 0).map((s) => <li key={s.name}>{s.name}: <b>{open(s)}</b></li>)}</ul>
            <p className="m-0 text-muted">You cannot change answers after finishing.</p>
          </>
        )}
      </Modal>

      {res && (
        <Modal open dismissable={false} size="lg" title={timeUp ? 'Time is up. Your answers are in' : 'Assessment complete'} footer={<><Button variant="ghost" to="/practice">Practise {weakest}</Button><Button to={`/tracks/${trackId}`}>Back to track</Button></>}>
          {!USE_MOCKS && <PreviewNote title="Example result">Marking is not live yet, so these numbers are a sample and not your score.</PreviewNote>}
          <div className="mt-2 flex flex-wrap items-center gap-4"><Ring value={res.score} size={132} stroke={12}>{Math.round(res.score * 100)}%<small className="block text-[10px] text-muted">score</small></Ring>
            <div><p className="mb-1"><b>{res.score >= 0.7 ? 'Above' : 'Below'} the 70% mark</b> for this track style.</p>{USE_MOCKS && <p className="m-0 text-[13px] text-muted">Readiness +{Math.round(res.readinessDelta * 100)}%. Coins +{res.coins}.</p>}</div></div>
          <Table compact className="mt-6" head={['Section', ['Score', 'right'], ['Time', 'right']]}>
            {res.sections.map(([n, s, t]) => <tr key={n}><td>{n}</td><td className="text-right">{s}</td><td className="text-right">{t}</td></tr>)}
          </Table>
        </Modal>
      )}
    </FocusLayout>
  );
}
