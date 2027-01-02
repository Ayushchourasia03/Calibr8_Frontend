import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, BookOpen, Check, Clock, Code2, Columns2, History, Keyboard, Lightbulb, Lock, LogIn, Maximize, MonitorPlay, NotebookPen, PenLine, Play, RefreshCw, Send, Shield, Sparkles, Video } from 'lucide-react';
import { useMe, useOpenAttempt, useProblem, useRevealHint, useReview, useRunSample, useSubmit } from '@/api/hooks';
import { endpoints } from '@/api/endpoints';
import { LANGUAGES, LEVEL_LABEL } from '@/config';
import { hintCost } from '@/lib/scoring';
import { signInPath } from '@/lib/auth';
import { pickLanguage } from '@/lib/language';
import { ALT_KEY, MOD_KEY, duration } from '@/lib/utils';
import { useElapsed, useHotkey, useLocalDataChange, useMediaQuery, usePageTitle, useSignInGate } from '@/hooks';
import { useSynced } from '@/api/sync';
import { drafts, notes } from '@/lib/localData';
import { AskedAt, ProblemTitle, Statement } from '@/features/problems';
import { Banner, Button, CodeView, ErrorBoundary, ErrorState, Field, IconButton, Kbd, List, Modal, PageSkeleton, Select, StateIcon, Tabs, Tag, TextArea, useToast } from '@/components/ui';
import { Logo } from '@/components/layout/Logo';
import { SectionMenu } from '@/components/layout/SectionMenu';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { cn } from '@/lib/utils';
import { ApproachPanel } from './Approach';
import { useApproachDraft } from './useApproachDraft';
import { CodeEditor } from './CodeEditor';
import { ResultDrawer } from './ResultDrawer';
import { PatternHints } from './HintPanel';
import { ReportProblem } from './ReportProblem';
import { useDragSize } from './useDragSize';
import { useNextProblem } from './useNextProblem';
import { VoiceNotes } from './VoiceNotes';

const LAST_LANG = '__lang';
const SIGN_IN_FOR = { run: 'Sign in to run your code', strict: 'Sign in for strict mode', dry: 'Sign in to visualize code' };

/** Opens (or reuses) the attempt for this problem. Mode is fixed at open. */
export function useAttempt(problemId, mode) {
  const { state } = useLocation();
  const { data: me, isPending } = useMe();
  const open = useOpenAttempt();
  const [attemptId, setAttemptId] = useState(state?.attemptId ?? null);
  const started = useRef(false);
  useEffect(() => {
    if (attemptId || started.current || isPending || !me) return; // guests browse without an attempt
    started.current = true;
    open.mutateAsync({ problemId, mode }).then((a) => setAttemptId(a.id), () => {});
  }, [attemptId, problemId, mode, open, me, isPending]);
  return attemptId;
}

/** Shown to the nearest point; the exact cost follows the scoring rule. */
const wholeCost = (problem, level) => Math.max(1, Math.round(hintCost(problem.basePoints, level)));

function Hints({ attemptId, problem }) {
  const reveal = useRevealHint();
  const [shown, setShown] = useState({});
  const [confirm, setConfirm] = useState(null);
  const open = async (h) => {
    const res = await reveal.mutateAsync({ attemptId, level: h.level });
    setShown((s) => ({ ...s, [h.level]: res.text }));
    setConfirm(null);
  };
  return (
    <>
      {problem.hints.length > 0 && <p className="text-[13px] text-muted">Each hint shows its cost before you open it. Costs come off this problem's score. Open them in order.</p>}
      <div className="grid gap-2">
        {problem.hints.map((h) => {
          const cost = wholeCost(problem, h.level);
          const canOpen = h.level === 1 || shown[h.level - 1];
          return (
            <div key={h.level} className="rounded-md border border-line bg-card">
              <div className="flex items-center gap-3 px-4 py-3">
                <Tag>{h.level}</Tag><b className="grow">{h.name}</b>
                {shown[h.level] ? <Tag tone="warn">−{cost} pts used</Tag> : (
                  <Button size="sm" variant="soft" disabled={!canOpen} onClick={() => setConfirm(h)}>Reveal · −{cost} pts</Button>
                )}
              </div>
              {shown[h.level] && <p className="m-0 px-4 pb-4 text-muted">{shown[h.level]}</p>}
            </div>
          );
        })}
      </div>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={`Open the ${confirm?.name.toLowerCase()} hint?`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button loading={reveal.isPending} onClick={() => open(confirm)}>Reveal for −{confirm && wholeCost(problem, confirm.level)} pts</Button></>}>
        <p className="text-muted">This lowers the most you can score on this problem. It also reduces the rating gain, never your base rating.</p>
      </Modal>
    </>
  );
}

/** Shown until a problem has its own hint ladder: something useful to do now, and what is coming. */
function HintsSoon({ problem }) {
  return (
    <div className="grid gap-3 text-[14px]">
      <div>
        <b>Hints for this problem are on the way</b>
        <p className="m-0 mt-1 text-[13px] text-muted">You will open them one at a time: a nudge, the idea, then the approach. Until then, try this order.</p>
      </div>
      <ol className="m-0 grid list-decimal gap-2 pl-5 text-[13.5px] text-muted">
        <li>Solve the first sample by hand and write each step down in <b className="text-fg">Notes</b>.</li>
        <li>Write the brute force. Passing the small tests already clears Tier 1.</li>
        <li>Find the repeated work, then look for a {problem.topic.name.toLowerCase()} idea that removes it.</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="soft" to={`/library/${problem.topic.slug}?view=practice`}><BookOpen size={14} aria-hidden="true" /> Easier {problem.topic.name} problems</Button>
        <Button size="sm" variant="ghost" to="/algorithms">Learn the patterns</Button>
      </div>
    </div>
  );
}

/** Ticks on its own, so a running clock never re-renders the editor. */
function Elapsed() {
  const seconds = useElapsed();
  return <span className="inline-flex items-center gap-1.5 text-[13px] text-muted tabular-nums" role="timer" aria-label="Time on question"><Clock size={14} aria-hidden="true" />{duration(seconds)}</span>;
}

function Notes({ problemId, title }) {
  const [text, setText] = useState(() => notes.get(problemId));
  const [saved, setSaved] = useState(true);
  // leaving this tab within a moment of typing must not lose the last words
  const latest = useRef({ text, saved });
  useEffect(() => { latest.current = { text, saved }; });
  useEffect(() => () => { if (!latest.current.saved) void endpoints.saveNote(problemId, latest.current.text); }, [problemId]);
  const addSpoken = (words) => {
    setText((t) => (t && !/\s$/.test(t) ? `${t} ${words}` : t + words));
    setSaved(false);
  };
  const synced = useSynced();
  // the same note, changed on another device, while nothing is being typed here
  useLocalDataChange((changed) => { if (saved && changed.includes(`note|${problemId}`)) setText(notes.get(problemId)); });
  useEffect(() => {
    if (saved) return;
    const id = setTimeout(() => endpoints.saveNote(problemId, text).then(() => setSaved(true)), 800);
    return () => clearTimeout(id);
  }, [text, saved, problemId]);
  return (
    <>
    <Field label="Your notes (private)" hint={saved ? <>{synced ? 'Saved to your account.' : 'Saved on this device.'} Find all your notes in <Link to="/revise?tab=notes">Revise</Link>. Hidden in strict mode.</> : 'Saving…'}>
      {(a) => <TextArea {...a} rows={8} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} />}
    </Field>
    <VoiceNotes problemId={problemId} title={title} onText={addSpoken} />
    </>
  );
}

/** Practice for tests that ask you to explain the solution in words: write it beside your code, then get it scored. */
function Approach({ problemId, submissionId, guest }) {
  const { state, pathname, search, hash } = useLocation();
  const [text, setText] = useApproachDraft(problemId);
  const review = useReview(submissionId, problemId);
  return (
    <div className="grid gap-3">
      <div>
        <h2 className="m-0 text-[17px]">Explain your approach</h2>
        <p className="m-0 mt-1 text-[13px] text-muted">Many companies now ask for this during the online test, next to the code. Practise it here and the AI scores it.</p>
      </div>
      <ApproachPanel submissionId={submissionId} review={review} text={text} onText={setText}
        note={guest ? <><Link to={signInPath({ state, pathname, search, hash })}>Sign in</Link> to get feedback.</> : submissionId ? 'An AI service reads your latest submission, this text and the question. Your name and email are not sent.' : 'Write it now if you like. Submit your code once to get feedback.'} />
    </div>
  );
}

/** One workspace per problem: moving to another problem starts clean (code, result, timer, attempt). */
export function SolvePage() {
  const { problemId } = useParams();
  return <SolveWorkspace key={problemId} problemId={problemId} />;
}

function SolveWorkspace({ problemId }) {
  const navigate = useNavigate();
  const q = useProblem(problemId);
  const attemptId = useAttempt(problemId, 'relaxed');
  const { data: me, isPending: mePending } = useMe();
  const guest = me === null;
  const [askSignIn, setAskSignIn] = useState(null); // what the guest was trying to do
  const gate = useSignInGate({ onGuest: () => setAskSignIn((v) => v ?? 'run') });
  const toast = useToast();
  const loc = useLocation();
  const run = useRunSample();
  const submit = useSubmit();
  usePageTitle(q.data?.title);
  const [lang, setLangState] = useState(null);
  const [code, setCode] = useState(null);
  const [leftTab, setLeftTab] = useState('statement');
  const [view, setView] = useState('tests');
  const [drawerOpen, setDrawerOpen] = useState(false); // opens with the first result, so the code starts with the full height
  const [pane, setPane] = useState('both'); // problem | both | code
  const [lastSubmit, setLastSubmit] = useState(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [past, setPast] = useState(null); // the earlier submission being read
  const short = useMediaQuery('(max-height: 820px)'); // laptops: the code keeps at least 20 lines with a result open
  const [strictAsk, setStrictAsk] = useState(false);
  const goStrict = gate(() => setStrictAsk(true));
  const splitRef = useRef(null);
  const editorColRef = useRef(null);
  const split = useDragSize({ key: 'solve.split', initial: 46, min: 22, max: 76, axis: 'x', containerRef: splitRef });
  const drawer = useDragSize({ key: 'solve.drawer', initial: short ? 26 : 34, min: 16, max: 75, axis: 'y', containerRef: editorColRef });

  const p = q.data;
  const languages = p?.languages ?? LANGUAGES;
  const starterFor = (l) => drafts.get(problemId, l) ?? p?.starterCode?.[l] ?? '';
  // First language, chosen once the problem and the account are both known: the one you last
  // wrote this problem in, then your preferred one, then any that has starter code.
  useEffect(() => {
    if (!p || mePending || lang) return;
    const offered = p.languages ?? LANGUAGES;
    const last = drafts.get(problemId, LAST_LANG);
    const first = offered.includes(last) ? last : pickLanguage(offered, me?.preferredLanguage, p.starterCode);
    setLangState(first);
    setCode(drafts.get(problemId, first) ?? p.starterCode?.[first] ?? '');
  }, [p, mePending, lang, me?.preferredLanguage, problemId]);

  // Code from another device arrives after the page opened: show it, unless you already typed here.
  const typed = useRef(false);
  useLocalDataChange((changed) => { if (!typed.current && changed.some((c) => c.startsWith(`draft|${problemId}.`))) setLangState(null); });

  // Drafts save on this device a moment after you stop typing, and again when the page goes away.
  const unsaved = useRef(null);
  const save = useCallback(() => {
    if (!unsaved.current) return;
    const { language, text } = unsaved.current;
    unsaved.current = null;
    drafts.set(problemId, language, text);
    drafts.set(problemId, LAST_LANG, language);
    if (attemptId) Promise.resolve(endpoints.saveDraft(attemptId, text, language)).catch(() => {});
  }, [problemId, attemptId]);
  const edit = (text) => {
    typed.current = true;
    setCode(text);
    unsaved.current = { language: lang, text };
  };
  useEffect(() => {
    const id = setTimeout(save, 800);
    return () => clearTimeout(id);
  }, [code, save]);
  useEffect(() => {
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [save]);

  const setLang = (l) => {
    save();
    setLangState(l);
    setCode(starterFor(l));
    drafts.set(problemId, LAST_LANG, l);
  };
  /** Puts code in the editor together with its language, and saves it as the draft. */
  const put = (l, text) => {
    setLangState(l);
    setCode(text);
    drafts.set(problemId, l, text);
    drafts.set(problemId, LAST_LANG, l);
  };
  // Undo can come after more typing or a language change, so both undos save first and restore the language too.
  const resetCode = () => {
    const before = code;
    unsaved.current = null;
    drafts.clear(problemId, lang);
    setCode(p.starterCode?.[lang] ?? '');
    toast('Back to the starter code', { tone: 'info', action: { label: 'Undo', onClick: () => { save(); put(lang, before); } } });
  };
  const loadPast = (a) => {
    save();
    const before = { lang, code };
    const replaced = drafts.get(problemId, a.language);
    put(a.language, a.code);
    toast('Loaded into the editor', { tone: 'info', action: { label: 'Undo', onClick: () => { save(); if (replaced != null) drafts.set(problemId, a.language, replaced); else drafts.clear(problemId, a.language); put(before.lang, before.code); } } });
  };
  const noSamples = !p?.samples?.length;

  const showResult = () => {
    setPane((v) => (v === 'problem' ? 'both' : v));
    setView('result');
    setDrawerOpen(true);
    drawer.ensure(short ? 26 : 46);
  };
  const doRun = gate(() => {
    if (!attemptId || noSamples || run.isPending || submit.isPending) return;
    showResult();
    submit.reset();
    setLastSubmit(null);
    run.mutate({ attemptId, code, language: lang });
  });
  const doSubmit = gate(async () => {
    if (!attemptId || run.isPending || submit.isPending) return;
    showResult();
    run.reset();
    setLastSubmit(null);
    try {
      const res = await submit.mutateAsync({ attemptId, code, language: lang });
      if (res.verdict === 'accepted') drawer.ensure(62); // room for the whole celebration panel
      setLastSubmit(res);
    } catch {
      /* shown in the result drawer */
    }
  });
  const next = useNextProblem(p, lastSubmit?.verdict === 'accepted');
  useHotkey("mod+'", doRun, { allowInInputs: true });
  useHotkey('mod+enter', doSubmit, { allowInInputs: true });
  const showPanel = (tab) => {
    setPane((v) => (v === 'code' ? 'both' : v));
    setLeftTab(tab);
  };
  useHotkey('alt+h', () => showPanel('hints'), { allowInInputs: true });

  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isPending || !p || !lang) return <PageSkeleton />;

  const solved = lastSubmit?.verdict === 'accepted';
  const waiting = mePending || (!!me && !attemptId); // the account or the attempt is still loading
  const signInTo = (what) => () => setAskSignIn(what);
  const leftTabs = [
    { id: 'statement', label: 'Statement', icon: BookOpen, content: <><ProblemTitle p={p} /><Statement blocks={p.statement} /><AskedAt key={problemId} problemId={problemId} className="mt-5" /><ProblemDetails p={p} signedIn={!!me} loc={loc} /></> },
    { id: 'hints', label: 'Hints', icon: Lightbulb, content: !p.hints?.length ? <PatternHints problemId={problemId} fallback={<HintsSoon problem={p} />} /> : attemptId ? <Hints attemptId={attemptId} problem={p} /> : !me ? <p className="text-[13px] text-muted"><Link to={signInPath(loc)}>Sign in</Link> to use the hint ladder on this problem.</p> : null },
    ...(solved && p.explanation?.length ? [{ id: 'solution', label: 'Solution', icon: Sparkles, content: <Solution p={p} /> }] : []),
    { id: 'approach', label: 'Approach', icon: PenLine, content: <Approach problemId={problemId} guest={guest} submissionId={guest ? undefined : lastSubmit?.id ?? p.attempts.find((a) => a.mode !== 'strict')?.id} /> },
    { id: 'notes', label: 'Notes', icon: NotebookPen, content: <Notes problemId={problemId} title={p.title} /> },
    ...(guest ? [] : [{
      id: 'subs', label: 'Submissions', icon: History, content: (
        p.attempts.length ? (
          <List>
            {p.attempts.map((a) => (
              <div key={a.id} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
                <Tag tone={a.tier === 3 ? 'ok' : 'warn'}>Tier {a.tier}</Tag><span className="grow">{a.verdict}{a.points ? ` · +${a.points} pts` : ''} · {a.language}</span><span className="text-[13px] text-muted">{a.at ? new Date(a.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : a.when}</span>
                {a.code && <Button size="sm" variant="soft" onClick={() => setPast(a)}>View code</Button>}
              </div>
            ))}
          </List>
        ) : <p className="text-[13px] text-muted">No submissions yet.</p>
      ),
    }]),
  ];

  const toolBtn = 'grid size-8 cursor-pointer place-items-center rounded-[9px] text-muted transition-colors hover:bg-fill-2 hover:text-fg';

  return (
    <div className="flex flex-col gap-2.5 lg:h-[calc(100vh-16px)] lg:min-h-[480px] lg:gap-1.5">
      {/* ---- slim header: where you are, how long, mode, actions ---- */}
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] border border-line bg-card px-2.5 py-2 shadow-card card-glass lg:flex-nowrap lg:py-1">
        <SectionMenu className="max-lg:hidden" />
        <Logo compact className="max-lg:hidden" />
        <IconButton label="Back to problems" to="/problems" className="size-9"><ArrowLeft size={17} aria-hidden="true" /></IconButton>
        <span className="grow" />
        <PaneSwitch value={pane} onChange={setPane} />
        <Elapsed />
        <ModeSwitch onStrict={guest ? signInTo('strict') : goStrict} />
        <span className="h-6 w-px bg-line max-sm:hidden" aria-hidden="true" />
        <Button size="sm" variant="ghost" onClick={doRun} loading={run.isPending} disabled={waiting || noSamples || submit.isPending} title={noSamples ? 'This problem has no sample tests yet. Submit to be judged.' : `Run sample tests (${MOD_KEY} + ')`}><Play size={14} aria-hidden="true" /> Run</Button>
        <Button size="sm" onClick={doSubmit} loading={submit.isPending} disabled={waiting || run.isPending} title={`Submit (${MOD_KEY} + Enter)`}><Send size={14} aria-hidden="true" /> Submit</Button>
        <span className="max-lg:hidden"><ThemeToggle /></span>
      </header>

      {guest && (
        <p className="m-0 flex shrink-0 flex-wrap items-center gap-x-2 rounded-[12px] border border-line bg-fill px-3.5 py-2 text-[13px] text-muted">
          <LogIn size={14} aria-hidden="true" /> You’re browsing as a guest. Write your code freely; it stays on this device.
          <Link to={signInPath(loc)} className="font-semibold">Sign in to run it</Link>
        </p>
      )}

      {/* ---- workspace: problem | handle | editor + console ---- */}
      <div ref={splitRef} className="flex min-h-0 flex-1 gap-0 max-lg:flex-col max-lg:gap-2.5">
        {/* both stay mounted, so switching never loses a scroll position, a recording or the editor's undo */}
            <section
              className={cn('flex min-h-0 flex-col overflow-hidden rounded-[14px] border border-line bg-card shadow-card max-lg:max-h-[70vh]', pane === 'problem' ? 'lg:flex-1' : 'lg:w-[var(--w)] lg:shrink-0', pane === 'code' && 'lg:hidden')}
              style={{ '--w': `${split.size}%` }}
              aria-label="Problem"
            >
              <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_bottom,#000_calc(100%-24px),transparent)]', pane === 'problem' && 'lg:px-[max(20px,calc(50%-520px))] lg:text-[16.5px]', '[&>div>[role=tablist]]:sticky [&>div>[role=tablist]]:top-0 [&>div>[role=tablist]]:z-10 [&>div>[role=tablist]]:bg-card [&>div>[role=tablist]]:flex-nowrap [&>div>[role=tablist]]:overflow-x-auto [&>div>[role=tablist]]:[scrollbar-width:none] [&_[role=tab]]:shrink-0 [&_[role=tab]]:whitespace-nowrap')}>
                <ErrorBoundary resetKey={leftTab}><Tabs variant="underline" label="Problem panels" value={leftTab} onChange={setLeftTab} tabs={leftTabs} /></ErrorBoundary>
              </div>
            </section>
            <div
              {...split.handleProps}
              aria-label="Resize problem and editor"
              title="Drag to resize. Double-click to reset."
              className={cn('group relative z-10 w-2 shrink-0 cursor-col-resize outline-none max-lg:hidden', pane !== 'both' && 'hidden')}
            >
              <span className={cn('absolute inset-y-6 left-1/2 w-[3px] -translate-x-1/2 rounded-full transition-colors', split.dragging ? 'bg-accent' : 'bg-transparent group-hover:bg-line-strong group-focus-visible:bg-accent')} />
            </div>

        <section ref={editorColRef} className={cn('flex min-h-[560px] min-w-0 flex-1 flex-col overflow-hidden rounded-[14px] border border-line-strong bg-code shadow-card lg:min-h-0', pane === 'problem' && 'lg:hidden')} aria-label="Editor">
          <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-fill px-2 py-1.5 short:py-0.5">
            <label htmlFor="lang" className="sr-only">Language</label>
            <Select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} className="h-8 min-h-0 w-auto py-0 text-[13px]">
              {languages.map((l) => <option key={l}>{l}</option>)}
            </Select>
            <span className="inline-flex items-center gap-1.5 px-1.5 text-[12px] text-subtle max-sm:hidden"><Check size={13} aria-hidden="true" />{guest ? 'Saved on this device' : 'Draft autosaves'}</span>
            <span className="grow" />
            <Link to={`/solve/${problemId}/dry-run`} title="Watch code run one line at a time and see every variable change" state={{ attemptId }} onClick={guest ? (e) => { e.preventDefault(); setAskSignIn('dry'); } : undefined} className="inline-flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-semibold text-muted no-underline hover:bg-fill-2 hover:text-fg"><MonitorPlay size={14} aria-hidden="true" />Visualize code</Link>
            <button type="button" className={toolBtn} title="Reset to starter code" aria-label="Reset code" onClick={resetCode}><RefreshCw size={15} aria-hidden="true" /></button>
            <button type="button" className={toolBtn} title="Keyboard shortcuts" aria-label="Keyboard shortcuts" onClick={() => setShortcuts(true)}><Keyboard size={15} aria-hidden="true" /></button>
          </div>
          <div className="max-lg:h-[max(300px,45vh)] max-lg:shrink-0 lg:min-h-0 lg:flex-1">
            <ErrorBoundary message="The editor ran into a problem. Your draft is saved on this device."><CodeEditor value={code ?? ''} onChange={edit} language={lang} height="100%" /></ErrorBoundary>
          </div>
          <div className="shrink-0 border-t border-line bg-card" style={drawerOpen ? { height: `${drawer.size}%` } : undefined}>
            <ErrorBoundary resetKey={view}><ResultDrawer
              p={p}
              problemId={problemId}
              view={view}
              setView={setView}
              open={drawerOpen}
              onToggle={setDrawerOpen}
              run={run}
              submit={submit}
              lastSubmit={lastSubmit}
              signedIn={!!me}
              next={solved ? next : undefined}
              onSignIn={signInTo('run')}
              onSolution={() => showPanel('solution')}
              onApproach={() => showPanel('approach')}
              handle={drawerOpen && (
                <div {...drawer.handleProps} aria-label="Resize console" className="group relative -mt-1.5 h-3 shrink-0 cursor-row-resize outline-none">
                  <span className={cn('absolute top-1/2 left-1/2 h-[3px] w-10 -translate-1/2 rounded-full transition-colors', drawer.dragging ? 'bg-accent' : 'bg-line group-hover:bg-line-strong group-focus-visible:bg-accent')} />
                </div>
              )}
            /></ErrorBoundary>
          </div>
        </section>
      </div>

      <Modal open={strictAsk} onClose={() => setStrictAsk(false)} title="Switch to strict mode?" center icon={<StateIcon icon={Shield} tone="danger" />}
        footer={<><Button variant="ghost" onClick={() => setStrictAsk(false)}>Stay relaxed</Button><Button variant="danger" onClick={() => navigate(`/solve/${problemId}/strict`)}><Maximize size={16} aria-hidden="true" /> Open in strict · 1.5×</Button></>}>
        <p className="text-muted">Fullscreen, no hints, no code visualizer and no outside paste. You only see the verdict and the tier you reached. Clean solves are verified on your profile.</p>
        <Banner icon={Lock} className="mt-3"><span className="text-[13px]">Strict locks once the question opens in it, so it can't be picked only for questions you already know.</span></Banner>
      </Modal>
      <Modal
        open={!!askSignIn}
        onClose={() => setAskSignIn(null)}
        title={SIGN_IN_FOR[askSignIn] ?? SIGN_IN_FOR.run}
        size="sm"
        footer={<><Button variant="ghost" to={signInPath(loc, 'signup')}>Create account</Button><Button to={signInPath(loc)}>Log in</Button></>}
      >
        <p className="m-0 text-muted">Your code is saved on this device. After you sign in you come straight back here and it will be waiting.</p>
      </Modal>
      <Modal open={!!past} onClose={() => setPast(null)} title={past ? `Your ${past.language} code · ${past.verdict}` : ''} size="lg"
        footer={<><Button variant="ghost" onClick={() => setPast(null)}>Close</Button><Button onClick={() => { loadPast(past); setPast(null); }}>Load into the editor</Button></>}>
        <p className="text-[13px] text-muted">Read only. Loading it replaces what is in the editor now; you can undo that.</p>
        <CodeView code={past?.code ?? ''} lang={past?.language === 'Python3' ? 'python' : undefined} label="Submitted code" className="max-h-[50vh] overflow-auto" />
      </Modal>
      <Modal open={shortcuts} onClose={() => setShortcuts(false)} title="Keyboard shortcuts" size="sm">
        <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm">
          {[[`${MOD_KEY} '`, 'Run sample'], [`${MOD_KEY} Enter`, 'Submit'], [`${ALT_KEY} H`, 'Open hints'], [`${MOD_KEY} /`, 'Comment or uncomment the line'], [`${MOD_KEY} F`, 'Find in your code'], [`${ALT_KEY} ↑ ↓`, 'Move the line up or down'], ['/', 'Search the site (outside the editor)'], ['Esc', 'Close dialog']].map(([k, v]) => <Fragment key={k}><dt><Kbd>{k}</Kbd></dt><dd className="m-0 font-semibold">{v}</dd></Fragment>)}
        </dl>
      </Modal>
    </div>
  );
}

/** Brute force → better → optimal, shown in the problem panel once you have solved it. */
function Solution({ p }) {
  return (
    <div className="grid gap-3">
      <p className="m-0 text-[13px] text-muted">From brute force to optimal, with the thinking in between.</p>
      {p.explanation.map((e) => (
        <div key={e.tier} className="rounded-[12px] border border-line bg-card-2 p-4">
          <div className="mb-1.5 flex flex-wrap items-center gap-2"><Tag tone={e.tier === 3 ? 'ok' : 'default'}>Tier {e.tier}</Tag><b>{e.title}</b><span className="font-mono text-[12.5px] text-muted">{e.complexity}</span></div>
          <p className="m-0 text-[14px] leading-relaxed text-muted">{e.text}</p>
        </div>
      ))}
    </div>
  );
}

const PANES = [['problem', 'Problem only', BookOpen], ['both', 'Problem and code', Columns2], ['code', 'Code only', Code2]];

/** Gives the whole width to the problem or to the code. Phones stack the two, so it is not needed there. */
function PaneSwitch({ value, onChange }) {
  return (
    <div role="group" aria-label="Show" className="inline-flex shrink-0 gap-0.5 rounded-pill border border-line bg-fill p-0.5 max-lg:hidden">
      {PANES.map(([id, label, I]) => (
        <button key={id} type="button" aria-label={label} title={label} aria-pressed={value === id} onClick={() => onChange(id)} className={cn('grid h-8 w-9 cursor-pointer place-items-center rounded-pill transition-colors', value === id ? 'bg-card-solid text-fg shadow-seg ring-1 ring-line-strong' : 'text-muted hover:text-fg')}>
          <I size={15} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

/** Relaxed / strict switch in the problem header. Relaxed is where you are; strict opens the fullscreen workspace. */
function ModeSwitch({ onStrict }) {
  const opt = 'inline-flex h-9 items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-semibold whitespace-nowrap transition lg:h-7';
  return (
    <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-pill border border-line-strong bg-card-2 p-1 lg:p-0.5">
      <button type="button" role="radio" aria-checked="true" className={cn(opt, 'bg-grad text-on-accent shadow-btn')}>
        <Lightbulb size={14} aria-hidden="true" /> Relaxed<span className="lg:max-xl:hidden"> · 1.0×</span>
      </button>
      <button type="button" role="radio" aria-checked="false" onClick={onStrict} className={cn(opt, 'cursor-pointer text-muted hover:text-danger')}>
        <Shield size={14} aria-hidden="true" /> Strict<span className="lg:max-xl:hidden"> · 1.5×</span>
      </button>
    </div>
  );
}

/** Past attempts and related material, shown under the statement. */
function ProblemDetails({ p, signedIn, loc }) {
  return (
    <div className="mt-8 grid gap-4 border-t border-line pt-6">
      {signedIn && <ReportProblem problemId={p.id} />}
      <div>
        <h2 className="mb-3 text-[17px]">Your attempts</h2>
        {p.attempts.length ? (
          <List>
            {p.attempts.slice(0, 6).map((a) => (
              <div key={a.id} className="flex w-full items-center gap-3">
                <span className={`grid size-[22px] place-items-center rounded-full ${a.tier === 3 ? 'bg-success-bg text-success' : 'bg-warn-bg text-warn'}`}>{a.tier === 3 ? <Check size={13} aria-hidden="true" /> : <RefreshCw size={12} aria-hidden="true" />}</span>
                <div className="grow"><b>Tier {a.tier} · {a.verdict}</b><div className="text-[13px] text-muted">{a.mode === 'strict' ? 'Strict' : 'Relaxed'} · {a.language}</div></div>
                <span className="tabular-nums">{a.points ? `+${a.points}` : ''}</span>
              </div>
            ))}
          </List>
        ) : signedIn ? <p className="m-0 text-[13px] text-muted">No attempts yet.</p> : (
          <p className="m-0 text-[13px] text-muted"><Link to={signInPath(loc)}>Sign in</Link> to solve this and keep track of your attempts.</p>
        )}
      </div>
      <div>
        <h2 className="mb-2 text-[17px]">Before you start</h2>
        <Button variant="link" to={`/library/${p.topic.slug}?view=practice`}><BookOpen size={15} aria-hidden="true" /> More {p.topic.name} problems</Button>
        {p.videoTopic && <><br /><Button variant="link" to={`/videos/${p.videoTopic}`} className="mt-2"><Video size={15} aria-hidden="true" /> Concept video</Button></>}
      </div>
    </div>
  );
}
