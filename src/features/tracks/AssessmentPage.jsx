import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { useAssessment, useSubmitAssessment } from '@/api/hooks';
import { useCountdown } from '@/hooks';
import { cn, duration } from '@/lib/utils';
import { Button, Card, CardHead, Eyebrow, List, Modal, PageSkeleton, Ring, Table, Tag } from '@/components/ui';
import { FocusLayout } from '@/components/layout/SiteLayout';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export function AssessmentPage() {
  const { trackId } = useParams();
  const navigate = useNavigate();
  const q = useAssessment(trackId);
  const submit = useSubmitAssessment();
  const left = useCountdown(90 * 60);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState(new Set());
  const [confirm, setConfirm] = useState(false);
  const a = q.data;
  if (!a) return <PageSkeleton />;
  const cur = a.questions[i];
  const finish = async () => { setConfirm(false); await submit.mutateAsync({ trackId, answers }); };
  const res = submit.data;

  return (
    <FocusLayout bar={<><Logo compact /><Tag tone="accent">Simulated assessment</Tag><span className="text-[13px] text-muted max-md:hidden">Service-company style</span><span className="grow" /><span className="text-[13px] text-muted max-md:hidden">Section 1 of {a.sections.length} · {a.sections[0][0]}</span><span className={cn('font-mono text-lg font-bold tabular-nums', left < 300 && 'text-danger')} aria-label="Time left" role="timer">{duration(left)}</span><ThemeToggle /><Button size="sm" onClick={() => setConfirm(true)}>Finish</Button></>}>
      <div className="mx-auto grid max-w-[1240px] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <div className="mb-3 flex items-center justify-between"><Eyebrow className="mb-0">Question {i + 1} of {a.questions.length}</Eyebrow>
            <Button size="sm" variant="link" aria-pressed={flags.has(i)} onClick={() => setFlags((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })}><Flag size={14} aria-hidden="true" /> {flags.has(i) ? 'Unflag' : 'Flag for review'}</Button></div>
          <fieldset>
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
            <span className="text-[13px] text-muted">Answers save automatically</span>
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
            <p className="mt-3 mb-0 text-xs text-muted">{Object.keys(answers).length} answered · {flags.size} flagged</p>
          </Card>
          <Card><CardHead as="h3" title="Sections" /><List>{a.sections.map(([n, c], k) => <div key={n} className="flex w-full"><span className="grow">{n}</span>{k === 0 ? <Tag tone="accent">Now</Tag> : <span className="text-[13px] text-muted">{c} items</span>}</div>)}</List></Card>
        </aside>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Finish the assessment?" size="sm"
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Keep going</Button><Button loading={submit.isPending} onClick={finish}>Finish now</Button></>}>
        <p className="text-muted">{a.questions.length - Object.keys(answers).length} questions are unanswered. You cannot change answers after finishing.</p>
      </Modal>

      {res && (
        <Modal open dismissable={false} size="lg" title="Assessment complete" footer={<><Button variant="ghost" to="/practice">Practise Verbal</Button><Button onClick={() => navigate(`/tracks/${trackId}`)}>Back to track</Button></>}>
          <div className="mt-2 flex flex-wrap items-center gap-4"><Ring value={res.score} size={132} stroke={12}>{Math.round(res.score * 100)}%<small className="block text-[10px] text-muted">score</small></Ring>
            <div><p className="mb-1"><b>{res.score >= 0.7 ? 'Above' : 'Below'} the 70% mark</b> for this track style.</p><p className="m-0 text-[13px] text-muted">Readiness +{Math.round(res.readinessDelta * 100)}%. Coins +{res.coins}.</p></div></div>
          <Table compact className="mt-6" head={['Section', ['Score', 'right'], ['Time', 'right']]}>
            {res.sections.map(([n, s, t]) => <tr key={n}><td>{n}</td><td className="text-right">{s}</td><td className="text-right">{t}</td></tr>)}
          </Table>
        </Modal>
      )}
    </FocusLayout>
  );
}
