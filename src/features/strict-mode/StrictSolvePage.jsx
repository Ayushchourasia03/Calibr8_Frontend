import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AccessibilityIcon, AlertTriangle, ArrowLeft, Check, Clock, Copy, Eye, EyeOff, Info, Lock, Maximize, Send, Shield, ShieldCheck, Unlock, X } from 'lucide-react';
import { useMe, useProblem, useQuickCheck, useSubmit, useUnlockAttempt, useUpdateMe } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { LANGUAGES, LEVEL_LABEL, STRICT } from '@/config';
import { cn, duration, fmt } from '@/lib/utils';
import { useElapsed, useInterval, usePageTitle } from '@/hooks';
import { Statement } from '@/features/problems';
import { CodeEditor, useAttempt } from '@/features/attempts';
import { Accordion, Banner, Button, Card, CodeView, Coin, Field, Modal, PageSkeleton, Select, StateIcon, Tag, TextArea } from '@/components/ui';
import { FocusLayout } from '@/components/layout/SiteLayout';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { awayFor, PHASE } from './guard';
import { useStrictGuard } from './useStrictGuard';

function ConsentDialog({ onAgree, onRelaxed }) {
  const [ok, setOk] = useState(false);
  const update = useUpdateMe();
  return (
    <Modal open dismissable={false} size="lg" title="Before your first strict attempt"
      footer={<><Button variant="ghost" onClick={onRelaxed}>Use relaxed instead</Button><Button disabled={!ok} loading={update.isPending} onClick={async () => { await update.mutateAsync({ strictConsentAt: new Date().toISOString() }); onAgree(); }}>Agree and continue</Button></>}>
      <p className="text-muted">Strict mode makes your results trustworthy. Here is exactly what happens and what we record.</p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-base">The rules</h3>
          <ul className="m-0 space-y-2 p-0 text-sm">
            {['Fullscreen from a button press', 'Paste only text copied inside the editor', 'No hints, dry run or notes', `A glance away under ${STRICT.awaySeconds} s is only logged`, `Over ${STRICT.awaySeconds} s twice locks the question (unlock costs ${STRICT.unlockCoins} coins)`, 'Clicking onto another monitor also counts as leaving'].map((t) => (
              <li key={t} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-base">What we record</h3>
          <ul className="m-0 space-y-2 p-0 text-sm">
            {['Paste attempts and large insertions (counts and sizes)', 'Tab and fullscreen leaves (durations)', 'Typing timing summaries, compared only with your own baseline'].map((t) => (
              <li key={t} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>
            ))}
            <li className="flex gap-2.5"><X size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />Never your code as telemetry or which keys you pressed</li>
          </ul>
        </div>
      </div>
      <Banner icon={AccessibilityIcon} className="mt-4"><span className="text-[13px]">Use assistive technology or have another genuine need? Turn on an accommodation in Settings. It is recorded on the attempt, so it stays fair.</span></Banner>
      <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-accent" checked={ok} onChange={(e) => setOk(e.target.checked)} /> I understand and agree.</label>
    </Modal>
  );
}

function StateDialog({ icon, tone, title, children, actions }) {
  return (
    <Modal open dismissable={false} center role="alertdialog" title={title} footer={actions} icon={<StateIcon icon={icon} tone={tone} />}>
      {children}
    </Modal>
  );
}

export function StrictSolvePage() {
  const { problemId } = useParams();
  const navigate = useNavigate();
  const me = useMe().data;
  const q = useProblem(problemId);
  const attemptId = useAttempt(problemId, 'strict');
  const editorRoot = useRef(null);
  const [consented, setConsented] = useState(false);
  const { state, dispatch, enterFullscreen, onEditorMount } = useStrictGuard({ attemptId, editorRoot, accommodation: me?.accommodation, enabled: !!attemptId });
  const unlock = useUnlockAttempt();
  const submit = useSubmit();
  const quick = useQuickCheck();
  const elapsed = useElapsed();
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), state.phase === PHASE.AWAY ? 250 : null);
  const [lang, setLang] = useState('Python3');
  const [code, setCode] = useState(null);
  const [result, setResult] = useState(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [answer, setAnswer] = useState('');

  const p = q.data;
  usePageTitle(p?.title);
  if (!p || !me) return <PageSkeleton />;
  const needsConsent = !me.strictConsentAt && !consented;
  const value = code ?? p.starterCode?.[lang] ?? '';
  const away = awayFor(state, now);

  const doSubmit = async () => {
    const res = await submit.mutateAsync({ attemptId, code: value, language: lang });
    dispatch({ type: 'SUBMIT' });
    setResult(res);
    document.fullscreenElement && document.exitFullscreen?.();
  };

  const bar = (
    <>
      <Logo compact />
      <Tag tone="strict"><Shield size={13} aria-hidden="true" /> Strict · 1.5×</Tag>
      <h1 className="m-0 text-[15px] max-md:sr-only">{p.title}</h1>
      <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag>
      <span className="grow" />
      <span className="flex items-center gap-2 text-[13px]" title="Heartbeat every 5 seconds"><span className="size-2.5 animate-heartbeat rounded-full bg-success" />Connected</span>
      <span className="flex items-center gap-2 text-[13px]" aria-label={`Long absences used: ${state.longAways} of ${STRICT.longAwaysToLock}`}>
        <span className="text-muted">Away</span>
        {Array.from({ length: STRICT.longAwaysToLock }, (_, i) => <i key={i} className={cn('h-2 w-6 rounded-full', i < state.longAways ? 'bg-warn' : 'bg-fill-2')} />)}
      </span>
      <span className="font-mono text-lg font-bold tabular-nums" aria-label="Time on question">{duration(elapsed)}</span>
      <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Coin /><b>{fmt(me.coins)}</b></span>
      <ThemeToggle />
    </>
  );

  return (
    <FocusLayout bar={bar}>
      <div className="mb-4 flex flex-wrap items-center gap-3.5 rounded-md border border-danger/35 bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold" role="note">
        <span className="inline-flex items-center gap-1.5"><Copy size={14} aria-hidden="true" /> Paste blocked</span>
        <span className="inline-flex items-center gap-1.5"><EyeOff size={14} aria-hidden="true" /> No hints</span>
        <span className="inline-flex items-center gap-1.5"><X size={14} aria-hidden="true" /> No dry run</span>
        <span className="inline-flex items-center gap-1.5"><Maximize size={14} aria-hidden="true" /> Fullscreen required</span>
        <span className="inline-flex items-center gap-1.5"><Clock size={14} aria-hidden="true" /> Away &gt; {STRICT.awaySeconds} s twice locks the question</span>
      </div>
      {state.phase === PHASE.AWAY && (
        <Banner tone="warn" icon={AlertTriangle} className="mb-4" role="alert">You left the question {Math.floor(away)} s ago. Come back within {STRICT.awaySeconds} s to keep it a short glance.</Banner>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.1fr)]">
        <Card aria-label="Problem"><Statement blocks={p.statement} /></Card>
        <section ref={editorRoot} className="flex flex-col overflow-hidden rounded-lg border border-danger/45 bg-code shadow-glow" aria-label="Editor">
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-fill p-2.5">
            <label htmlFor="lang-s" className="sr-only">Language</label>
            <Select id="lang-s" value={lang} onChange={(e) => setLang(e.target.value)} className="h-[34px] min-h-0 w-auto py-0 text-[13px]">
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </Select>
            <Tag tone="strict">Autocomplete off</Tag><Tag>Draft autosaves</Tag>
          </div>
          <CodeEditor value={value} onChange={setCode} language={lang} strict onMount={onEditorMount} readOnly={state.phase === PHASE.LOCKED || state.phase === PHASE.SUBMITTED} />
          <div className="border-t border-line px-4 py-3.5 font-mono text-[13px] text-code-fg">
            <span className="font-sans text-xs font-semibold tracking-[0.05em] text-muted uppercase">Last result</span>
            <p className="mt-1 mb-0">{result ? `Verdict: ${result.verdict} · Tier ${result.tier} reached` : 'No submission yet'} <span className="text-muted">(strict shows verdict and tier only)</span></p>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-fill p-2.5">
            <span className="inline-flex items-center gap-1.5 text-[13px] text-muted"><Info size={14} aria-hidden="true" /> Copy and paste inside this editor is fine.</span>
            <span className="grow" />
            <Button onClick={doSubmit} loading={submit.isPending} disabled={state.phase === PHASE.LOCKED || state.phase === PHASE.SUBMITTED}><Send size={15} aria-hidden="true" /> Submit</Button>
          </div>
        </section>
      </div>

      {USE_MOCKS && (
        <Accordion className="mt-6 max-w-xl" summary={<><Eye size={15} aria-hidden="true" /> Preview strict-mode states (mock API only)</>}>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'PASTE', text: 'outside text' })}>Paste blocked</Button>
            <Button size="sm" variant="ghost" onClick={() => { const t = Date.now(); dispatch({ type: 'LEAVE', reason: 'hidden', at: t - 21000 }); dispatch({ type: 'RETURN', at: t }); }}>Long absence</Button>
            <Button size="sm" variant="ghost" onClick={() => setResult({ verdict: 'Accepted', tier: 3, integrity: 'pending', points: 25 })}>Bonus pending</Button>
          </div>
        </Accordion>
      )}

      {/* ---- blocking states ---- */}
      {needsConsent && <ConsentDialog onAgree={() => setConsented(true)} onRelaxed={() => navigate(`/problems/${problemId}`)} />}

      {!needsConsent && (state.phase === PHASE.OPENED || state.notice === 'fullscreen') && state.phase !== PHASE.LOCKED && !result && (
        <StateDialog icon={Maximize} title="Enter fullscreen to start" actions={<><Button size="lg" variant="ghost" to={`/problems/${problemId}`}><ArrowLeft size={18} aria-hidden="true" /> Back to problem</Button><Button size="lg" onClick={enterFullscreen}><Maximize size={18} aria-hidden="true" /> Enter fullscreen</Button>{state.phase === PHASE.OPENED && <Button variant="link" onClick={() => dispatch({ type: 'ENTER_FULLSCREEN', at: Date.now() })}>My browser cannot go fullscreen</Button>}</>}>
          <p className="text-muted">Your browser needs a button press to go fullscreen. {state.phase === PHASE.OPENED ? 'The timer is already running on the server.' : 'Leaving fullscreen counts the same as leaving the tab.'}</p>
        </StateDialog>
      )}

      {state.notice === 'paste-blocked' && (
        <StateDialog icon={Copy} tone="warn" title="Paste blocked" actions={<Button onClick={() => dispatch({ type: 'DISMISS' })}>Back to the editor</Button>}>
          <p className="text-muted">Only text copied inside this editor can be pasted in strict mode. The attempt was logged; nothing else happens.</p>
        </StateDialog>
      )}

      {state.notice === 'warned' && (
        <StateDialog icon={AlertTriangle} tone="warn" title={`You were away for ${Math.round(state.lastAwaySeconds)} seconds`} actions={<Button onClick={() => dispatch({ type: 'DISMISS' })}>I am back</Button>}>
          <p className="text-muted">That is your first long absence. One more over {STRICT.awaySeconds} seconds will lock this question.</p>
        </StateDialog>
      )}

      {state.phase === PHASE.LOCKED && (
        <StateDialog icon={Lock} tone="danger" title="This question is locked"
          actions={<><Button variant="ghost" to="/today">Leave it for now</Button><Button variant="danger" loading={unlock.isPending} disabled={me.coins < STRICT.unlockCoins} onClick={async () => { await unlock.mutateAsync(attemptId); dispatch({ type: 'UNLOCKED' }); }}><Unlock size={16} aria-hidden="true" /> Unlock for {STRICT.unlockCoins} coins</Button></>}>
          <p className="text-muted">You left for more than {STRICT.awaySeconds} seconds twice. Your draft is saved. Unlocking costs a heavy coin price.</p>
          <p className="text-[13px] text-muted">Balance: <Coin /> {fmt(me.coins)}</p>
          {unlock.isError && <Banner tone="danger">{unlock.error.message}</Banner>}
        </StateDialog>
      )}

      {result && result.integrity === 'pending' && !checkOpen && (
        <StateDialog icon={Clock} title={`${result.verdictLabel ?? result.verdict} · Tier ${result.tier} · bonus pending`}
          actions={<><Button variant="ghost" to={`/problems/${problemId}/result`} state={{ submission: result }}>Later</Button><Button onClick={() => setCheckOpen(true)}>Take the quick check</Button></>}>
          <p className="text-muted">Your base points are awarded. The extra 1.5× strict points are held until a quick check, because this attempt had unusual signals. This is not an accusation.</p>
        </StateDialog>
      )}

      {checkOpen && (
        <Modal open dismissable={false} title="Quick check · about 1 minute"
          footer={<Button loading={quick.isPending} disabled={answer.trim().length < 10} onClick={async () => { await quick.mutateAsync({ attemptId, answer }); navigate(`/problems/${problemId}/result`, { state: { submission: { ...result, integrity: 'clear', verified: true } } }); }}>Submit answer</Button>}>
          <p className="text-muted">Explain one line of your own code. Passing releases the bonus.</p>
          <CodeView code="        while a[mx[0]] - a[mn[0]] > k:" className="my-3" />
          <Field label="What does this loop do, and when does it stop?">{(a) => <TextArea {...a} rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
        </Modal>
      )}

      {result && result.integrity !== 'pending' && (
        <StateDialog icon={ShieldCheck} title={`${result.verdictLabel ?? result.verdict} · Tier ${result.tier}`} actions={<Button to={`/problems/${problemId}/result`} state={{ submission: result }}>See result</Button>}>
          <p className="text-muted">Strict mode shows the verdict and tier only. Full details are on the result page.</p>
        </StateDialog>
      )}
    </FocusLayout>
  );
}
