import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { AlertTriangle, ArrowLeft, BookOpen, Check, Clock, History, Keyboard, Lightbulb, Lock, Maximize, NotebookPen, Play, RefreshCw, Send, Shield, Terminal, Video } from 'lucide-react';
import { useMe, useOpenAttempt, useProblem, useRevealHint, useRunSample, useSubmit } from '@/api/hooks';
import { endpoints } from '@/api/endpoints';
import { LANGUAGES, LEVEL_LABEL } from '@/config';
import { hintCost } from '@/lib/scoring';
import { signInPath } from '@/lib/auth';
import { duration } from '@/lib/utils';
import { useElapsed, useHotkey, useSignInGate } from '@/hooks';
import { drafts, notes } from '@/lib/localData';
import { Statement } from '@/features/problems';
import { Banner, Button, ErrorState, Field, IconButton, Kbd, List, Modal, PageSkeleton, Select, Tabs, Tag, TextArea, TierLadder } from '@/components/ui';
import { cn } from '@/lib/utils';
import { CodeEditor } from './CodeEditor';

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
  const { data: me } = useMe();
  const gate = useSignInGate();
  const loc = useLocation();
  const run = useRunSample();
  const submit = useSubmit();
  const elapsed = useElapsed();
  const [lang, setLangState] = useState(null);
  const [code, setCode] = useState(null);
  const [leftTab, setLeftTab] = useState('statement');
  const [consoleTab, setConsoleTab] = useState('result');
  const [lastSubmit, setLastSubmit] = useState(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [strictAsk, setStrictAsk] = useState(false);
  const goStrict = gate(() => setStrictAsk(true));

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
  // draft autosave every 10 s
  useEffect(() => {
    if (!attemptId || code == null || !lang) return;
    const id = setTimeout(() => endpoints.saveDraft(attemptId, code, lang), 3_000);
    return () => clearTimeout(id);
  }, [attemptId, code, lang]);

  const doRun = gate(() => {
    if (!attemptId) return;
    setConsoleTab('result');
    submit.reset();
    setLastSubmit(null);
    run.mutate({ attemptId, code, language: lang });
  });
  const doSubmit = gate(async () => {
    if (!attemptId) return;
    setConsoleTab('result');
    run.reset();
    const res = await submit.mutateAsync({ attemptId, code, language: lang });
    setLastSubmit(res);
    if (res.verdict === 'accepted') navigate(`/problems/${problemId}/result`, { state: { submission: res, mode: 'relaxed' } });
  });
  useHotkey("mod+'", doRun, { allowInInputs: true });
  useHotkey('mod+enter', doSubmit, { allowInInputs: true });
  useHotkey('alt+h', () => setLeftTab('hints'), { allowInInputs: true });

  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isPending || !p || !lang) return <PageSkeleton />;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <IconButton label="Back to problems" to="/problems"><ArrowLeft size={18} aria-hidden="true" /></IconButton>
        <div className="min-w-0">
          <h1 className="m-0 truncate text-[22px]">{p.number ? `${p.number}. ` : ''}{p.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag>
            <Link to={`/library/${p.topic.slug}`} className="no-underline"><Tag tone="accent">{p.topic.name}</Tag></Link>
            <Tag>{p.basePoints} points</Tag>
          </div>
        </div>
        <span className="grow" />
        <span className="inline-flex items-center gap-1.5 text-[13px] text-muted tabular-nums" aria-label="Time on question"><Clock size={14} aria-hidden="true" />{duration(elapsed)}</span>
        <ModeSwitch onStrict={goStrict} />
      </div>

      <div className="grid gap-4 lg:h-[calc(100vh-190px)] lg:min-h-[560px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section className="overflow-y-auto rounded-lg border border-line bg-card p-5 shadow-card" aria-label="Problem">
          <Tabs
            variant="underline"
            label="Problem panels"
            value={leftTab}
            onChange={setLeftTab}
            tabs={[
              { id: 'statement', label: 'Statement', icon: BookOpen, content: <><Statement blocks={p.statement} /><ProblemDetails p={p} signedIn={!!me} loc={loc} /></> },
              { id: 'hints', label: 'Hints', icon: Lightbulb, content: attemptId ? <Hints attemptId={attemptId} problem={p} /> : !me ? <p className="text-[13px] text-muted"><Link to={signInPath(loc)}>Sign in</Link> to use the hint ladder on this problem.</p> : null },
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
            ]}
          />
        </section>

        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line-strong bg-code shadow-glow" aria-label="Editor">
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-fill p-2.5">
            <label htmlFor="lang" className="sr-only">Language</label>
            <Select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} className="h-[34px] min-h-0 w-auto py-0 text-[13px]">
              {languages.map((l) => <option key={l}>{l}</option>)}
            </Select>
            <Tag>Draft autosaves</Tag>
            <span className="grow" />
            <IconButton label="Reset code" onClick={() => { drafts.set(problemId, lang, null); setCode(p.starterCode?.[lang] ?? ''); }}><RefreshCw size={16} aria-hidden="true" /></IconButton>
            <IconButton label="Keyboard shortcuts" onClick={() => setShortcuts(true)}><Keyboard size={16} aria-hidden="true" /></IconButton>
          </div>
          <div className="min-h-[360px] flex-1 lg:min-h-0"><CodeEditor value={code ?? ''} onChange={setCode} language={lang} height="100%" /></div>
          <div className="max-h-[40%] shrink-0 overflow-y-auto border-t border-line">
            <Tabs
              variant="underline"
              label="Console"
              value={consoleTab}
              onChange={setConsoleTab}
              className="px-2.5"
              panelClassName="mt-0 px-1.5 py-3.5 font-mono text-[13px] text-code-fg"
              tabs={[
                {
                  id: 'result', label: 'Result', icon: Terminal, content: (
                    <div aria-live="polite">
                      {submit.isPending && <p className="font-sans text-muted">Judging… tiers run in order, smallest tests first.</p>}
                      {run.isPending && <p className="font-sans text-muted">Running the sample tests…</p>}
                      {(run.isError || submit.isError) && <Banner tone="danger" icon={AlertTriangle} className="mb-3 font-sans">{(run.error ?? submit.error).message}</Banner>}
                      {lastSubmit && lastSubmit.verdict !== 'accepted' && (
                        <Banner tone="danger" icon={AlertTriangle} className="mb-3 font-sans">
                          <b>{lastSubmit.verdictLabel}</b>{lastSubmit.tier > 0 ? ` after passing Tier ${lastSubmit.tier}` : ' in Tier 1'}. {lastSubmit.passedCount} of {lastSubmit.totalCount} tests passed.
                          {lastSubmit.failure?.message && <span className="mt-1 block text-[13px]">{lastSubmit.failure.message}</span>}
                        </Banner>
                      )}
                      {lastSubmit?.failure?.error && <><Label>Error output</Label><pre className="mt-1 mb-3 max-h-48 overflow-auto whitespace-pre-wrap text-danger">{lastSubmit.failure.error}</pre></>}
                      {lastSubmit?.firstFailingCase && <><Label>First failing case</Label><pre className="mt-1 mb-3 whitespace-pre-wrap">{lastSubmit.firstFailingCase}</pre></>}
                      {run.data && (
                        <div className="font-sans">
                          <p className={`mb-2 font-semibold ${run.data.passed ? 'text-success' : 'text-danger'}`}>{run.data.verdict} · {run.data.passedCount} / {run.data.totalCount} sample tests passed</p>
                          {run.data.cases.map((c) => (
                            <details key={c.index} open={!c.passed} className="mb-2 rounded-md border border-line bg-card-2 px-3 py-2">
                              <summary className="cursor-pointer text-[13px]"><b className={c.passed ? 'text-success' : 'text-danger'}>{c.passed ? '✓' : '✗'} Test {c.index + 1}</b> · {c.status}{c.timeMs != null ? ` · ${c.timeMs} ms` : ''}</summary>
                              <div className="mt-2 grid gap-2 font-mono text-[12.5px]">
                                <div><Label>Input</Label><pre className="m-0 whitespace-pre-wrap">{c.input}</pre></div>
                                <div className="grid gap-2 sm:grid-cols-2"><div><Label>Expected</Label><pre className="m-0 whitespace-pre-wrap">{c.expected}</pre></div><div><Label>Your output</Label><pre className="m-0 whitespace-pre-wrap">{c.actual || '—'}</pre></div></div>
                                {c.error && <div><Label>Error</Label><pre className="m-0 max-h-40 overflow-auto whitespace-pre-wrap text-danger">{c.error}</pre></div>}
                              </div>
                            </details>
                          ))}
                        </div>
                      )}
                      {!run.data && !lastSubmit && !submit.isPending && !run.isPending && !run.isError && !submit.isError && <p className="font-sans text-muted">Run the sample tests or submit to see results here.</p>}
                    </div>
                  ),
                },
                {
                  id: 'tests', label: 'Sample tests', content: (
                    <div className="grid gap-2">
                      {(p.samples ?? []).map((t, i) => (
                        <div key={i} className="grid gap-2 rounded-md border border-line bg-card-2 px-3 py-2 sm:grid-cols-2"><div><Label>Input {i + 1}</Label><pre className="m-0 whitespace-pre-wrap">{t.input}</pre></div><div><Label>Expected</Label><pre className="m-0 whitespace-pre-wrap">{t.output}</pre></div></div>
                      ))}
                      {!p.samples?.length && <p className="font-sans text-muted">This problem has no sample tests.</p>}
                    </div>
                  ),
                },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-fill p-2.5">
            <Button size="sm" variant="ghost" to={`/solve/${problemId}/dry-run`} state={{ attemptId }}><Play size={14} aria-hidden="true" /> Dry run</Button>
            <span className="grow" />
            {!me && <span className="text-[13px] text-muted max-lg:hidden"><Link to={signInPath(loc)}>Sign in</Link> to run and submit</span>}
            <Button variant="ghost" onClick={doRun} loading={run.isPending}><Play size={15} aria-hidden="true" /> Run sample</Button>
            <Button onClick={doSubmit} loading={submit.isPending}><Send size={15} aria-hidden="true" /> Submit</Button>
          </div>
        </section>
      </div>
      <div className="mt-3 flex flex-wrap gap-3.5 text-xs text-muted">
        <span><Kbd>Ctrl</Kbd> + <Kbd>'</Kbd> Run</span><span><Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd> Submit</span><span><Kbd>Alt</Kbd> + <Kbd>H</Kbd> Hints</span>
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
    </>
  );
}

const Label = ({ children }) => <span className="font-sans text-xs font-semibold tracking-[0.05em] text-muted uppercase">{children}</span>;

/** Relaxed / strict switch in the problem header. Relaxed is where you are; strict opens the fullscreen workspace. */
function ModeSwitch({ onStrict }) {
  const opt = 'inline-flex h-9 items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-semibold transition';
  return (
    <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-pill border border-line-strong bg-card-2 p-1">
      <button type="button" role="radio" aria-checked="true" className={cn(opt, 'bg-grad text-white shadow-btn')}>
        <Lightbulb size={14} aria-hidden="true" /> Relaxed · 1.0×
      </button>
      <button type="button" role="radio" aria-checked="false" onClick={onStrict} className={cn(opt, 'cursor-pointer text-muted hover:text-danger')}>
        <Shield size={14} aria-hidden="true" /> Strict · 1.5×
      </button>
    </div>
  );
}

/** Judging rules, past attempts and related material, shown under the statement. */
function ProblemDetails({ p, signedIn, loc }) {
  return (
    <div className="mt-8 grid gap-4 border-t border-line pt-6">
      <div>
        <h2 className="mb-3 text-[17px]">How this is judged</h2>
        <TierLadder rungs={[1, 2, 3].map((t) => ({ tier: t, note: ['Brute force', 'Better', 'Optimal'][t - 1], points: t === 3 ? p.basePoints : '', reached: true }))} />
        <p className="mt-3 mb-0 text-[13px] text-muted">Your code runs on three tiers of tests, each bigger than the last. Clearing all three earns {p.basePoints} points and raises your rating, on your first solve of this problem.</p>
      </div>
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
