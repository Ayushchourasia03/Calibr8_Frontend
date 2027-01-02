import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AccessibilityIcon, AlertTriangle, ArrowLeft, Check, ChevronDown, ChevronUp, Clock, Copy, Eye, EyeOff, Info, Lock, Maximize, MonitorPlay, PenLine, ScanSearch, Send, Shield, Unlock, X } from 'lucide-react';
import { useMe, useProblem, useReview, useSubmit, useUnlockAttempt, useUpdateMe } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { LANGUAGES, STRICT } from '@/config';
import { approachReady } from '@/lib/approach';
import { pickLanguage } from '@/lib/language';
import { drafts } from '@/lib/localData';
import { cn, duration, fmt } from '@/lib/utils';
import { useElapsed, useInterval, useLocalDataChange, usePageTitle } from '@/hooks';
import { ProblemTitle, Statement } from '@/features/problems';
import { ApproachField, ApproachPanel, CodeEditor, QuickCheck, useApproachDraft, useAttempt, useDragSize } from '@/features/attempts';
import { Accordion, Banner, Button, Coin, ErrorState, LeaveGuard, Modal, PageSkeleton, Select, StateIcon, Tag } from '@/components/ui';
import { FocusLayout } from '@/components/layout/SiteLayout';
import { Logo } from '@/components/layout/Logo';
import { SectionMenu } from '@/components/layout/SectionMenu';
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
            {['Fullscreen from a button press', 'Paste only text copied inside the editor', 'No hints, code visualizer or notes', 'Explain your approach in your own words before you submit', `A glance away under ${STRICT.awaySeconds} s is only logged`, `Over ${STRICT.awaySeconds} s twice locks the question${USE_MOCKS ? ` (unlock costs ${STRICT.unlockCoins} coins)` : ''}`, 'Clicking onto another monitor also counts as leaving'].map((t) => (
              <li key={t} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-base">What we record</h3>
          <ul className="m-0 space-y-2 p-0 text-sm">
            {['Paste attempts and large insertions (counts and sizes)', 'Tab and fullscreen leaves (durations)', 'Typing timing summaries, compared only with your own baseline', 'After you submit, an AI service reads your code, your explanation and the question. It scores the explanation and how likely the code is AI-written'].map((t) => (
              <li key={t} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>
            ))}
            <li className="flex gap-2.5"><X size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />Never which keys you pressed. The AI service does not get your name or email</li>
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
  const splitRef = useRef(null);
  const split = useDragSize({ key: 'solve.split', initial: 46, min: 22, max: 76, axis: 'x', containerRef: splitRef });
  const [consented, setConsented] = useState(false);
  const { state, dispatch, enterFullscreen, refused, onEditorMount } = useStrictGuard({ attemptId, editorRoot, accommodation: me?.accommodation, enabled: !!attemptId });
  const unlock = useUnlockAttempt();
  const submit = useSubmit();
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), state.phase === PHASE.AWAY ? 250 : null);
  const [lang, setLang] = useState(null);
  const [code, setCode] = useState(null);
  const [result, setResult] = useState(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [approachOpen, setApproachOpen] = useState(false);
  const [approachMissing, setApproachMissing] = useState(false);
  const approachRef = useRef(null);

  const p = q.data;
  usePageTitle(p?.title);
  // strict keeps its own drafts: code written in relaxed mode never leaks in
  const draftId = `strict.${problemId}`;
  const [approach, setApproach] = useApproachDraft(draftId);
  const review = useReview(result?.id, draftId);
  useEffect(() => { if (approachMissing && approachOpen) approachRef.current?.focus(); }, [approachMissing, approachOpen]);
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
  // leaving for another page also leaves fullscreen
  useEffect(() => () => { if (document.fullscreenElement) void document.exitFullscreen?.(); }, []);
  const typed = useRef(false);
  useLocalDataChange((changed) => { if (!typed.current && changed.some((c) => c.startsWith(`draft|${draftId}.`))) setLang(null); });
  const edit = (text) => {
    typed.current = true;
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
  const needsConsent = !(me.strictConsentAt >= STRICT.consentFrom) && !consented;
  const value = code ?? p.starterCode?.[lang] ?? '';
  const away = awayFor(state, now);

  const explained = approachReady(approach);
  const doSubmit = async () => {
    if (!explained) {
      setApproachOpen(true);
      setApproachMissing(true);
      approachRef.current?.focus();
      return;
    }
    let res;
    try {
      res = await submit.mutateAsync({ attemptId, code: value, language: lang });
    } catch {
      return; // shown above the Submit button; the attempt stays open
    }
    drafts.clear(draftId, lang);
    dispatch({ type: 'SUBMIT' });
    setResult(res);
    review.send(res.id, approach);
    document.fullscreenElement && document.exitFullscreen?.();
  };

  const resultPath = `/problems/${problemId}/result${result?.id ? `?s=${encodeURIComponent(result.id)}` : ''}`;

  const bar = (
    <>
      <SectionMenu />
      <Logo compact />
      <Tag tone="strict" className="shrink-0"><Shield size={13} aria-hidden="true" /> Strict · 1.5×</Tag>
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
    <FocusLayout bar={bar} fill>
      <LeaveGuard when={!needsConsent && ![PHASE.OPENED, PHASE.LOCKED, PHASE.SUBMITTED].includes(state.phase) && !result} title="Leave this strict attempt?" stay="Keep solving" leave="Leave the attempt">
        You have not submitted yet. Your draft stays on this device, and the time you were away counts.
      </LeaveGuard>
      <div className="mb-2 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-danger/35 bg-danger-bg px-3 py-1.5 text-[12.5px] font-semibold" role="note">
        <span className="inline-flex items-center gap-1.5"><Copy size={14} aria-hidden="true" /> Paste blocked</span>
        <span className="inline-flex items-center gap-1.5"><EyeOff size={14} aria-hidden="true" /> No hints</span>
        <span className="inline-flex items-center gap-1.5"><MonitorPlay size={14} aria-hidden="true" /> No visualizer</span>
        <span className="inline-flex items-center gap-1.5"><PenLine size={14} aria-hidden="true" /> Explain your approach</span>
        <span className="inline-flex items-center gap-1.5"><ScanSearch size={14} aria-hidden="true" /> AI code check</span>
        <span className="inline-flex items-center gap-1.5"><Maximize size={14} aria-hidden="true" /> Fullscreen required</span>
        <span className="inline-flex items-center gap-1.5"><Clock size={14} aria-hidden="true" /> Away &gt; {STRICT.awaySeconds} s twice locks the question</span>
      </div>
      {state.phase === PHASE.AWAY && (
        <Banner tone="warn" icon={AlertTriangle} className="mb-2 shrink-0" role="alert">You left the question {Math.floor(away)} s ago. Come back within {STRICT.awaySeconds} s to keep it a short glance.</Banner>
      )}

      <div ref={splitRef} className="flex min-h-0 flex-1 max-lg:flex-col max-lg:gap-2.5">
        <section aria-label="Problem" className="flex min-h-0 flex-col overflow-hidden rounded-[14px] border border-line bg-card shadow-card max-lg:max-h-[70vh] lg:w-[var(--w)] lg:shrink-0" style={{ '--w': `${split.size}%` }}>
          <div tabIndex={0} role="group" aria-label="Question" className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6 focus-visible:outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_bottom,#000_calc(100%-24px),transparent)]"><ProblemTitle p={p} /><Statement blocks={p.statement} /></div>
        </section>
        <div {...split.handleProps} aria-label="Resize problem and editor" title="Drag to resize. Double-click to reset." className="group relative z-10 w-2 shrink-0 cursor-col-resize outline-none max-lg:hidden">
          <span className={cn('absolute inset-y-6 left-1/2 w-[3px] -translate-x-1/2 rounded-full transition-colors', split.dragging ? 'bg-accent' : 'bg-transparent group-hover:bg-line-strong group-focus-visible:bg-accent')} />
        </div>
        <section ref={editorRoot} className="flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-danger/45 bg-code shadow-card lg:min-h-0 lg:flex-1" aria-label="Editor">
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-fill px-2 py-1.5">
            <label htmlFor="lang-s" className="sr-only">Language</label>
            <Select id="lang-s" value={lang} onChange={(e) => changeLang(e.target.value)} className="h-8 min-h-0 w-auto py-0 text-[13px]">
              {(p.languages ?? LANGUAGES).map((l) => <option key={l}>{l}</option>)}
            </Select>
            <Tag tone="strict">Autocomplete off</Tag><Tag>Draft autosaves</Tag>
          </div>
          <div className="h-[420px] lg:h-auto lg:min-h-0 lg:flex-1">
            <CodeEditor height="100%" value={value} onChange={edit} language={lang} strict onMount={onEditorMount} readOnly={state.phase === PHASE.LOCKED || state.phase === PHASE.SUBMITTED} />
          </div>
          <div className="shrink-0 border-t border-line bg-card">
            <button type="button" aria-expanded={approachOpen} aria-controls="approach-s-panel" onClick={() => setApproachOpen((v) => !v)} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[13px] font-semibold hover:bg-fill">
              <PenLine size={15} aria-hidden="true" /> Explain your approach
              <span className={cn('inline-flex items-center gap-1 text-[12.5px]', explained ? 'text-success' : 'font-normal text-muted')}>{explained ? <><Check size={13} strokeWidth={3} aria-hidden="true" /> Ready</> : <span>Needed<span className="max-sm:hidden"> before you submit</span></span>}</span>
              <span className="grow" />
              {approachOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronUp size={16} aria-hidden="true" />}
            </button>
            {approachOpen && (
              <div id="approach-s-panel" className="px-3 pt-1 pb-3">
                <ApproachField id="approach-s" ref={approachRef} rows={5} value={approach} onChange={setApproach} readOnly={state.phase === PHASE.LOCKED || state.phase === PHASE.SUBMITTED}
                  error={approachMissing && !explained ? 'Write at least two sentences, then submit.' : undefined} />
              </div>
            )}
          </div>
          {submit.isError && <Banner tone="danger" className="m-2.5">{submit.error.message} Your code and explanation are still here.</Banner>}
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line bg-fill px-3 py-1.5">
            <span className="text-[13px] font-semibold">{result ? `${result.verdictLabel ?? result.verdict} · Tier ${result.tier} reached` : 'Not submitted yet'}</span>
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted" title="Copy and paste inside this editor is fine."><Info size={14} aria-hidden="true" /> Strict shows the verdict and tier only.</span>
            <span className="grow" />
            <Button size="sm" onClick={doSubmit} loading={submit.isPending} disabled={state.phase === PHASE.LOCKED || state.phase === PHASE.SUBMITTED}><Send size={15} aria-hidden="true" /> Submit</Button>
          </div>
        </section>
      </div>

      {USE_MOCKS && (
        <Accordion className="mt-2 max-w-xl shrink-0" summary={<><Eye size={15} aria-hidden="true" /> Preview strict-mode states (mock API only)</>}>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'PASTE', text: 'outside text' })}>Paste blocked</Button>
            <Button size="sm" variant="ghost" onClick={() => { const t = Date.now(); dispatch({ type: 'LEAVE', reason: 'hidden', at: t - 21000 }); dispatch({ type: 'RETURN', at: t }); }}>Long absence</Button>
            <Button size="sm" variant="ghost" onClick={() => setResult({ verdict: 'Accepted', tier: 3, integrity: 'pending', points: 25 })}>Bonus pending</Button>
            <Button size="sm" variant="ghost" onClick={() => { const id = `sub_held_${Date.now()}`; setResult({ id, verdict: 'accepted', verdictLabel: 'Accepted', tier: 3, integrity: 'clear' }); review.send(id, 'I used a window and moved it over the list, and it gave me the right answer on all the samples I tried.'); }}>AI check: explain again</Button>
          </div>
        </Accordion>
      )}

      {/* ---- blocking states ---- */}
      {needsConsent && <ConsentDialog onAgree={() => setConsented(true)} onRelaxed={() => navigate(`/problems/${problemId}`)} />}

      {!needsConsent && (state.phase === PHASE.OPENED || state.notice === 'fullscreen') && state.phase !== PHASE.LOCKED && !result && (
        <StateDialog icon={Maximize} title={state.phase === PHASE.OPENED ? 'Enter fullscreen to start' : 'Go back to fullscreen'} actions={<><Button size="lg" variant="ghost" to={`/problems/${problemId}`}><ArrowLeft size={18} aria-hidden="true" /> Back to problem</Button><Button size="lg" onClick={enterFullscreen}><Maximize size={18} aria-hidden="true" /> Enter fullscreen</Button>{(state.phase === PHASE.OPENED || refused) && <Button variant="link" onClick={() => dispatch({ type: 'ENTER_FULLSCREEN', waived: true, at: Date.now() })}>My browser cannot go fullscreen</Button>}</>}>
          {refused && <Banner tone="warn" role="alert" className="mb-3 text-left"><span className="text-[13px]">Your browser did not allow fullscreen. Open Calibr8 in a normal Chrome, Edge or Firefox window and try again, or continue without it below.</span></Banner>}
          <p className="text-muted">Your browser needs a button press to go fullscreen. {state.phase === PHASE.OPENED ? 'The timer on this page started when you opened the question.' : 'Leaving fullscreen counts the same as leaving the tab.'}</p>
          {state.phase === PHASE.OPENED && <p className="text-[13px] text-muted">Some browsers, such as Safari on iPhone, cannot go fullscreen. Continue without it there: every other rule still applies, and leaving the tab still counts.</p>}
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
          actions={<><Button variant="ghost" to="/today">Leave it for now</Button><Button variant="danger" loading={unlock.isPending} disabled={USE_MOCKS && me.coins < STRICT.unlockCoins} onClick={async () => { await unlock.mutateAsync(attemptId); dispatch({ type: 'UNLOCKED' }); if (!document.fullscreenElement && !state.fullscreenWaived) dispatch({ type: 'REQUIRE_FULLSCREEN' }); }}><Unlock size={16} aria-hidden="true" /> {USE_MOCKS ? `Unlock for ${STRICT.unlockCoins} coins` : 'Unlock (free for now)'}</Button></>}>
          <p className="text-muted">You left for more than {STRICT.awaySeconds} seconds twice. Your draft is saved on this device. {USE_MOCKS ? 'Unlocking costs a heavy coin price.' : `Unlocking will cost ${STRICT.unlockCoins} coins later; no coins are taken yet.`}</p>
          {USE_MOCKS && <p className="text-[13px] text-muted">You have <Coin /> {fmt(me.coins)}.{me.coins < STRICT.unlockCoins && <> You need {fmt(STRICT.unlockCoins - me.coins)} more. <Link to="/today">Earn coins with today’s question</Link></>}</p>}
          {unlock.isError && <Banner tone="danger">{unlock.error.message}</Banner>}
        </StateDialog>
      )}

      {result && result.integrity === 'pending' && !checkOpen && (
        <StateDialog icon={Clock} title={`${result.verdictLabel ?? result.verdict} · Tier ${result.tier} · bonus pending`}
          actions={<><Button variant="ghost" to={resultPath} state={{ submission: result, attemptId }}>Later</Button><Button onClick={() => setCheckOpen(true)}>Take the quick check</Button></>}>
          <p className="text-muted">Your base points are awarded. The extra 1.5× strict points are held until a quick check, because this attempt had unusual signals. This is not an accusation.</p>
        </StateDialog>
      )}

      {checkOpen && (
        <QuickCheck attemptId={attemptId} code={value} onSkip={() => navigate(resultPath, { state: { submission: result, attemptId } })}
          onPassed={() => navigate(resultPath, { state: { submission: { ...result, integrity: 'clear', verified: true } } })} />
      )}

      {result && result.integrity !== 'pending' && (
        <Modal open dismissable={false} size="lg" title={`${result.verdictLabel ?? result.verdict} · Tier ${result.tier}`} footer={<Button to={resultPath} state={{ submission: result }}>See result</Button>}>
          <p className="mb-4 text-muted">Strict mode shows the verdict and tier only. Full details are on the result page.</p>
          <ApproachPanel strict submissionId={result.id} review={review} text={approach} onText={setApproach} />
        </Modal>
      )}
    </FocusLayout>
  );
}
