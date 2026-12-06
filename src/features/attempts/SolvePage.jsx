import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, BookOpen, Check, Clock, History, Keyboard, Lightbulb, Lock, Maximize, Maximize2, Minimize2, NotebookPen, Play, RefreshCw, Send, Shield, Sparkles, Video } from 'lucide-react';
import { useMe, useOpenAttempt, useProblem, useRevealHint, useRunSample, useSubmit } from '@/api/hooks';
import { endpoints } from '@/api/endpoints';
import { LANGUAGES, LEVEL_LABEL } from '@/config';
import { hintCost } from '@/lib/scoring';
import { signInPath } from '@/lib/auth';
import { duration } from '@/lib/utils';
import { useElapsed, useHotkey, useSignInGate } from '@/hooks';
import { drafts, notes } from '@/lib/localData';
import { Statement } from '@/features/problems';
import { Banner, Button, ErrorState, Field, IconButton, Kbd, List, Modal, PageSkeleton, Select, Tabs, Tag, TextArea } from '@/components/ui';
import { cn } from '@/lib/utils';
import { CodeEditor } from './CodeEditor';
import { useAttemptSignals } from './signals';
import { ResultDrawer } from './ResultDrawer';
import { useDragSize } from './useDragSize';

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
    open.mutateAsync({ problemId, mode }).then((a) => setAttemptId(a.id));
  }, [attemptId, problemId, mode, open, me, isPending]);
  return attemptId;
}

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
      {problem.hints.length === 0 && <p className="text-[13px] text-muted">There are no hints for this problem yet. Try the Notes tab to write down your idea, or run the sample tests to check your thinking.</p>}
      {problem.hints.length > 0 && <p className="text-[13px] text-muted">Each hint shows its cost before you open it. Costs come off this problem's score. Open them in order.</p>}
      <div className="grid gap-2">
        {problem.hints.map((h) => {
          const cost = hintCost(problem.basePoints, h.level);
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
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button loading={reveal.isPending} onClick={() => open(confirm)}>Reveal for −{confirm && hintCost(problem.basePoints, confirm.level)} pts</Button></>}>
        <p className="text-muted">This lowers the most you can score on this problem. It also reduces the rating gain, never your base rating.</p>
      </Modal>
    </>
  );
}

function Notes({ problemId }) {
  const [text, setText] = useState(() => notes.get(problemId));
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    if (saved) return;
    const id = setTimeout(() => endpoints.saveNote(problemId, text).then(() => setSaved(true)), 800);
    return () => clearTimeout(id);
  }, [text, saved, problemId]);
  return (
    <Field label="Your notes (private)" hint={saved ? 'Saved to your revisit list. Hidden in strict mode.' : 'Saving…'}>
      {(a) => <TextArea {...a} rows={8} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} />}
    </Field>
  );
}

export function SolvePage() {
  const { problemId } = useParams();
  const navigate = useNavigate();
  const q = useProblem(problemId);
  const attemptId = useAttempt(problemId, 'relaxed');
  const signals = useAttemptSignals(attemptId);
  const { data: me } = useMe();
  const gate = useSignInGate();
  const loc = useLocation();
  const run = useRunSample();
  const submit = useSubmit();
  const elapsed = useElapsed();
  const [lang, setLangState] = useState(null);
  const [code, setCode] = useState(null);
  const [leftTab, setLeftTab] = useState('statement');
  const [view, setView] = useState('tests');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(true);
  const [lastSubmit, setLastSubmit] = useState(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [strictAsk, setStrictAsk] = useState(false);
  const goStrict = gate(() => setStrictAsk(true));
  const splitRef = useRef(null);
  const editorColRef = useRef(null);
  const split = useDragSize({ key: 'solve.split', initial: 42, min: 24, max: 64, axis: 'x', containerRef: splitRef });
  const drawer = useDragSize({ key: 'solve.drawer', initial: 34, min: 16, max: 75, axis: 'y', containerRef: editorColRef });

  const p = q.data;
  const languages = p?.languages ?? LANGUAGES;
  const starterFor = (l) => drafts.get(problemId, l) ?? p?.starterCode?.[l] ?? '';
  // first language: your preferred one when this problem supports it
  useEffect(() => {
    if (!p || lang) return;
    const first = languages.includes(me?.preferredLanguage) ? me.preferredLanguage : languages[0];
    setLangState(first);
    setCode(starterFor(first));
  }, [p, me?.preferredLanguage]); // eslint-disable-line react-hooks/exhaustive-deps
  const setLang = (l) => {
    if (code != null && lang) drafts.set(problemId, lang, code);
    setLangState(l);
    setCode(starterFor(l));
  };
  // draft autosave
  useEffect(() => {
    if (!attemptId || code == null || !lang) return;
    const id = setTimeout(() => endpoints.saveDraft(attemptId, code, lang), 3_000);
    return () => clearTimeout(id);
  }, [attemptId, code, lang]);

  const showResult = () => {
    setView('result');
    setDrawerOpen(true);
    drawer.ensure(46);
  };
  const doRun = gate(() => {
    if (!attemptId || run.isPending || submit.isPending) return;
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
  const { noteHintView } = signals;
  useEffect(() => {
    if (leftTab === 'hints') noteHintView();
  }, [leftTab, noteHintView]);
  useHotkey("mod+'", doRun, { allowInInputs: true });
  useHotkey('mod+enter', doSubmit, { allowInInputs: true });
  useHotkey('alt+h', () => { setLeftOpen(true); setLeftTab('hints'); }, { allowInInputs: true });

  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isPending || !p || !lang) return <PageSkeleton />;

  const solved = lastSubmit?.verdict === 'accepted';
  const leftTabs = [
    { id: 'statement', label: 'Statement', icon: BookOpen, content: <><Statement blocks={p.statement} /><ProblemDetails p={p} signedIn={!!me} loc={loc} /></> },
    { id: 'hints', label: 'Hints', icon: Lightbulb, content: attemptId ? <Hints attemptId={attemptId} problem={p} /> : !me ? <p className="text-[13px] text-muted"><Link to={signInPath(loc)}>Sign in</Link> to use the hint ladder on this problem.</p> : null },
    ...(solved && p.explanation?.length ? [{ id: 'solution', label: 'Solution', icon: Sparkles, content: <Solution p={p} /> }] : []),
    { id: 'notes', label: 'Notes', icon: NotebookPen, content: <Notes problemId={problemId} /> },
    {
      id: 'subs', label: 'Submissions', icon: History, content: (
        p.attempts.length ? (
          <List>
            {p.attempts.map((a) => (
              <div key={a.id} className="flex w-full items-center gap-3">
                <Tag tone={a.tier === 3 ? 'ok' : 'warn'}>Tier {a.tier}</Tag><span className="grow">{a.verdict}{a.points ? ` · +${a.points} pts` : ''} · {a.language}</span><span className="text-[13px] text-muted">{a.at ? new Date(a.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : a.when}</span>
              </div>
            ))}
          </List>
        ) : <p className="text-[13px] text-muted">No submissions from this device yet.</p>
      ),
    },
  ];

  const toolBtn = 'grid size-8 cursor-pointer place-items-center rounded-[9px] text-muted transition-colors hover:bg-fill-2 hover:text-fg';

  return (
    <div className="flex flex-col gap-2.5 lg:h-[calc(100vh-118px)] lg:min-h-[600px]">
      {/* ---- slim header: where you are, how long, mode, actions ---- */}
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] border border-line bg-card px-2.5 py-2 shadow-card glass">
        <IconButton label="Back to problems" to="/problems" className="size-9"><ArrowLeft size={17} aria-hidden="true" /></IconButton>
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="m-0 truncate text-[17px] leading-tight">{p.number ? `${p.number}. ` : ''}{p.title}</h1>
          <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag>
          <Link to={`/library/${p.topic.slug}`} className="no-underline max-md:hidden"><Tag tone="accent">{p.topic.name}</Tag></Link>
          <Tag title="Clear all 3 test tiers (brute force, better, optimal) for full points on your first solve" className="max-lg:hidden">{p.basePoints} pts</Tag>
        </div>
        <span className="grow" />
        <span className="inline-flex items-center gap-1.5 text-[13px] text-muted tabular-nums" aria-label="Time on question"><Clock size={14} aria-hidden="true" />{duration(elapsed)}</span>
        <ModeSwitch onStrict={goStrict} />
        <span className="h-6 w-px bg-line max-sm:hidden" aria-hidden="true" />
        <Button size="sm" variant="ghost" onClick={doRun} loading={run.isPending} title="Run sample tests (Ctrl + ')"><Play size={14} aria-hidden="true" /> Run</Button>
        <Button size="sm" onClick={doSubmit} loading={submit.isPending} title="Submit (Ctrl + Enter)"><Send size={14} aria-hidden="true" /> Submit</Button>
      </header>

      {/* ---- workspace: problem | handle | editor + console ---- */}
      <div ref={splitRef} className="flex min-h-0 flex-1 gap-0 max-lg:flex-col max-lg:gap-2.5">
        {leftOpen && (
          <>
            <section
              className="flex min-h-0 flex-col overflow-hidden rounded-[14px] border border-line bg-card shadow-card max-lg:max-h-[70vh] lg:w-[var(--w)] lg:shrink-0"
              style={{ '--w': `${split.size}%` }}
              aria-label="Problem"
            >
              <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 [&>div>[role=tablist]]:sticky [&>div>[role=tablist]]:top-0 [&>div>[role=tablist]]:z-10 [&>div>[role=tablist]]:bg-card [&>div>[role=tablist]]:flex-nowrap [&>div>[role=tablist]]:overflow-x-auto [&>div>[role=tablist]]:[scrollbar-width:none] [&_[role=tab]]:shrink-0 [&_[role=tab]]:whitespace-nowrap">
                <Tabs variant="underline" label="Problem panels" value={leftTab} onChange={setLeftTab} tabs={leftTabs} />
              </div>
            </section>
            <div
              {...split.handleProps}
              aria-label="Resize problem and editor"
              className="group relative z-10 w-2.5 shrink-0 cursor-col-resize outline-none max-lg:hidden"
            >
              <span className={cn('absolute inset-y-6 left-1/2 w-[3px] -translate-x-1/2 rounded-full transition-colors', split.dragging ? 'bg-accent' : 'bg-transparent group-hover:bg-line-strong group-focus-visible:bg-accent')} />
            </div>
          </>
        )}

        <section ref={editorColRef} className="flex min-h-[560px] min-w-0 flex-1 flex-col overflow-hidden rounded-[14px] border border-line-strong bg-code shadow-card lg:min-h-0" aria-label="Editor">
          <div className="flex shrink-0 items-center gap-1.5 border-b border-line bg-fill px-2 py-1.5">
            <label htmlFor="lang" className="sr-only">Language</label>
            <Select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} className="h-8 min-h-0 w-auto py-0 text-[13px]">
              {languages.map((l) => <option key={l}>{l}</option>)}
            </Select>
            <span className="inline-flex items-center gap-1.5 px-1.5 text-[12px] text-subtle max-sm:hidden"><Check size={13} aria-hidden="true" />Draft autosaves</span>
            <span className="grow" />
            <Link to={`/solve/${problemId}/dry-run`} state={{ attemptId }} className="inline-flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-semibold text-muted no-underline hover:bg-fill-2 hover:text-fg"><Play size={13} aria-hidden="true" />Dry run</Link>
            <button type="button" className={toolBtn} title="Reset to starter code" aria-label="Reset code" onClick={() => { drafts.set(problemId, lang, null); setCode(p.starterCode?.[lang] ?? ''); }}><RefreshCw size={15} aria-hidden="true" /></button>
            <button type="button" className={toolBtn} title="Keyboard shortcuts" aria-label="Keyboard shortcuts" onClick={() => setShortcuts(true)}><Keyboard size={15} aria-hidden="true" /></button>
            <button type="button" className={cn(toolBtn, 'max-lg:hidden')} title={leftOpen ? 'Hide the problem (wider editor)' : 'Show the problem'} aria-label={leftOpen ? 'Hide problem panel' : 'Show problem panel'} aria-pressed={!leftOpen} onClick={() => setLeftOpen((v) => !v)}>
              {leftOpen ? <Maximize2 size={15} aria-hidden="true" /> : <Minimize2 size={15} aria-hidden="true" />}
            </button>
          </div>
          <div className="min-h-[300px] flex-1 lg:min-h-0">
            <CodeEditor value={code ?? ''} onChange={setCode} language={lang} height="100%" onMount={signals.onEditorMount} />
          </div>
          <div className="shrink-0 border-t border-line bg-card" style={drawerOpen ? { height: `${drawer.size}%` } : undefined}>
            <ResultDrawer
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
              onSolution={() => { setLeftOpen(true); setLeftTab('solution'); }}
              handle={drawerOpen && (
                <div {...drawer.handleProps} aria-label="Resize console" className="group relative -mt-1.5 h-3 shrink-0 cursor-row-resize outline-none">
                  <span className={cn('absolute top-1/2 left-1/2 h-[3px] w-10 -translate-1/2 rounded-full transition-colors', drawer.dragging ? 'bg-accent' : 'bg-line group-hover:bg-line-strong group-focus-visible:bg-accent')} />
                </div>
              )}
            />
          </div>
        </section>
      </div>

      <Modal open={strictAsk} onClose={() => setStrictAsk(false)} title="Switch to strict mode?" icon={Shield}
        footer={<><Button variant="ghost" onClick={() => setStrictAsk(false)}>Stay relaxed</Button><Button variant="danger" onClick={() => navigate(`/solve/${problemId}/strict`)}><Maximize size={16} aria-hidden="true" /> Open in strict · 1.5×</Button></>}>
        <p className="text-muted">Fullscreen, no hints, no dry run and no outside paste. You only see the verdict and the tier you reached. Clean solves are verified on your profile.</p>
        <Banner icon={Lock} className="mt-3"><span className="text-[13px]">Strict locks once the question opens in it, so it can't be picked only for questions you already know.</span></Banner>
      </Modal>
      <Modal open={shortcuts} onClose={() => setShortcuts(false)} title="Keyboard shortcuts" size="sm">
        <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm">
          {[["Ctrl '", 'Run sample'], ['Ctrl Enter', 'Submit'], ['Alt H', 'Open hints'], ['/', 'Search'], ['Esc', 'Close dialog']].map(([k, v]) => <Fragment key={k}><dt><Kbd>{k}</Kbd></dt><dd className="m-0 font-semibold">{v}</dd></Fragment>)}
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

/** Relaxed / strict switch in the problem header. Relaxed is where you are; strict opens the fullscreen workspace. */
function ModeSwitch({ onStrict }) {
  const opt = 'inline-flex h-9 items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-semibold transition';
  return (
    <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-pill border border-line-strong bg-card-2 p-1">
      <button type="button" role="radio" aria-checked="true" className={cn(opt, 'bg-grad text-on-accent shadow-btn')}>
        <Lightbulb size={14} aria-hidden="true" /> Relaxed · 1.0×
      </button>
      <button type="button" role="radio" aria-checked="false" onClick={onStrict} className={cn(opt, 'cursor-pointer text-muted hover:text-danger')}>
        <Shield size={14} aria-hidden="true" /> Strict · 1.5×
      </button>
    </div>
  );
}

/** Past attempts and related material, shown under the statement. */
function ProblemDetails({ p, signedIn, loc }) {
  return (
    <div className="mt-8 grid gap-4 border-t border-line pt-6">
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
        <Button variant="link" to={`/library/${p.topic.slug}`}><BookOpen size={15} aria-hidden="true" /> More {p.topic.name} problems</Button>
        {p.videoTopic && <><br /><Button variant="link" to={`/videos/${p.videoTopic}`} className="mt-2"><Video size={15} aria-hidden="true" /> Concept video</Button></>}
      </div>
    </div>
  );
}
