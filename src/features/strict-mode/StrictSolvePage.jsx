import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AccessibilityIcon, AlertTriangle, ArrowLeft, Check, Clock, Copy, Eye, EyeOff, Info, Lock, Maximize, Send, Shield, ShieldCheck, Unlock, X } from 'lucide-react';
import { useMe, useProblem, useQuickCheck, useSubmit, useUnlockAttempt, useUpdateMe } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { LANGUAGES, LEVEL_LABEL, STRICT } from '@/config';
import { pickLanguage } from '@/lib/language';
import { drafts } from '@/lib/localData';
import { cn, duration, fmt } from '@/lib/utils';
import { useElapsed, useInterval } from '@/hooks';
import { Statement } from '@/features/problems';
import { CodeEditor, useAttempt } from '@/features/attempts';
import { Accordion, Banner, Button, Card, CodeView, Coin, ErrorState, Field, LeaveGuard, Modal, PageSkeleton, Select, StateIcon, Tag, TextArea } from '@/components/ui';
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
            {['Fullscreen from a button press', 'Paste only text copied inside the editor', 'No hints, dry run or notes', `A glance away under ${STRICT.awaySeconds} s is only logged`, `Over ${STRICT.awaySeconds} s twice locks the question${USE_MOCKS ? ` (unlock costs ${STRICT.unlockCoins} coins)` : ''}`, 'Clicking onto another monitor also counts as leaving'].map((t) => (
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
      <Banner icon={AccessibilityIcon} className="mt-4"><span className="text-[13px]">Do you use assistive technology, or do these rules get in your way? Use relaxed mode for now. Accommodations for strict mode are on the way.</span></Banner>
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

function Elapsed() {
  const seconds = useElapsed();
  return <span className="font-mono text-lg font-bold tabular-nums" role="timer" aria-label="Time on question">{duration(seconds)}</span>;
}

/** A line worth explaining from the code just submitted: a loop, then a condition, then the longest line. */
function lineToExplain(code) {
  const lines = code.split('\n').filter((l) => l.trim().length > 6 && !/^\s*(#|\/\/|\/\*|\*|import |using |#include)/.test(l));
  return lines.find((l) => /\b(while|for)\b/.test(l)) ?? lines.find((l) => /\bif\b/.test(l)) ?? [...lines].sort((a, b) => b.length - a.length)[0] ?? code.split('\n')[0];
}

/** One strict attempt per problem: another problem starts clean. */
export function StrictSolvePage() {
  const { problemId } = useParams();
  return <StrictWorkspace key={problemId} problemId={problemId} />;
}

function StrictWorkspace({ problemId }) {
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
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), state.phase === PHASE.AWAY ? 250 : null);
  const [lang, setLang] = useState(null);
  const [code, setCode] = useState(null);
  const [result, setResult] = useState(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [answer, setAnswer] = useState('');

  const p = q.data;
  // strict keeps its own drafts: code written in relaxed mode never leaks in
  const draftId = `strict.${problemId}`;
  const ready = !!p && !!me;
  const preferred = me?.preferredLanguage;
  useEffect(() => {
    if (!ready || lang) return;
    const offered = p.languages ?? LANGUAGES;
    const last = drafts.get(draftId, '__lang');
    const first = offered.includes(last) ? last : pickLanguage(offered, preferred, p.starterCode);
    setLang(first);
    setCode(drafts.get(draftId, first));
  }, [ready, lang, p, preferred, draftId]);
  const edit = (text) => {
    setCode(text);
    drafts.set(draftId, lang, text);
    drafts.set(draftId, '__lang', lang);
  };
  const changeLang = (l) => {
    setLang(l);
    setCode(drafts.get(draftId, l));
    drafts.set(draftId, '__lang', l);
  };
  if (q.isError) return <div className="p-6"><ErrorState error={q.error} onRetry={q.refetch} /></div>;
  if (!ready || !lang) return <PageSkeleton />;
  const needsConsent = !me.strictConsentAt && !consented;
  const value = code ?? p.starterCode?.[lang] ?? '';
  const away = awayFor(state, now);

  const doSubmit = async () => {
    let res;
    try {
      res = await submit.mutateAsync({ attemptId, code: value, language: lang });
    } catch {
      return; // shown above the Submit button; the attempt stays open
    }
    drafts.clear(draftId, lang);
    dispatch({ type: 'SUBMIT' });
    setResult(res);
    document.fullscreenElement && document.exitFullscreen?.();
  };

  const resultPath = `/problems/${problemId}/result${result?.id ? `?s=${encodeURIComponent(result.id)}` : ''}`;

  const bar = (
    <>
      <Logo compact />
      <Tag tone="strict"><Shield size={13} aria-hidden="true" /> Strict · 1.5×</Tag>
      <span className="text-[13px] text-muted max-md:hidden">{p.title}</span>
      <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag>
      <span className="grow" />
      <span className="flex items-center gap-2 text-[13px]" title="Focus, fullscreen and paste rules are being checked in this browser"><span className="size-2.5 animate-heartbeat rounded-full bg-success" />Rules on</span>
      <span className="flex items-center gap-2 text-[13px]" aria-label={`Long absences used: ${state.longAways} of ${STRICT.longAwaysToLock}`}>
        <span className="text-muted">Away</span>
        {Array.from({ length: STRICT.longAwaysToLock }, (_, i) => <i key={i} className={cn('h-2 w-6 rounded-full', i < state.longAways ? 'bg-warn' : 'bg-fill-2')} />)}
      </span>
      <Elapsed />
      <span className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-card-2 px-3 text-[13px]"><Coin /><b>{fmt(me.coins)}</b></span>
      <ThemeToggle />
    </>
  );

  return (
    <FocusLayout bar={bar}>
      <LeaveGuard when={!needsConsent && ![PHASE.OPENED, PHASE.LOCKED, PHASE.SUBMITTED].includes(state.phase) && !result} title="Leave this strict attempt?" stay="Keep solving" leave="Leave the attempt">
        You have not submitted yet. Your draft stays on this device, and the time you were away counts.
      </LeaveGuard>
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
            <Select id="lang-s" value={lang} onChange={(e) => changeLang(e.target.value)} className="h-[34px] min-h-0 w-auto py-0 text-[13px]">
              {(p.languages ?? LANGUAGES).map((l) => <option key={l}>{l}</option>)}
            </Select>
            <Tag tone="strict">Autocomplete off</Tag><Tag>Draft autosaves</Tag>
          </div>
          <CodeEditor value={value} onChange={edit} language={lang} strict onMount={onEditorMount} readOnly={state.phase === PHASE.LOCKED || state.phase === PHASE.SUBMITTED} />
          <div className="border-t border-line px-4 py-3.5 font-mono text-[13px] text-code-fg">
            <span className="font-sans text-xs font-semibold tracking-[0.05em] text-muted uppercase">Last result</span>
            <p className="mt-1 mb-0">{result ? `Verdict: ${result.verdictLabel ?? result.verdict} · Tier ${result.tier} reached` : 'No submission yet'} <span className="text-muted">(strict shows verdict and tier only)</span></p>
          </div>
          {submit.isError && <Banner tone="danger" className="m-2.5">{submit.error.message} Your code is still here; try again.</Banner>}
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
        <StateDialog icon={Maximize} title="Enter fullscreen to start" actions={<><Button size="lg" variant="ghost" to={`/problems/${problemId}`}><ArrowLeft size={18} aria-hidden="true" /> Back to problem</Button><Button size="lg" onClick={enterFullscreen}><Maximize size={18} aria-hidden="true" /> Enter fullscreen</Button>{state.phase === PHASE.OPENED && <Button variant="link" onClick={() => dispatch({ type: 'ENTER_FULLSCREEN', waived: true, at: Date.now() })}>My browser cannot go fullscreen</Button>}</>}>
          <p className="text-muted">Your browser needs a button press to go fullscreen. {state.phase === PHASE.OPENED ? 'The timer on this page started when you opened the question.' : 'Leaving fullscreen counts the same as leaving the tab.'}</p>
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
          actions={<><Button variant="ghost" to="/today">Leave it for now</Button><Button variant="danger" loading={unlock.isPending} disabled={USE_MOCKS && me.coins < STRICT.unlockCoins} onClick={async () => { await unlock.mutateAsync(attemptId); dispatch({ type: 'UNLOCKED' }); }}><Unlock size={16} aria-hidden="true" /> {USE_MOCKS ? `Unlock for ${STRICT.unlockCoins} coins` : 'Unlock (free for now)'}</Button></>}>
          <p className="text-muted">You left for more than {STRICT.awaySeconds} seconds twice. Your draft is saved on this device. {USE_MOCKS ? 'Unlocking costs a heavy coin price.' : `Unlocking will cost ${STRICT.unlockCoins} coins later; no coins are taken yet.`}</p>
          {USE_MOCKS && <p className="text-[13px] text-muted">Balance: <Coin /> {fmt(me.coins)}</p>}
          {unlock.isError && <Banner tone="danger">{unlock.error.message}</Banner>}
        </StateDialog>
      )}

      {result && result.integrity === 'pending' && !checkOpen && (
        <StateDialog icon={Clock} title={`${result.verdictLabel ?? result.verdict} · Tier ${result.tier} · bonus pending`}
          actions={<><Button variant="ghost" to={resultPath} state={{ submission: result }}>Later</Button><Button onClick={() => setCheckOpen(true)}>Take the quick check</Button></>}>
          <p className="text-muted">Your base points are awarded. The extra 1.5× strict points are held until a quick check, because this attempt had unusual signals. This is not an accusation.</p>
        </StateDialog>
      )}

      {checkOpen && (
        <Modal open dismissable={false} title="Quick check · about 1 minute"
          footer={<><Button variant="ghost" to={resultPath} state={{ submission: result }}>Skip for now</Button><Button loading={quick.isPending} disabled={answer.trim().length < 10} onClick={async () => { await quick.mutateAsync({ attemptId, answer }); navigate(resultPath, { state: { submission: { ...result, integrity: 'clear', verified: true } } }); }}>Submit answer</Button></>}>
          <p className="text-muted">Explain one line of your own code. Passing releases the bonus; skipping keeps your base points.</p>
          <CodeView code={lineToExplain(value)} className="my-3" />
          <Field label="What does this line do, and why is it there?">{(a) => <TextArea {...a} rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
        </Modal>
      )}

      {result && result.integrity !== 'pending' && (
        <StateDialog icon={ShieldCheck} title={`${result.verdictLabel ?? result.verdict} · Tier ${result.tier}`} actions={<Button to={resultPath} state={{ submission: result }}>See result</Button>}>
          <p className="text-muted">Strict mode shows the verdict and tier only. Full details are on the result page.</p>
        </StateDialog>
      )}
    </FocusLayout>
  );
}
